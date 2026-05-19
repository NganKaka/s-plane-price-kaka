import type { CabinClass, FlightOffer, SearchResultsBundle } from '../../shared/flight';
import type { SearchInput } from '../../shared/schemas';
import { offerFingerprint } from '../../shared/format';
import { AIRLINE_BY_CODE } from '../../shared/airlines';

/**
 * Amadeus Flight Offers Search adapter.
 *
 * v1 uses the public REST endpoint via fetch (no SDK) so we can stay strict
 * about response normalization. The whole point of normalization here is that
 * `searchOffers` MUST always return the same `FlightOffer` shape regardless
 * of provider — the UI and alerts pipeline never look at provider rows.
 *
 * If credentials are missing, we fall back to a deterministic mock so the UI
 * is usable for local dev and the rest of the stack stays exercised.
 */

type Token = { access_token: string; expires_at: number };
let cachedToken: Token | null = null;

const APPROX_USD_TO_VND = 25_000;

function host() {
  return process.env.AMADEUS_HOSTNAME === 'production'
    ? 'https://api.amadeus.com'
    : 'https://test.api.amadeus.com';
}

export function providerHealth(): 'configured' | 'missing' {
  return process.env.AMADEUS_CLIENT_ID && process.env.AMADEUS_CLIENT_SECRET
    ? 'configured'
    : 'missing';
}

async function getToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expires_at - 30_000) {
    return cachedToken.access_token;
  }
  const id = process.env.AMADEUS_CLIENT_ID;
  const secret = process.env.AMADEUS_CLIENT_SECRET;
  if (!id || !secret) throw new Error('Amadeus credentials not configured');

  const res = await fetch(`${host()}/v1/security/oauth2/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: id,
      client_secret: secret,
    }),
  });
  if (!res.ok) throw new Error(`Amadeus auth failed (${res.status})`);
  const json = (await res.json()) as { access_token: string; expires_in: number };
  cachedToken = {
    access_token: json.access_token,
    expires_at: Date.now() + json.expires_in * 1000,
  };
  return cachedToken.access_token;
}

interface RawSegment {
  carrierCode: string;
  number: string;
  departure: { iataCode: string; at: string };
  arrival: { iataCode: string; at: string };
  duration: string; // ISO-8601 duration like "PT2H10M"
}

interface RawItinerary {
  duration: string;
  segments: RawSegment[];
}

interface RawOffer {
  id: string;
  itineraries: RawItinerary[];
  price: { currency: string; grandTotal: string };
  validatingAirlineCodes: string[];
  travelerPricings: { travelerType: string }[];
}

function isoDurationToMinutes(iso: string): number {
  const m = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(iso);
  if (!m) return 0;
  const h = m[1] ? Number(m[1]) : 0;
  const min = m[2] ? Number(m[2]) : 0;
  return h * 60 + min;
}

function carrierRef(code: string) {
  return AIRLINE_BY_CODE[code] ?? { code, name: code };
}

function priceToVnd(currency: string, amount: string): number {
  const n = Number(amount);
  if (!Number.isFinite(n)) return 0;
  if (currency === 'VND') return Math.round(n);
  // Provider sometimes prices in USD/EUR on test env; convert with a coarse rate.
  // This is a comparison estimate — explicitly documented in the UI footer.
  return Math.round(n * APPROX_USD_TO_VND);
}

function normalize(raw: RawOffer, input: SearchInput): FlightOffer {
  const totalVnd = priceToVnd(raw.price.currency, raw.price.grandTotal);
  const itineraries = raw.itineraries.map((itin) => ({
    durationMinutes: isoDurationToMinutes(itin.duration),
    stops: Math.max(0, itin.segments.length - 1),
    segments: itin.segments.map((seg) => ({
      carrier: carrierRef(seg.carrierCode),
      flightNumber: seg.number,
      departure: { airport: seg.departure.iataCode, time: seg.departure.at },
      arrival: { airport: seg.arrival.iataCode, time: seg.arrival.at },
      durationMinutes: isoDurationToMinutes(seg.duration),
    })),
  }));

  const carrierCodes = Array.from(
    new Set(raw.itineraries.flatMap((i) => i.segments.map((s) => s.carrierCode))),
  );

  const carriers = carrierCodes.map(carrierRef);

  const fingerprint = offerFingerprint({
    origin: input.origin,
    destination: input.destination,
    departureDate: input.departureDate,
    returnDate: input.returnDate,
    carriers: carrierCodes,
    totalPriceVnd: totalVnd,
  });

  return {
    id: raw.id,
    fingerprint,
    provider: 'amadeus',
    origin: input.origin,
    destination: input.destination,
    departureDate: input.departureDate,
    returnDate: input.returnDate,
    cabin: input.cabin,
    tripType: input.tripType,
    passengers: input.passengers,
    carriers,
    itineraries,
    totalPriceVnd: totalVnd,
    lastCheckedAt: new Date().toISOString(),
  };
}

function applyClientFilters(offers: FlightOffer[], input: SearchInput): FlightOffer[] {
  return offers.filter((o) => {
    if (input.airlines.length > 0) {
      const hasAny = o.carriers.some((c) => input.airlines.includes(c.code));
      if (!hasAny) return false;
    }
    if (input.minPriceVnd != null && o.totalPriceVnd < input.minPriceVnd) return false;
    if (input.maxPriceVnd != null && o.totalPriceVnd > input.maxPriceVnd) return false;
    return true;
  });
}

export async function searchOffers(input: SearchInput): Promise<SearchResultsBundle> {
  if (providerHealth() === 'missing') {
    return mockOffers(input);
  }

  const token = await getToken();
  const params = new URLSearchParams({
    originLocationCode: input.origin,
    destinationLocationCode: input.destination,
    departureDate: input.departureDate,
    adults: String(input.passengers),
    travelClass: input.cabin,
    currencyCode: 'VND',
    max: '20',
  });
  if (input.returnDate && input.tripType === 'ROUND_TRIP') params.set('returnDate', input.returnDate);
  if (input.airlines.length === 1) params.set('includedAirlineCodes', input.airlines[0]);

  const res = await fetch(`${host()}/v2/shopping/flight-offers?${params.toString()}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Amadeus search failed (${res.status}): ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as { data?: RawOffer[] };
  const normalized = (json.data ?? []).map((r) => normalize(r, input));
  const filtered = applyClientFilters(normalized, input).sort((a, b) => a.totalPriceVnd - b.totalPriceVnd);
  return {
    offers: filtered,
    provider: 'amadeus',
    cached: false,
    fetchedAt: new Date().toISOString(),
  };
}

// Deterministic mock so dev and tests don't need credentials.
function mockOffers(input: SearchInput): SearchResultsBundle {
  const base = 1_400_000;
  const carriers = ['VN', 'VJ', 'QH', 'VU', 'BL'];
  const offers: FlightOffer[] = carriers.map((code, i) => {
    const total = base + i * 250_000 + (input.cabin === 'BUSINESS' ? 4_000_000 : 0);
    const dep = `${input.departureDate}T${String(7 + i).padStart(2, '0')}:30:00`;
    const arr = `${input.departureDate}T${String(9 + i).padStart(2, '0')}:35:00`;
    const fingerprint = offerFingerprint({
      origin: input.origin,
      destination: input.destination,
      departureDate: input.departureDate,
      returnDate: input.returnDate,
      carriers: [code],
      totalPriceVnd: total,
    });
    return {
      id: `mock-${code}-${i}`,
      fingerprint,
      provider: 'mock',
      origin: input.origin,
      destination: input.destination,
      departureDate: input.departureDate,
      returnDate: input.returnDate,
      cabin: input.cabin as CabinClass,
      tripType: input.tripType,
      passengers: input.passengers,
      carriers: [carrierRef(code)],
      itineraries: [
        {
          durationMinutes: 125,
          stops: 0,
          segments: [
            {
              carrier: carrierRef(code),
              flightNumber: `${code}${100 + i}`,
              departure: { airport: input.origin, time: dep },
              arrival: { airport: input.destination, time: arr },
              durationMinutes: 125,
            },
          ],
        },
      ],
      totalPriceVnd: total,
      lastCheckedAt: new Date().toISOString(),
    };
  });
  const filtered = applyClientFilters(offers, input).sort((a, b) => a.totalPriceVnd - b.totalPriceVnd);
  return {
    offers: filtered,
    provider: 'mock',
    cached: false,
    fetchedAt: new Date().toISOString(),
    warning: 'Amadeus credentials not configured — showing mock results.',
  };
}

import { z } from 'zod';
import { searchSchema } from '../../shared/schemas';
import { searchOffers, providerHealth } from '../providers/amadeus';
import { resendHealth } from '../providers/resend';
import { supabaseHealth, getServerSupabase } from '../lib/supabase';
import { getUser } from '../lib/auth';
import type { IncomingHttpHeaders } from 'node:http';

export interface HandlerResult {
  status: number;
  body: unknown;
}

export function zodMessage(err: z.ZodError) {
  return err.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');
}

export function errorResult(status: number, message: string): HandlerResult {
  return { status, body: { error: message } };
}

export function statusFromError(err: unknown): HandlerResult {
  if (err instanceof Error) {
    const status = (err as Error & { status?: number }).status ?? 500;
    return { status, body: { error: err.message } };
  }
  return { status: 500, body: { error: 'Internal error' } };
}

export async function healthHandler(): Promise<HandlerResult> {
  return {
    status: 200,
    body: {
      ok: true,
      providers: {
        amadeus: providerHealth(),
        resend: resendHealth(),
        supabase: supabaseHealth(),
      },
    },
  };
}

export async function flightsSearchHandler(
  body: unknown,
  headers: IncomingHttpHeaders,
): Promise<HandlerResult> {
  const parsed = searchSchema.safeParse(body);
  if (!parsed.success) return errorResult(400, zodMessage(parsed.error));

  try {
    const bundle = await searchOffers(parsed.data);
    const supabase = getServerSupabase();
    const user = await getUser(headers);
    if (supabase && user) {
      const cheapest = bundle.offers.reduce<number | null>(
        (m, o) => (m == null || o.totalPriceVnd < m ? o.totalPriceVnd : m),
        null,
      );
      await supabase.from('flight_search_history').insert({
        user_id: user.id,
        origin: parsed.data.origin,
        destination: parsed.data.destination,
        departure_date: parsed.data.departureDate,
        return_date: parsed.data.returnDate ?? null,
        trip_type: parsed.data.tripType,
        cabin: parsed.data.cabin,
        passengers: parsed.data.passengers,
        airlines: parsed.data.airlines,
        min_price_vnd: parsed.data.minPriceVnd ?? null,
        max_price_vnd: parsed.data.maxPriceVnd ?? null,
        result_count: bundle.offers.length,
        cheapest_vnd: cheapest,
        provider: bundle.provider,
      });
    }
    return { status: 200, body: bundle };
  } catch (err) {
    return errorResult(502, err instanceof Error ? err.message : 'Provider error');
  }
}

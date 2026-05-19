/**
 * Shared, provider-agnostic flight types.
 *
 * Both the React app and the Express server import from this module.
 * Provider responses (Amadeus today, others later) are normalized into
 * `FlightOffer` before any UI render or alert match runs against them.
 */

export type CabinClass = 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
export type TripType = 'ONE_WAY' | 'ROUND_TRIP';
export type NotificationChannel = 'EMAIL' | 'SMS';

export interface AirlineRef {
  /** IATA carrier code, e.g. "VN", "VJ", "QH", "VU", "BL". */
  code: string;
  name: string;
}

export interface FlightSegment {
  carrier: AirlineRef;
  flightNumber: string;
  departure: { airport: string; time: string };
  arrival: { airport: string; time: string };
  durationMinutes: number;
}

export interface FlightItinerary {
  segments: FlightSegment[];
  durationMinutes: number;
  stops: number;
}

export interface FlightOffer {
  id: string;
  /** Stable hash of route+date+carrier+price used for dedup against past notifications. */
  fingerprint: string;
  provider: 'amadeus' | 'mock' | string;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  cabin: CabinClass;
  tripType: TripType;
  passengers: number;
  carriers: AirlineRef[];
  itineraries: FlightItinerary[];
  /** Always VND. Convert at provider boundary. */
  totalPriceVnd: number;
  /** ISO timestamp when the price was retrieved from the provider. */
  lastCheckedAt: string;
  /** Provider-supplied deeplink if available; otherwise undefined. */
  bookingUrl?: string;
}

export interface FlightAlert {
  id: string;
  userId: string;
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  tripType: TripType;
  airlines: string[];
  cabin: CabinClass;
  passengers: number;
  minPriceVnd?: number;
  maxPriceVnd: number;
  channels: NotificationChannel[];
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
  lastNotifiedFingerprint?: string;
  lastNotifiedAt?: string;
}

export interface SearchResultsBundle {
  offers: FlightOffer[];
  provider: string;
  cached: boolean;
  fetchedAt: string;
  warning?: string;
}

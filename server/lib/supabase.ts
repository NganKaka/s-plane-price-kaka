import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { FlightAlert } from '../../shared/flight';
import type { AlertInput, AlertPatch } from '../../shared/schemas';

let cached: SupabaseClient | null = null;

export function getServerSupabase(): SupabaseClient | null {
  if (cached) return cached;
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  cached = createClient(url, key, { auth: { persistSession: false } });
  return cached;
}

export function supabaseHealth(): 'configured' | 'missing' {
  return process.env.VITE_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? 'configured'
    : 'missing';
}

interface AlertRow {
  id: string;
  user_id: string;
  origin: string;
  destination: string;
  departure_date: string;
  return_date: string | null;
  trip_type: 'ONE_WAY' | 'ROUND_TRIP';
  airlines: string[];
  cabin: 'ECONOMY' | 'PREMIUM_ECONOMY' | 'BUSINESS' | 'FIRST';
  passengers: number;
  min_price_vnd: number | null;
  max_price_vnd: number;
  channels: ('EMAIL' | 'SMS')[];
  enabled: boolean;
  last_notified_fingerprint: string | null;
  last_notified_at: string | null;
  created_at: string;
  updated_at: string;
}

export function rowToAlert(row: AlertRow): FlightAlert {
  return {
    id: row.id,
    userId: row.user_id,
    origin: row.origin,
    destination: row.destination,
    departureDate: row.departure_date,
    returnDate: row.return_date ?? undefined,
    tripType: row.trip_type,
    airlines: row.airlines,
    cabin: row.cabin,
    passengers: row.passengers,
    minPriceVnd: row.min_price_vnd ?? undefined,
    maxPriceVnd: row.max_price_vnd,
    channels: row.channels,
    enabled: row.enabled,
    lastNotifiedFingerprint: row.last_notified_fingerprint ?? undefined,
    lastNotifiedAt: row.last_notified_at ?? undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function mapAlert(input: AlertInput, userId: string) {
  return {
    user_id: userId,
    origin: input.origin,
    destination: input.destination,
    departure_date: input.departureDate,
    return_date: input.returnDate ?? null,
    trip_type: input.tripType,
    airlines: input.airlines,
    cabin: input.cabin,
    passengers: input.passengers,
    min_price_vnd: input.minPriceVnd ?? null,
    max_price_vnd: input.maxPriceVnd,
    channels: input.channels,
    enabled: input.enabled,
  };
}

export function mapAlertPatch(patch: AlertPatch) {
  const row: Record<string, unknown> = {};
  if (patch.origin !== undefined) row.origin = patch.origin;
  if (patch.destination !== undefined) row.destination = patch.destination;
  if (patch.departureDate !== undefined) row.departure_date = patch.departureDate;
  if (patch.returnDate !== undefined) row.return_date = patch.returnDate ?? null;
  if (patch.tripType !== undefined) row.trip_type = patch.tripType;
  if (patch.airlines !== undefined) row.airlines = patch.airlines;
  if (patch.cabin !== undefined) row.cabin = patch.cabin;
  if (patch.passengers !== undefined) row.passengers = patch.passengers;
  if (patch.minPriceVnd !== undefined) row.min_price_vnd = patch.minPriceVnd ?? null;
  if (patch.maxPriceVnd !== undefined) row.max_price_vnd = patch.maxPriceVnd;
  if (patch.channels !== undefined) row.channels = patch.channels;
  if (patch.enabled !== undefined) row.enabled = patch.enabled;
  return row;
}

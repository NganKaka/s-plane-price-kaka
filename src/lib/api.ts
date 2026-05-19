import type { FlightAlert, FlightOffer, SearchResultsBundle } from '../../shared/flight';
import type { AlertInput, AlertPatch, SearchInput } from '../../shared/schemas';
import type { ProfilePatch, UserProfile } from '../../shared/profile';
import { supabase } from './supabaseClient';

async function authHeader(): Promise<HeadersInit> {
  if (!supabase) return {};
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(await authHeader()),
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  const body = text ? safeJson(text) : null;
  if (!res.ok) {
    const errMsg = body && typeof body === 'object' && 'error' in body
      ? String((body as { error: unknown }).error)
      : '';
    const err = new Error(errMsg || `Request failed (${res.status})`);
    (err as Error & { status?: number }).status = res.status;
    throw err;
  }
  return body as T;
}

function safeJson(text: string): unknown {
  try { return JSON.parse(text); } catch { return null; }
}

export const api = {
  searchFlights: (input: SearchInput) =>
    request<SearchResultsBundle>('/api/flights/search', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  listAlerts: () => request<{ alerts: FlightAlert[] }>('/api/alerts'),

  createAlert: (input: AlertInput) =>
    request<{ alert: FlightAlert }>('/api/alerts', {
      method: 'POST',
      body: JSON.stringify(input),
    }),

  updateAlert: (id: string, patch: AlertPatch) =>
    request<{ alert: FlightAlert }>(`/api/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),

  deleteAlert: (id: string) =>
    request<{ ok: true }>(`/api/alerts/${id}`, { method: 'DELETE' }),

  checkAlerts: () =>
    request<{ checked: number; notified: number; matches: { alertId: string; offer: FlightOffer }[] }>(
      '/api/alerts/check',
      { method: 'POST' },
    ),

  getProfile: () => request<{ profile: UserProfile }>('/api/profile'),

  patchProfile: (patch: ProfilePatch) =>
    request<{ profile: UserProfile }>('/api/profile', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    }),
};

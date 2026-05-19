import type { IncomingHttpHeaders } from 'node:http';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Auth resolution for API requests. Returns the validated Supabase user, or
 * null when the caller is anonymous. We deliberately do NOT throw here — the
 * route handler decides whether anonymous is acceptable (search is open,
 * alerts CRUD is not).
 *
 * Production path:
 *   `Authorization: Bearer <supabase access token>` → validated against the
 *   project's anon key via supabase-js `auth.getUser`.
 *
 * Local-dev escape hatch (only when ALLOW_DEV_AUTH=true):
 *   `x-user-id` header or DEV_USER_ID env var. The flag exists so production
 *   builds don't accidentally accept arbitrary user IDs from request headers.
 */

let cachedAnon: SupabaseClient | null = null;

function anonClient(): SupabaseClient | null {
  if (cachedAnon) return cachedAnon;
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const anon = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  if (!url || !anon) return null;
  cachedAnon = createClient(url, anon, { auth: { persistSession: false } });
  return cachedAnon;
}

function devAuthAllowed() {
  return process.env.ALLOW_DEV_AUTH === 'true';
}

export interface AuthedUser {
  id: string;
  email: string | null;
}

export async function getUser(headers: IncomingHttpHeaders): Promise<AuthedUser | null> {
  const auth = headers['authorization'] || headers['Authorization' as keyof IncomingHttpHeaders];
  const raw = Array.isArray(auth) ? auth[0] : auth;
  if (raw && typeof raw === 'string' && raw.toLowerCase().startsWith('bearer ')) {
    const token = raw.slice(7).trim();
    const client = anonClient();
    if (token && client) {
      const { data, error } = await client.auth.getUser(token);
      if (!error && data.user) {
        return { id: data.user.id, email: data.user.email ?? null };
      }
    }
  }

  if (devAuthAllowed()) {
    const headerId = headers['x-user-id'];
    const id = (Array.isArray(headerId) ? headerId[0] : headerId) || process.env.DEV_USER_ID;
    if (id && typeof id === 'string') return { id, email: null };
  }

  return null;
}

export async function requireUser(headers: IncomingHttpHeaders): Promise<AuthedUser> {
  const user = await getUser(headers);
  if (!user) {
    const err = new Error('Authentication required');
    (err as Error & { status?: number }).status = 401;
    throw err;
  }
  return user;
}

export function isCronRequest(headers: IncomingHttpHeaders): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const auth = headers['authorization'] || headers['Authorization' as keyof IncomingHttpHeaders];
  const raw = Array.isArray(auth) ? auth[0] : auth;
  if (!raw || typeof raw !== 'string') return false;
  return raw === `Bearer ${secret}`;
}

import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY;

/**
 * Browser Supabase client. May be `null` when env vars are missing — local
 * dev without keys still loads, just with auth disabled (the SPA shows the
 * "auth not configured" state instead of crashing).
 */
export const supabase = url && anon
  ? createClient(url, anon, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export const isAuthConfigured = !!supabase;

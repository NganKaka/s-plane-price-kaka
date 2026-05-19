import type { IncomingHttpHeaders } from 'node:http';
import { alertSchema, alertPatchSchema } from '../../shared/schemas';
import { getServerSupabase, mapAlert, mapAlertPatch, rowToAlert } from '../lib/supabase';
import { requireUser, isCronRequest } from '../lib/auth';
import { runAlertCheck } from '../alerts/check';
import { errorResult, statusFromError, zodMessage, type HandlerResult } from './flights';

export async function listAlertsHandler(headers: IncomingHttpHeaders): Promise<HandlerResult> {
  try {
    const user = await requireUser(headers);
    const supabase = getServerSupabase();
    if (!supabase) return errorResult(503, 'Supabase not configured');

    const { data, error } = await supabase
      .from('flight_alerts')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });
    if (error) return errorResult(500, error.message);
    return { status: 200, body: { alerts: (data ?? []).map(rowToAlert) } };
  } catch (err) {
    return statusFromError(err);
  }
}

export async function createAlertHandler(
  body: unknown,
  headers: IncomingHttpHeaders,
): Promise<HandlerResult> {
  try {
    const user = await requireUser(headers);
    const parsed = alertSchema.safeParse(body);
    if (!parsed.success) return errorResult(400, zodMessage(parsed.error));
    const supabase = getServerSupabase();
    if (!supabase) return errorResult(503, 'Supabase not configured');

    const { data, error } = await supabase
      .from('flight_alerts')
      .insert(mapAlert(parsed.data, user.id))
      .select('*')
      .single();
    if (error) return errorResult(500, error.message);
    return { status: 201, body: { alert: rowToAlert(data) } };
  } catch (err) {
    return statusFromError(err);
  }
}

export async function patchAlertHandler(
  id: string,
  body: unknown,
  headers: IncomingHttpHeaders,
): Promise<HandlerResult> {
  try {
    const user = await requireUser(headers);
    const parsed = alertPatchSchema.safeParse(body);
    if (!parsed.success) return errorResult(400, zodMessage(parsed.error));
    const supabase = getServerSupabase();
    if (!supabase) return errorResult(503, 'Supabase not configured');

    const { data, error } = await supabase
      .from('flight_alerts')
      .update(mapAlertPatch(parsed.data))
      .eq('id', id)
      .eq('user_id', user.id)
      .select('*')
      .single();
    if (error) return errorResult(500, error.message);
    return { status: 200, body: { alert: rowToAlert(data) } };
  } catch (err) {
    return statusFromError(err);
  }
}

export async function deleteAlertHandler(
  id: string,
  headers: IncomingHttpHeaders,
): Promise<HandlerResult> {
  try {
    const user = await requireUser(headers);
    const supabase = getServerSupabase();
    if (!supabase) return errorResult(503, 'Supabase not configured');

    const { error } = await supabase
      .from('flight_alerts')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);
    if (error) return errorResult(500, error.message);
    return { status: 200, body: { ok: true } };
  } catch (err) {
    return statusFromError(err);
  }
}

/**
 * Two acceptable callers:
 *   1. Vercel Cron — `Authorization: Bearer ${CRON_SECRET}`. Runs over every
 *      enabled alert across users (the service-role client bypasses RLS).
 *   2. A signed-in user — runs the same pipeline. Useful for the "Check now"
 *      button on /alerts and for ops debugging.
 *
 * Anything else gets 401. We refuse to run if CRON_SECRET is unset in
 * production-style deploys, since otherwise the endpoint becomes an
 * unauthenticated way to enumerate provider traffic.
 */

let inflight: Promise<unknown> | null = null;

export async function checkAlertsHandler(headers: IncomingHttpHeaders): Promise<HandlerResult> {
  const cron = isCronRequest(headers);
  if (!cron) {
    try {
      await requireUser(headers);
    } catch (err) {
      return statusFromError(err);
    }
  }

  if (inflight) {
    try {
      const result = await inflight;
      return { status: 200, body: { ...(result as object), reused: true } };
    } catch (err) {
      return statusFromError(err);
    }
  }

  inflight = (async () => runAlertCheck())();
  try {
    const result = await inflight;
    return { status: 200, body: result };
  } catch (err) {
    return statusFromError(err);
  } finally {
    inflight = null;
  }
}

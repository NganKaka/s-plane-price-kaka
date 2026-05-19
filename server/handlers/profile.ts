import type { IncomingHttpHeaders } from 'node:http';
import { z } from 'zod';
import { profilePatchSchema, type UserProfile } from '../../shared/profile';
import { getServerSupabase } from '../lib/supabase';
import { requireUser } from '../lib/auth';
import { sendAlertEmail } from '../providers/resend';
import { errorResult, statusFromError, zodMessage, type HandlerResult } from './flights';

interface ProfileRow {
  id: string;
  email: string;
  display_name: string | null;
  notif_email: string | null;
  notif_phone: string | null;
  email_enabled: boolean;
  sms_enabled: boolean;
  created_at: string;
  updated_at: string;
}

function rowToProfile(row: ProfileRow): UserProfile {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    notifEmail: row.notif_email,
    notifPhone: row.notif_phone,
    emailEnabled: row.email_enabled,
    smsEnabled: row.sms_enabled,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getProfileHandler(headers: IncomingHttpHeaders): Promise<HandlerResult> {
  try {
    const user = await requireUser(headers);
    const supabase = getServerSupabase();
    if (!supabase) return errorResult(503, 'Supabase not configured');

    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle();
    if (error) return errorResult(500, error.message);

    if (data) return { status: 200, body: { profile: rowToProfile(data as ProfileRow) } };

    // First-touch: upsert a minimal profile row so /settings has something to load.
    const insert = {
      id: user.id,
      email: user.email ?? '',
      display_name: null,
      notif_email: user.email ?? null,
      notif_phone: null,
      email_enabled: true,
      sms_enabled: false,
    };
    const { data: created, error: createErr } = await supabase
      .from('profiles')
      .upsert(insert, { onConflict: 'id' })
      .select('*')
      .single();
    if (createErr) return errorResult(500, createErr.message);
    return { status: 200, body: { profile: rowToProfile(created as ProfileRow) } };
  } catch (err) {
    return statusFromError(err);
  }
}

export async function patchProfileHandler(
  body: unknown,
  headers: IncomingHttpHeaders,
): Promise<HandlerResult> {
  try {
    const user = await requireUser(headers);
    const parsed = profilePatchSchema.safeParse(body);
    if (!parsed.success) return errorResult(400, zodMessage(parsed.error));
    const supabase = getServerSupabase();
    if (!supabase) return errorResult(503, 'Supabase not configured');

    const patch = parsed.data;
    const row: Record<string, unknown> = {};
    if (patch.displayName !== undefined) row.display_name = patch.displayName;
    if (patch.notifEmail !== undefined) row.notif_email = patch.notifEmail;
    if (patch.notifPhone !== undefined) row.notif_phone = patch.notifPhone;
    if (patch.emailEnabled !== undefined) row.email_enabled = patch.emailEnabled;
    if (patch.smsEnabled !== undefined) row.sms_enabled = patch.smsEnabled;

    const { data, error } = await supabase
      .from('profiles')
      .update(row)
      .eq('id', user.id)
      .select('*')
      .single();
    if (error) return errorResult(500, error.message);
    return { status: 200, body: { profile: rowToProfile(data as ProfileRow) } };
  } catch (err) {
    return statusFromError(err);
  }
}

const emailRequest = z.object({
  to: z.string().email(),
  subject: z.string().min(1).max(200),
  text: z.string().min(1),
  html: z.string().optional(),
});

export async function notifyEmailHandler(
  body: unknown,
  headers: IncomingHttpHeaders,
): Promise<HandlerResult> {
  try {
    await requireUser(headers);
    const parsed = emailRequest.safeParse(body);
    if (!parsed.success) return errorResult(400, zodMessage(parsed.error));
    const id = await sendAlertEmail(parsed.data);
    return { status: 200, body: { id } };
  } catch (err) {
    return statusFromError(err);
  }
}

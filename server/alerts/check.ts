import type { FlightAlert, FlightOffer } from '../../shared/flight';
import type { SearchInput } from '../../shared/schemas';
import { searchOffers } from '../providers/amadeus';
import { sendAlertEmail } from '../providers/resend';
import { getServerSupabase, rowToAlert } from '../lib/supabase';
import { formatVnd, formatDate } from '../../shared/format';

/**
 * Walk every enabled alert, ask the provider for a fresh price, and email
 * once per offer fingerprint. Dedup is two-layered:
 *
 *   1. `flight_alert_notifications` has a unique index on (alert, channel,
 *      fingerprint) — we always try the insert first and treat conflict as
 *      "already notified, skip".
 *   2. `flight_alerts.last_notified_fingerprint` keeps a fast-path check so a
 *      stable price doesn't even hit the unique-index path repeatedly.
 *
 * If anything goes wrong with one alert, log and keep walking — one bad
 * provider response shouldn't kill the whole batch.
 */
export async function runAlertCheck() {
  const supabase = getServerSupabase();
  if (!supabase) return { checked: 0, notified: 0, matches: [] };

  const { data, error } = await supabase
    .from('flight_alerts')
    .select('*')
    .eq('enabled', true);

  if (error) throw new Error(error.message);

  const alerts = (data ?? []).map(rowToAlert);
  let notified = 0;
  const matches: { alertId: string; offer: FlightOffer }[] = [];

  for (const alert of alerts) {
    try {
      const input = alertToSearch(alert);
      const bundle = await searchOffers(input);
      const match = bundle.offers.find((o) => priceMatches(o, alert));
      if (!match) continue;
      matches.push({ alertId: alert.id, offer: match });

      if (alert.lastNotifiedFingerprint === match.fingerprint) continue;

      if (alert.channels.includes('EMAIL')) {
        const profileEmail = await loadProfileEmail(alert.userId);
        if (profileEmail) {
          const sent = await tryRecord(alert.id, alert.userId, 'EMAIL', match);
          if (sent) {
            await sendAlertEmail(buildEmail(profileEmail, alert, match));
            notified += 1;
          }
        }
      }

      await supabase
        .from('flight_alerts')
        .update({
          last_notified_fingerprint: match.fingerprint,
          last_notified_at: new Date().toISOString(),
        })
        .eq('id', alert.id);
    } catch (err) {
      console.error(`[alerts/check] alert=${alert.id}:`, err);
    }
  }

  return { checked: alerts.length, notified, matches };
}

function alertToSearch(alert: FlightAlert): SearchInput {
  return {
    origin: alert.origin,
    destination: alert.destination,
    departureDate: alert.departureDate,
    returnDate: alert.returnDate,
    tripType: alert.tripType,
    passengers: alert.passengers,
    cabin: alert.cabin,
    airlines: alert.airlines,
    minPriceVnd: alert.minPriceVnd,
    maxPriceVnd: alert.maxPriceVnd,
  };
}

function priceMatches(offer: FlightOffer, alert: FlightAlert): boolean {
  if (offer.totalPriceVnd > alert.maxPriceVnd) return false;
  if (alert.minPriceVnd != null && offer.totalPriceVnd < alert.minPriceVnd) return false;
  if (alert.airlines.length > 0) {
    const hasAny = offer.carriers.some((c) => alert.airlines.includes(c.code));
    if (!hasAny) return false;
  }
  return true;
}

async function loadProfileEmail(userId: string): Promise<string | null> {
  const supabase = getServerSupabase();
  if (!supabase) return null;
  const { data } = await supabase
    .from('profiles')
    .select('notif_email,email,email_enabled')
    .eq('id', userId)
    .single();
  if (!data || !data.email_enabled) return null;
  return data.notif_email || data.email || null;
}

// Returns true when this fingerprint has not been notified before; the unique
// index on (alert_id, channel, fingerprint) means a duplicate row insert
// throws — we swallow the conflict and report "already sent".
async function tryRecord(alertId: string, userId: string, channel: 'EMAIL' | 'SMS', offer: FlightOffer): Promise<boolean> {
  const supabase = getServerSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from('flight_alert_notifications').insert({
    alert_id: alertId,
    user_id: userId,
    channel,
    fingerprint: offer.fingerprint,
    price_vnd: offer.totalPriceVnd,
    payload: offer,
  });
  if (!error) return true;
  if ((error as { code?: string }).code === '23505') return false;
  throw new Error(error.message);
}

function buildEmail(to: string, alert: FlightAlert, offer: FlightOffer) {
  const carriers = offer.carriers.map((c) => c.name).join(', ');
  const subject = `${formatVnd(offer.totalPriceVnd)} · ${alert.origin} → ${alert.destination} on ${formatDate(alert.departureDate)}`;
  const text = [
    `Price hit on your alert.`,
    ``,
    `Route: ${alert.origin} → ${alert.destination}`,
    `Date: ${formatDate(alert.departureDate)}${alert.returnDate ? ` → ${formatDate(alert.returnDate)}` : ''}`,
    `Airline(s): ${carriers}`,
    `Total: ${formatVnd(offer.totalPriceVnd)} (target ≤ ${formatVnd(alert.maxPriceVnd)})`,
    ``,
    `This is a comparison estimate, not a guaranteed checkout price.`,
  ].join('\n');
  const html = `
    <div style="font-family:system-ui,sans-serif;max-width:480px">
      <h2 style="color:#9a7209;margin:0 0 8px">${formatVnd(offer.totalPriceVnd)}</h2>
      <p style="margin:0;color:#3d4349">${alert.origin} → ${alert.destination} · ${formatDate(alert.departureDate)}${alert.returnDate ? ` → ${formatDate(alert.returnDate)}` : ''}</p>
      <p style="margin:12px 0;color:#3d4349">Airline(s): ${carriers}</p>
      <p style="margin:12px 0;color:#3d4349">Target: ≤ ${formatVnd(alert.maxPriceVnd)}</p>
      <p style="font-size:12px;color:#6b7280;margin-top:16px">Comparison estimate, not a guaranteed checkout price.</p>
    </div>
  `;
  return { to, subject, text, html };
}

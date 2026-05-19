/**
 * VND-only money + time formatters.
 *
 * The whole product is Vietnam-domestic, so we deliberately do NOT take a
 * currency or locale argument anywhere — every price in the app is VND, and
 * we render it the same way. `formatVnd` rounds to whole đồng because VND
 * has no fractional unit in practice.
 */

const vndFormatter = new Intl.NumberFormat('vi-VN', {
  style: 'currency',
  currency: 'VND',
  maximumFractionDigits: 0,
});

export function formatVnd(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  return vndFormatter.format(Math.round(value));
}

export function formatVndCompact(value: number | null | undefined): string {
  if (value == null || Number.isNaN(value)) return '—';
  if (value < 1_000_000) return `${Math.round(value / 1000)}k đ`;
  return `${(value / 1_000_000).toFixed(value < 10_000_000 ? 2 : 1)}tr đ`;
}

export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return iso;
  }
}

export function formatLastChecked(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(ms)) return '—';
  if (ms < 30_000) return 'just now';
  const sec = Math.floor(ms / 1000);
  if (sec < 60) return `${sec}s ago`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  return new Date(iso).toLocaleDateString('en-GB');
}

export function formatDate(date: string): string {
  try {
    return new Date(date + 'T00:00:00').toLocaleDateString('en-GB', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
  } catch {
    return date;
  }
}

export function offerFingerprint(input: {
  origin: string;
  destination: string;
  departureDate: string;
  returnDate?: string;
  carriers: string[];
  totalPriceVnd: number;
}): string {
  const carriers = [...input.carriers].sort().join(',');
  return [
    input.origin,
    input.destination,
    input.departureDate,
    input.returnDate ?? '',
    carriers,
    input.totalPriceVnd,
  ].join('|');
}

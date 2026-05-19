import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Bell, Trash2, Pause, Play, RefreshCw, Plane } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../contexts/ToastContext';
import type { FlightAlert } from '../../shared/flight';
import { formatDate, formatVnd } from '../../shared/format';
import { AIRLINE_BY_CODE } from '../../shared/airlines';

export default function Alerts() {
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState<FlightAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const { alerts } = await api.listAlerts();
      setAlerts(alerts);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load alerts');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const toggle = async (alert: FlightAlert) => {
    try {
      const { alert: updated } = await api.updateAlert(alert.id, { enabled: !alert.enabled });
      setAlerts((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Update failed', 'error');
    }
  };

  const remove = async (alert: FlightAlert) => {
    if (!confirm(`Delete alert ${alert.origin} → ${alert.destination}?`)) return;
    try {
      await api.deleteAlert(alert.id);
      setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
      showToast('Alert deleted.', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Delete failed', 'error');
    }
  };

  const runCheck = async () => {
    setChecking(true);
    try {
      const result = await api.checkAlerts();
      showToast(`Checked ${result.checked} alerts · ${result.notified} notified`, 'success');
      void load();
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Check failed', 'error');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-6">
      <header className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-headline text-2xl md:text-3xl font-extrabold tracking-tight">Saved alerts</h1>
          <p className="text-secondary/80 text-sm">When a matching offer drops to your max price, we email you.</p>
        </div>
        <button
          onClick={runCheck}
          disabled={checking || alerts.length === 0}
          className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold border border-cyan-300/30 bg-cyan-950/15 text-cyan-100 hover:border-cyan-300/55 hover:bg-cyan-400/10 transition-colors disabled:opacity-50"
        >
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} />
          {checking ? 'Checking…' : 'Check now'}
        </button>
      </header>

      {loading && (
        <div className="space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="glass-card rounded-2xl p-5 h-24 animate-pulse" />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="glass-card rounded-2xl p-6 text-center border border-red-500/30 bg-red-500/5">
          <p className="text-red-400 font-medium">Couldn't load alerts</p>
          <p className="text-secondary/80 text-sm mt-1">{error}</p>
        </div>
      )}

      {!loading && !error && alerts.length === 0 && (
        <div className="glass-card rounded-2xl p-10 text-center">
          <Bell className="mx-auto text-secondary/40" size={28} />
          <p className="font-headline font-bold text-lg mt-3">No alerts yet</p>
          <p className="text-secondary/70 text-sm mt-1">Run a search and tap "Alert me" on any offer to start tracking.</p>
        </div>
      )}

      <ul className="space-y-3">
        {alerts.map((alert) => (
          <motion.li
            key={alert.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`glass-card rounded-2xl p-4 md:p-5 ${!alert.enabled ? 'opacity-60' : ''}`}
          >
            <div className="flex items-start gap-4 flex-wrap">
              <div className="flex-1 min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap text-sm">
                  <Plane size={14} className="text-primary" />
                  <span className="font-headline font-bold">{alert.origin} → {alert.destination}</span>
                  <span className="text-secondary/70">·</span>
                  <span className="text-secondary/80">{formatDate(alert.departureDate)}</span>
                  {alert.returnDate && <span className="text-secondary/80">→ {formatDate(alert.returnDate)}</span>}
                </div>
                <div className="flex items-center gap-2 flex-wrap text-xs text-secondary/70">
                  <span className="capitalize">{alert.cabin.replace('_', ' ').toLowerCase()}</span>
                  <span>·</span>
                  <span>{alert.passengers} pax</span>
                  <span>·</span>
                  <span>
                    Airlines:{' '}
                    {alert.airlines.length === 0
                      ? 'any'
                      : alert.airlines.map((c) => AIRLINE_BY_CODE[c]?.name ?? c).join(', ')}
                  </span>
                  <span>·</span>
                  <span>{alert.channels.join(' + ').toLowerCase()}</span>
                </div>
                <p className="text-xs text-secondary/60">
                  Target: {alert.minPriceVnd ? `${formatVnd(alert.minPriceVnd)} – ` : '≤ '}{formatVnd(alert.maxPriceVnd)}
                  {alert.lastNotifiedAt && <> · last sent {new Date(alert.lastNotifiedAt).toLocaleString('en-GB')}</>}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={() => toggle(alert)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
                >
                  {alert.enabled ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Resume</>}
                </button>
                <button
                  onClick={() => remove(alert)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-500/30 bg-red-500/5 text-red-400 hover:bg-red-500/15 transition-colors"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

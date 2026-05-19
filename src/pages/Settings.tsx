import { useEffect, useState } from 'react';
import { Bell, Mail, Phone, ShieldCheck, ShieldAlert, Save, Loader } from 'lucide-react';
import { useToast } from '../contexts/ToastContext';
import { api } from '../lib/api';
import type { UserProfile } from '../../shared/profile';

interface ProviderStatus {
  amadeus: 'configured' | 'missing' | 'error';
  resend: 'configured' | 'missing' | 'error';
  supabase: 'configured' | 'missing' | 'error';
}

export default function Settings() {
  const { showToast } = useToast();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [{ profile }, healthRes] = await Promise.all([
          api.getProfile(),
          fetch('/api/health').then((r) => r.json()),
        ]);
        if (cancelled) return;
        setProfile(profile);
        setStatus(healthRes.providers ?? null);
      } catch (err) {
        if (!cancelled) showToast(err instanceof Error ? err.message : 'Could not load profile', 'error');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [showToast]);

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setProfile((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const save = async () => {
    if (!profile) return;
    setSaving(true);
    try {
      const { profile: updated } = await api.patchProfile({
        displayName: profile.displayName,
        notifEmail: profile.notifEmail,
        notifPhone: profile.notifPhone,
        emailEnabled: profile.emailEnabled,
        smsEnabled: profile.smsEnabled,
      });
      setProfile(updated);
      showToast('Notification preferences saved.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-12">
        <div className="glass-card rounded-2xl p-8 animate-pulse h-48" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-12">
        <div className="glass-card rounded-2xl p-6 border border-red-500/30 bg-red-500/5 text-center">
          <p className="text-red-400">Couldn't load your profile.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-8">
      <header>
        <h1 className="font-headline text-2xl md:text-3xl font-extrabold tracking-tight">Settings</h1>
        <p className="text-secondary/80 text-sm">Notification preferences and provider status.</p>
      </header>

      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-primary" />
          <h2 className="font-headline font-bold">Notifications</h2>
        </div>

        <Field label="Display name">
          <input
            value={profile.displayName ?? ''}
            onChange={(e) => update('displayName', e.target.value || null)}
            placeholder={profile.email}
            className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-on-surface outline-none focus:border-primary/50 transition-colors"
          />
        </Field>

        <Toggle
          checked={profile.emailEnabled}
          onChange={(v) => update('emailEnabled', v)}
          icon={<Mail size={14} />}
          label="Email alerts"
          description={`Sent to ${profile.notifEmail ?? profile.email}.`}
        />

        <Field label="Notification email">
          <input
            type="email"
            value={profile.notifEmail ?? ''}
            onChange={(e) => update('notifEmail', e.target.value || null)}
            placeholder={profile.email}
            className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-on-surface outline-none focus:border-primary/50 transition-colors"
          />
        </Field>

        <Toggle
          checked={profile.smsEnabled}
          onChange={(v) => update('smsEnabled', v)}
          icon={<Phone size={14} />}
          label="SMS alerts"
          description="SMS not configured yet — toggle saved for when an SMS provider is added."
        />

        <Field label="Phone (E.164, optional)">
          <input
            type="tel"
            value={profile.notifPhone ?? ''}
            onChange={(e) => update('notifPhone', e.target.value || null)}
            placeholder="+84…"
            className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-on-surface outline-none focus:border-primary/50 transition-colors"
          />
        </Field>

        <button
          onClick={save}
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-background rounded-lg text-sm font-bold border border-primary/50 hover:shadow-[0_0_20px_rgba(233,195,73,0.5)] disabled:opacity-60 transition-shadow"
        >
          {saving ? <Loader size={14} className="animate-spin" /> : <Save size={14} />}
          {saving ? 'Saving…' : 'Save preferences'}
        </button>
      </section>

      <section className="glass-card rounded-2xl p-5 space-y-3">
        <h2 className="font-headline font-bold">Provider status</h2>
        <ul className="grid grid-cols-1 md:grid-cols-3 gap-2 text-sm">
          <ProviderRow name="Amadeus (flights)" state={status?.amadeus} />
          <ProviderRow name="Resend (email)" state={status?.resend} />
          <ProviderRow name="Supabase (data)" state={status?.supabase} />
        </ul>
        <p className="text-xs text-secondary/70">
          Status reflects whether server-side credentials are present. Health is unauthenticated; secrets never leave the server.
        </p>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-secondary/70 font-tech mb-1">{label}</span>
      {children}
    </label>
  );
}

function Toggle({
  checked,
  onChange,
  icon,
  label,
  description,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  icon: React.ReactNode;
  label: string;
  description: string;
}) {
  return (
    <label className="flex items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-1 h-4 w-4 rounded accent-[var(--color-primary)]"
      />
      <span className="flex-1">
        <span className="inline-flex items-center gap-2 font-medium text-on-surface">{icon} {label}</span>
        <span className="block text-xs text-secondary/70">{description}</span>
      </span>
    </label>
  );
}

function ProviderRow({ name, state }: { name: string; state?: 'configured' | 'missing' | 'error' }) {
  const ok = state === 'configured';
  return (
    <li className={`px-3 py-2 rounded-lg border flex items-center gap-2 ${ok ? 'border-green-500/30 bg-green-500/5 text-green-400' : 'border-yellow-500/30 bg-yellow-500/5 text-yellow-400'}`}>
      {ok ? <ShieldCheck size={14} /> : <ShieldAlert size={14} />}
      <span className="text-xs font-medium">{name}</span>
      <span className="ml-auto text-[10px] uppercase tracking-wider font-tech">
        {state ?? '—'}
      </span>
    </li>
  );
}

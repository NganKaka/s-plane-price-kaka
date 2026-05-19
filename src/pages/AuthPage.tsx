import { useState, type ReactNode } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, UserPlus, AlertCircle } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface Props {
  mode: 'login' | 'signup';
}

export default function AuthPage({ mode }: Props) {
  const { signIn, signUp, configured } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const next = params.get('next') || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const isLogin = mode === 'login';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (isLogin) {
        await signIn(email, password);
        navigate(next, { replace: true });
      } else {
        await signUp(email, password, displayName.trim() || undefined);
        setInfo('Account created. If email confirmation is required, check your inbox before signing in.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 md:px-6 py-12 md:py-20">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-6 md:p-8 space-y-5"
      >
        <header className="space-y-2 text-center">
          <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-primary/10 border border-primary/30 text-primary">
            {isLogin ? <LogIn size={20} /> : <UserPlus size={20} />}
          </span>
          <h1 className="font-headline text-2xl font-extrabold tracking-tight">
            {isLogin ? 'Sign in' : 'Create your account'}
          </h1>
          <p className="text-secondary/70 text-sm">
            {isLogin ? 'Welcome back. Save alerts and get email notifications.' : 'Email + password. We\'ll only email you about your saved alerts.'}
          </p>
        </header>

        {!configured && (
          <Banner type="warn">
            Auth isn't configured. Add <code className="font-tech">VITE_SUPABASE_URL</code> and <code className="font-tech">VITE_SUPABASE_ANON_KEY</code>.
          </Banner>
        )}

        <form onSubmit={onSubmit} className="space-y-3">
          {!isLogin && (
            <Field
              label="Display name (optional)"
              value={displayName}
              onChange={setDisplayName}
              autoComplete="name"
              type="text"
            />
          )}
          <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" required />
          <Field
            label="Password"
            type="password"
            value={password}
            onChange={setPassword}
            autoComplete={isLogin ? 'current-password' : 'new-password'}
            required
            minLength={8}
          />

          {error && <Banner type="error">{error}</Banner>}
          {info && <Banner type="info">{info}</Banner>}

          <button
            type="submit"
            disabled={busy || !configured}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-primary text-background rounded-xl text-sm font-bold tracking-wide border border-primary/50 hover:shadow-[0_0_24px_rgba(233,195,73,0.6)] disabled:opacity-60 transition-shadow"
          >
            {busy ? 'Working…' : isLogin ? 'Sign in' : 'Create account'}
          </button>
        </form>

        <p className="text-xs text-secondary/70 text-center">
          {isLogin ? (
            <>New here? <Link to={`/signup?next=${encodeURIComponent(next)}`} className="text-primary hover:underline">Create an account</Link></>
          ) : (
            <>Already have an account? <Link to={`/login?next=${encodeURIComponent(next)}`} className="text-primary hover:underline">Sign in</Link></>
          )}
        </p>
      </motion.div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type,
  autoComplete,
  required,
  minLength,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type: string;
  autoComplete?: string;
  required?: boolean;
  minLength?: number;
}) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-secondary/70 font-tech mb-1">{label}</span>
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        type={type}
        autoComplete={autoComplete}
        required={required}
        minLength={minLength}
        className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-on-surface outline-none focus:border-primary/50 transition-colors"
      />
    </label>
  );
}

function Banner({ type, children }: { type: 'error' | 'info' | 'warn'; children: ReactNode }) {
  const styles = {
    error: 'border-red-500/30 bg-red-500/10 text-red-300',
    info: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-200',
    warn: 'border-yellow-500/30 bg-yellow-500/10 text-yellow-200',
  };
  return (
    <div className={`flex items-start gap-2 px-3 py-2 rounded-lg border text-xs ${styles[type]}`}>
      <AlertCircle size={14} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

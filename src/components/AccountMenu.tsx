import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, LogOut, User as UserIcon, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function AccountMenu() {
  const { user, signOut, configured } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  if (!configured) return null;

  if (!user) {
    return (
      <Link
        to="/login"
        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-cyan-300/30 bg-cyan-950/15 text-cyan-100 hover:border-cyan-300/55 hover:bg-cyan-400/10 transition-colors"
      >
        <LogIn size={14} /> Sign in
      </Link>
    );
  }

  const handleSignOut = async () => {
    await signOut();
    setOpen(false);
    navigate('/');
  };

  const label = user.user_metadata?.display_name || user.email || 'Account';

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border border-white/10 bg-white/5 hover:bg-white/10 transition-colors"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary/20 text-primary">
          <UserIcon size={12} />
        </span>
        <span className="max-w-[120px] truncate">{label}</span>
        <ChevronDown size={12} />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-52 rounded-xl border border-white/10 bg-background/95 backdrop-blur-md shadow-xl py-1 z-50">
          <Link
            to="/settings"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 text-sm text-on-surface hover:bg-white/5"
            role="menuitem"
          >
            Settings
          </Link>
          <Link
            to="/alerts"
            onClick={() => setOpen(false)}
            className="block px-3 py-2 text-sm text-on-surface hover:bg-white/5"
            role="menuitem"
          >
            Saved alerts
          </Link>
          <div className="my-1 h-px bg-white/10" />
          <button
            onClick={handleSignOut}
            className="w-full text-left flex items-center gap-2 px-3 py-2 text-sm text-secondary hover:bg-white/5 hover:text-on-surface"
            role="menuitem"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

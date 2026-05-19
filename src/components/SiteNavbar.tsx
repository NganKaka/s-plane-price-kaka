import { NavLink, Link, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane, Menu, X, Bell, Settings as SettingsIcon } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import AccountMenu from './AccountMenu';

const links = [
  { to: '/', label: 'Search', icon: Plane },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/settings', label: 'Settings', icon: SettingsIcon },
];

export default function SiteNavbar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();

  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/70 border-b border-white/5">
      <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 group">
          <span className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-primary/10 border border-primary/30 text-primary group-hover:bg-primary/15 transition-colors">
            <Plane size={18} />
          </span>
          <span className="font-headline font-extrabold tracking-tight text-on-surface">
            sPlanePriceKaka
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-primary bg-primary/10 border border-primary/20'
                    : 'text-secondary/80 hover:text-on-surface hover:bg-white/5 border border-transparent'
                }`
              }
            >
              <Icon size={15} /> {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <AccountMenu />
          <ThemeToggle />
          <button
            onClick={() => setOpen((v) => !v)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border border-white/10 bg-white/5 text-on-surface"
            aria-label="Toggle menu"
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden border-t border-white/5"
          >
            <div className="px-4 py-3 flex flex-col gap-1">
              {links.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setOpen(false)}
                  className={({ isActive }) =>
                    `inline-flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm font-medium ${
                      isActive
                        ? 'text-primary bg-primary/10 border border-primary/20'
                        : 'text-secondary/80 hover:bg-white/5 border border-transparent'
                    }`
                  }
                >
                  <Icon size={16} /> {label}
                </NavLink>
              ))}
              <div className="text-xs text-secondary/60 pt-2 px-1 font-tech">
                {location.pathname}
              </div>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}

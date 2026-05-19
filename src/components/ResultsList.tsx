import { motion } from 'framer-motion';
import { Plane, ArrowRight, Clock, BellPlus } from 'lucide-react';
import type { FlightOffer } from '../../shared/flight';
import { formatDuration, formatLastChecked, formatTime, formatVnd } from '../../shared/format';

interface Props {
  offers: FlightOffer[];
  loading?: boolean;
  error?: string | null;
  onCreateAlert?: (offer: FlightOffer) => void;
}

export default function ResultsList({ offers, loading, error, onCreateAlert }: Props) {
  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="glass-card rounded-2xl p-5 animate-pulse h-28" />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center border border-red-500/30 bg-red-500/5">
        <p className="text-red-400 font-medium">Provider error</p>
        <p className="text-secondary/80 text-sm mt-1">{error}</p>
        <p className="text-secondary/60 text-xs mt-3">Try again in a moment, or change your filters.</p>
      </div>
    );
  }

  if (offers.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center">
        <Plane className="mx-auto text-secondary/40" size={28} />
        <p className="text-on-surface font-semibold mt-3">No matching flights</p>
        <p className="text-secondary/70 text-sm mt-1">
          Try widening the price range, picking a different date, or removing airline filters.
        </p>
      </div>
    );
  }

  return (
    <ul className="space-y-3">
      {offers.map((offer) => (
        <motion.li
          key={offer.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2 }}
          className="glass-card rounded-2xl p-4 md:p-5"
        >
          <div className="flex flex-col md:flex-row md:items-center gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                {offer.carriers.map((c) => (
                  <span key={c.code} className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                    <span className="font-tech opacity-70">{c.code}</span> {c.name}
                  </span>
                ))}
                <span className="text-[10px] uppercase tracking-wider text-secondary/60 font-tech ml-auto md:ml-0">
                  via {offer.provider}
                </span>
              </div>

              <div className="mt-3 space-y-2">
                {offer.itineraries.map((itin, idx) => {
                  const first = itin.segments[0];
                  const last = itin.segments[itin.segments.length - 1];
                  return (
                    <div key={idx} className="flex items-center gap-3 text-sm flex-wrap">
                      <span className="font-headline font-bold text-on-surface">{formatTime(first.departure.time)}</span>
                      <span className="font-tech text-secondary/70">{first.departure.airport}</span>
                      <ArrowRight size={14} className="text-secondary/50" />
                      <span className="font-headline font-bold text-on-surface">{formatTime(last.arrival.time)}</span>
                      <span className="font-tech text-secondary/70">{last.arrival.airport}</span>
                      <span className="text-xs text-secondary/60 inline-flex items-center gap-1">
                        <Clock size={12} /> {formatDuration(itin.durationMinutes)}
                      </span>
                      <span className="text-xs text-secondary/60">
                        {itin.stops === 0 ? 'Direct' : `${itin.stops} stop${itin.stops > 1 ? 's' : ''}`}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center gap-3 text-xs text-secondary/60">
                <span className="capitalize">{offer.cabin.replace('_', ' ').toLowerCase()}</span>
                <span>·</span>
                <span>{offer.passengers} pax</span>
                <span>·</span>
                <span>checked {formatLastChecked(offer.lastCheckedAt)}</span>
              </div>
            </div>

            <div className="md:w-48 flex flex-col items-stretch md:items-end gap-2">
              <p className="font-headline font-extrabold text-2xl text-primary text-right">
                {formatVnd(offer.totalPriceVnd)}
              </p>
              <p className="text-[10px] text-secondary/60 text-right">total · estimated</p>
              {onCreateAlert && (
                <button
                  onClick={() => onCreateAlert(offer)}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-cyan-300/30 bg-cyan-950/15 text-cyan-100 hover:border-cyan-300/55 hover:bg-cyan-400/10 transition-colors"
                >
                  <BellPlus size={13} /> Alert me
                </button>
              )}
            </div>
          </div>
        </motion.li>
      ))}
    </ul>
  );
}

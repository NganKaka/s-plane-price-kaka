import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Sparkles, AlertCircle } from 'lucide-react';
import SearchForm from '../components/SearchForm';
import ResultsList from '../components/ResultsList';
import { useToast } from '../contexts/ToastContext';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import type { FlightOffer, SearchResultsBundle } from '../../shared/flight';
import type { SearchInput } from '../../shared/schemas';

export default function Search() {
  const { showToast } = useToast();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [results, setResults] = useState<SearchResultsBundle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastInput, setLastInput] = useState<SearchInput | null>(null);

  const handleSearch = async (input: SearchInput) => {
    setLoading(true);
    setError(null);
    setLastInput(input);
    try {
      const bundle = await api.searchFlights(input);
      setResults(bundle);
      if (bundle.warning) showToast(bundle.warning, 'info');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Search failed';
      setError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const onCreateAlert = async (offer: FlightOffer) => {
    if (!lastInput) return;
    if (!user) {
      showToast('Sign in to save alerts.', 'info');
      navigate('/login?next=' + encodeURIComponent('/'));
      return;
    }
    try {
      await api.createAlert({
        origin: lastInput.origin,
        destination: lastInput.destination,
        departureDate: lastInput.departureDate,
        returnDate: lastInput.returnDate,
        tripType: lastInput.tripType,
        airlines: offer.carriers.map((c) => c.code),
        cabin: lastInput.cabin,
        passengers: lastInput.passengers,
        maxPriceVnd: offer.totalPriceVnd,
        channels: ['EMAIL'],
        enabled: true,
      });
      showToast('Alert saved. We\'ll email you on a match.', 'success');
    } catch (e) {
      showToast(e instanceof Error ? e.message : 'Could not save alert', 'error');
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 md:px-6 py-8 md:py-12 space-y-8">
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-3 max-w-2xl"
      >
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-tech tracking-wider">
          <Sparkles size={12} /> Vietnam flight tracker
        </span>
        <h1 className="font-headline text-3xl md:text-5xl font-extrabold tracking-tight">
          Compare prices across <span className="text-primary">Vietnam carriers</span>.
        </h1>
        <p className="text-secondary/80">
          One search, every airline. Save a route and we'll email you the moment the price hits your target.
        </p>
      </motion.header>

      <SearchForm onSubmit={handleSearch} loading={loading} initial={lastInput ?? undefined} />

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline font-bold text-xl">Results</h2>
          {results && !loading && (
            <p className="text-xs text-secondary/70 font-tech">
              {results.offers.length} offers · provider {results.provider}
            </p>
          )}
        </div>

        {!results && !loading && !error && (
          <div className="glass-card rounded-2xl p-8 text-center text-secondary/70">
            <AlertCircle className="mx-auto text-secondary/50" size={24} />
            <p className="mt-3 text-sm">Run a search above to see live offers.</p>
          </div>
        )}

        {(results || loading || error) && (
          <ResultsList
            offers={results?.offers ?? []}
            loading={loading}
            error={error}
            onCreateAlert={onCreateAlert}
          />
        )}
      </section>
    </div>
  );
}

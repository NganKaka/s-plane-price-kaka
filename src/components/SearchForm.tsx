import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { motion } from 'framer-motion';
import { ArrowLeftRight, Calendar, Plane, Search as SearchIcon, Users } from 'lucide-react';
import { searchSchema, type SearchInput } from '../../shared/schemas';
import { POPULAR_AIRPORTS, VIETNAM_AIRLINES } from '../../shared/airlines';

const todayIso = () => new Date().toISOString().slice(0, 10);

interface Props {
  initial?: Partial<SearchInput>;
  onSubmit: (input: SearchInput) => void;
  loading?: boolean;
}

const cabinOptions = [
  { value: 'ECONOMY', label: 'Economy' },
  { value: 'PREMIUM_ECONOMY', label: 'Premium' },
  { value: 'BUSINESS', label: 'Business' },
  { value: 'FIRST', label: 'First' },
] as const;

export default function SearchForm({ initial, onSubmit, loading }: Props) {
  const {
    control,
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<SearchInput>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      origin: 'SGN',
      destination: 'HAN',
      departureDate: todayIso(),
      returnDate: undefined,
      tripType: 'ONE_WAY',
      passengers: 1,
      cabin: 'ECONOMY',
      airlines: [],
      minPriceVnd: undefined,
      maxPriceVnd: undefined,
      ...initial,
    },
  });

  const tripType = watch('tripType');
  const airlines = watch('airlines');

  const swap = () => {
    const o = watch('origin');
    const d = watch('destination');
    setValue('origin', d, { shouldValidate: true });
    setValue('destination', o, { shouldValidate: true });
  };

  const toggleAirline = (code: string) => {
    const next = airlines.includes(code) ? airlines.filter((c) => c !== code) : [...airlines, code];
    setValue('airlines', next, { shouldDirty: true });
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="glass-card rounded-2xl p-4 md:p-6 space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Controller
          control={control}
          name="tripType"
          render={({ field }) => (
            <div className="inline-flex rounded-full border border-white/10 bg-white/5 p-1">
              {(['ONE_WAY', 'ROUND_TRIP'] as const).map((opt) => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => field.onChange(opt)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors ${
                    field.value === opt ? 'bg-primary/15 text-primary border border-primary/30' : 'text-secondary/80 hover:text-on-surface'
                  }`}
                >
                  {opt === 'ONE_WAY' ? 'One-way' : 'Round-trip'}
                </button>
              ))}
            </div>
          )}
        />

        <div className="ml-auto flex items-center gap-2 text-xs text-secondary/70">
          <Users size={14} />
          <input
            type="number"
            min={1}
            max={9}
            {...register('passengers', { valueAsNumber: true })}
            className="w-14 bg-white/5 border border-white/10 rounded-md px-2 py-1 text-on-surface"
          />
          <span>pax</span>

          <select
            {...register('cabin')}
            className="bg-white/5 border border-white/10 rounded-md px-2 py-1 text-on-surface"
          >
            {cabinOptions.map((c) => (
              <option key={c.value} value={c.value}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
        <AirportField
          label="From"
          name="origin"
          register={register('origin')}
          error={errors.origin?.message}
        />
        <button
          type="button"
          onClick={swap}
          className="hidden md:inline-flex items-center justify-center w-10 h-10 rounded-full border border-white/10 bg-white/5 text-secondary hover:text-primary hover:border-primary/40 transition-colors mx-auto mb-1"
          aria-label="Swap origin and destination"
        >
          <ArrowLeftRight size={16} />
        </button>
        <AirportField
          label="To"
          name="destination"
          register={register('destination')}
          error={errors.destination?.message}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <DateField label="Depart" register={register('departureDate')} error={errors.departureDate?.message} />
        {tripType === 'ROUND_TRIP' && (
          <DateField label="Return" register={register('returnDate')} error={errors.returnDate?.message} />
        )}
      </div>

      <fieldset className="space-y-2">
        <legend className="text-xs uppercase tracking-wider text-secondary/70 font-tech">Airlines</legend>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setValue('airlines', [], { shouldDirty: true })}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
              airlines.length === 0
                ? 'bg-primary/15 text-primary border-primary/30'
                : 'border-white/10 bg-white/5 text-secondary/80 hover:text-on-surface'
            }`}
          >
            All airlines
          </button>
          {VIETNAM_AIRLINES.map((a) => {
            const active = airlines.includes(a.code);
            return (
              <button
                type="button"
                key={a.code}
                onClick={() => toggleAirline(a.code)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                  active
                    ? 'bg-primary/15 text-primary border-primary/30'
                    : 'border-white/10 bg-white/5 text-secondary/80 hover:text-on-surface'
                }`}
              >
                <span className="font-tech mr-1.5 opacity-60">{a.code}</span>
                {a.name}
              </button>
            );
          })}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <PriceField label="Min price (VND)" register={register('minPriceVnd', { setValueAs: numberOrUndef })} error={errors.minPriceVnd?.message} />
        <PriceField label="Max price (VND)" register={register('maxPriceVnd', { setValueAs: numberOrUndef })} error={errors.maxPriceVnd?.message} />
      </div>

      <motion.button
        type="submit"
        disabled={loading}
        whileTap={{ scale: 0.98 }}
        className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 bg-primary text-background rounded-xl text-sm font-bold tracking-wide shadow-[0_0_24px_rgba(233,195,73,0.45)] hover:shadow-[0_0_32px_rgba(233,195,73,0.85)] disabled:opacity-60 disabled:cursor-not-allowed border border-primary/50 transition-shadow"
      >
        {loading ? <Plane className="animate-pulse" size={16} /> : <SearchIcon size={16} />}
        {loading ? 'Searching…' : 'Search flights'}
      </motion.button>
    </form>
  );
}

function numberOrUndef(v: unknown) {
  if (v === '' || v == null) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

interface FieldProps {
  label: string;
  register: ReturnType<ReturnType<typeof useForm<SearchInput>>['register']>;
  error?: string;
}

function AirportField({ label, name, register, error }: FieldProps & { name: 'origin' | 'destination' }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-secondary/70 font-tech mb-1">{label}</label>
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 bg-white/5 focus-within:border-primary/50 transition-colors">
        <Plane size={14} className="text-secondary/70" />
        <input
          {...register}
          list={`airports-${name}`}
          maxLength={3}
          placeholder="SGN"
          className="bg-transparent flex-1 text-on-surface uppercase font-tech tracking-wider outline-none"
        />
      </div>
      <datalist id={`airports-${name}`}>
        {POPULAR_AIRPORTS.map((a) => (
          <option key={a.code} value={a.code}>{a.city}</option>
        ))}
      </datalist>
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}

function DateField({ label, register, error }: { label: string; register: FieldProps['register']; error?: string }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-secondary/70 font-tech mb-1">{label}</label>
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg border border-white/10 bg-white/5 focus-within:border-primary/50 transition-colors">
        <Calendar size={14} className="text-secondary/70" />
        <input type="date" {...register} className="bg-transparent flex-1 text-on-surface outline-none" />
      </div>
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}

function PriceField({ label, register, error }: { label: string; register: FieldProps['register']; error?: string }) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-secondary/70 font-tech mb-1">{label}</label>
      <input
        type="number"
        inputMode="numeric"
        placeholder="—"
        {...register}
        className="w-full px-3 py-2 rounded-lg border border-white/10 bg-white/5 text-on-surface outline-none focus:border-primary/50 transition-colors font-tech"
      />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}

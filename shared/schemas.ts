import { z } from 'zod';

export const cabinSchema = z.enum(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']);
export const tripTypeSchema = z.enum(['ONE_WAY', 'ROUND_TRIP']);
export const channelSchema = z.enum(['EMAIL', 'SMS']);

const airportCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z]{3}$/, 'Use a 3-letter IATA airport code');

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');

const airlineCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9]{2}$/, 'Use a 2-letter IATA airline code');

export const searchSchema = z
  .object({
    origin: airportCode,
    destination: airportCode,
    departureDate: isoDate,
    returnDate: isoDate.optional(),
    tripType: tripTypeSchema,
    passengers: z.number().int().min(1).max(9),
    cabin: cabinSchema,
    airlines: z.array(airlineCode),
    minPriceVnd: z.number().int().nonnegative().optional(),
    maxPriceVnd: z.number().int().nonnegative().optional(),
  })
  .refine((v) => v.origin !== v.destination, {
    message: 'Origin and destination must be different',
    path: ['destination'],
  })
  .refine(
    (v) => v.tripType === 'ONE_WAY' || !!v.returnDate,
    { message: 'Return date required for round-trip', path: ['returnDate'] },
  )
  .refine(
    (v) => v.minPriceVnd === undefined || v.maxPriceVnd === undefined || v.minPriceVnd <= v.maxPriceVnd,
    { message: 'Min price must be ≤ max price', path: ['maxPriceVnd'] },
  );

export type SearchInput = z.infer<typeof searchSchema>;

const alertObjectShape = {
  origin: airportCode,
  destination: airportCode,
  departureDate: isoDate,
  returnDate: isoDate.optional(),
  tripType: tripTypeSchema,
  airlines: z.array(airlineCode),
  cabin: cabinSchema,
  passengers: z.number().int().min(1).max(9),
  minPriceVnd: z.number().int().nonnegative().optional(),
  maxPriceVnd: z.number().int().positive(),
  channels: z.array(channelSchema).min(1),
  enabled: z.boolean(),
};

export const alertSchema = z
  .object(alertObjectShape)
  .refine((v) => v.origin !== v.destination, {
    message: 'Origin and destination must be different',
    path: ['destination'],
  })
  .refine(
    (v) => v.tripType === 'ONE_WAY' || !!v.returnDate,
    { message: 'Return date required for round-trip', path: ['returnDate'] },
  )
  .refine(
    (v) => v.minPriceVnd === undefined || v.minPriceVnd <= v.maxPriceVnd,
    { message: 'Min price must be ≤ max price', path: ['maxPriceVnd'] },
  );

export type AlertInput = z.infer<typeof alertSchema>;

// PATCH endpoints accept any subset of fields; cross-field refinements run
// against the merged result on the server, not on the partial body.
export const alertPatchSchema = z.object(alertObjectShape).partial();
export type AlertPatch = z.infer<typeof alertPatchSchema>;

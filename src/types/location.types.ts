import { z } from 'zod';

export const locationLookupQuerySchema = z.object({
  postalCode: z.string().trim().min(1),
  countryCode: z.string().trim().min(2).max(2).optional(),
});

export const locationLookupResultSchema = z.object({
  postalCode: z.string().trim().min(1),
  countryCode: z.string().trim().min(1),
  city: z.string().nullable(),
  state: z.string().nullable(),
  country: z.string().nullable(),
  province: z.string().nullable(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  apiSource: z.string().trim().min(1),
});

export type LocationLookupQuery = z.infer<typeof locationLookupQuerySchema>;
export type LocationLookupResult = z.infer<typeof locationLookupResultSchema>;

import { z } from 'zod';

import { imageSrcSetSchema } from './catalog.types';

export const dealOfTheDayItemSchema = z.object({
  id: z.number().int().positive(),
  imageUrl: z.string().trim().min(1),
  imageSrcSet: imageSrcSetSchema,
  startDate: z.string().trim().min(1),
  endDate: z.string().trim().min(1),
  sortOrder: z.number().int().nonnegative(),
});

export const dealOfTheDayListSchema = z.object({
  results: z.array(dealOfTheDayItemSchema),
  totalResults: z.number().int().nonnegative(),
});

export type DealOfTheDayItem = z.infer<typeof dealOfTheDayItemSchema>;
export type DealOfTheDayList = z.infer<typeof dealOfTheDayListSchema>;

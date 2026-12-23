import { z } from 'zod';

import { imageSrcSetSchema } from './catalog.types';

export const bannerRedirectTypeSchema = z.enum(['brand', 'category', 'product']);

export const publicBannerSchema = z.object({
  id: z.number().int().positive(),
  typeSlug: z.string().trim().min(1),
  imageUrl: z.string().trim().min(1),
  imageSrcSet: imageSrcSetSchema,
  redirectType: bannerRedirectTypeSchema,
  redirectSlug: z.string().trim().min(1),
  sortOrder: z.number().int().nonnegative(),
});

export const publicBannersResponseSchema = z.object({
  results: z.array(publicBannerSchema),
  totalResults: z.number().int().nonnegative(),
});

export type BannerRedirectType = z.infer<typeof bannerRedirectTypeSchema>;
export type PublicBanner = z.infer<typeof publicBannerSchema>;
export type PublicBannerList = z.infer<typeof publicBannersResponseSchema>;

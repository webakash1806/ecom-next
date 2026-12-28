import { z } from 'zod';

import { type CatalogCategoryPage, imageSrcSetSchema } from './catalog.types';

/** The big sliding banners at the top of the home page. */
export const HERO_BANNER_TYPE_SLUG = 'home-hero';
/** The row of smaller banners below them. */
export const CATEGORY_BANNER_TYPE_SLUG = 'main-category';
/** The category of the first section below those. */
export const PRINTER_CATEGORY_SLUG = 'printers';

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
/** Sent with the home page itself. null means the server could not load it. */
export type HomeServerData = {
  hero: PublicBanner[] | null;
  marqueeTexts: string[] | null;
  categoryBanners: PublicBanner[] | null;
  printers: CatalogCategoryPage | null;
};
export type PublicBannerList = z.infer<typeof publicBannersResponseSchema>;

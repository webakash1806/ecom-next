import type { ShopContact } from '@/components/shop-contact';
import type { AttributePageType } from '@/helpers/catalog.helpers';
import {
  HERO_BANNER_TYPE_SLUG,
  type HomeBanners,
  PRINTER_CATEGORY_SLUG,
  publicBannerSchema,
  publicBannersResponseSchema,
} from '@/types/banner.types';

import type { TrackingIds } from './trackingScript';

// Server-only helpers for page metadata, structured data and the sitemap.
// They read the same public backend API the browser uses; responses are cached
// for an hour so a new product appears in titles/sitemap without a redeploy.
export const SITE_NAME = process.env.NEXT_PUBLIC_SITE_NAME || 'Printer Point';
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://printerpoint.co.in').replace(/\/+$/, '');

const API_BASE_URL = (
  process.env.API_BASE_URL_INTERNAL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:3000/v1'
).replace(/\/+$/, '');

export const REVALIDATE_SECONDS = 3600;

// `missing` is true only when the API answered 404. Any other failure (timeout, 5xx)
// leaves it false, so an API outage never turns real pages into 404s.
export const apiLookup = async <T>(
  path: string,
  revalidate = REVALIDATE_SECONDS
): Promise<{ data: T | null; missing: boolean }> => {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, { next: { revalidate } });
    if (!res.ok) return { data: null, missing: res.status === 404 };
    return { data: (await res.json()) as T, missing: false };
  } catch {
    return { data: null, missing: false };
  }
};

export const apiGet = async <T>(path: string): Promise<T | null> => (await apiLookup<T>(path)).data;

// Plain-text summary for <meta name="description">: strip tags, collapse spaces, ~160 chars.
export const toDescription = (...candidates: (string | null | undefined)[]): string | undefined => {
  for (const candidate of candidates) {
    const text = (candidate ?? '')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
    if (text) return text.length > 160 ? `${text.slice(0, 157).trimEnd()}...` : text;
  }
  return undefined;
};

export type ApiImage = { url: string; altText: string | null };

type ApiVariation = {
  sku: string | null;
  price: string | null;
  regularPrice: string | null;
  salePrice: string | null;
  onSale: boolean;
  stockStatus: string;
  stockQuantity: number | null;
  linkQuery?: string;
};

export type ApiProduct = {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  shortDescription: string | null;
  description: string | null;
  price: string | null;
  regularPrice: string | null;
  stockStatus: string;
  averageRating: string;
  ratingCount: number;
  images: (ApiImage & { isPrimary: boolean })[];
  variations?: ApiVariation[];
  brand?: { name: string; slug: string } | null;
  currency?: string;
};

export type ApiCategoryDetails = {
  category: { name: string; slug: string; description: string | null; imageUrl: string | null };
};

export type ApiBrand = {
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
};

/** Re-read each minute, not each hour: buyers see this price and stock until the browser has checked them. */
export const getProduct = (slug: string) => apiLookup<ApiProduct>(`/products/${encodeURIComponent(slug)}`, 60);

export const getCategoryDetails = (slug: string) =>
  apiLookup<ApiCategoryDetails>(`/categories/${encodeURIComponent(slug)}/details`);

type ApiAttributePage = { slug: string; name: string };

export const getAttributePage = (type: AttributePageType, slug: string) =>
  apiLookup<ApiAttributePage>(`/products/attribute-pages/${type}/${encodeURIComponent(slug)}`);

/** null when the list could not be loaded. */
export const getAttributePages = async (type: AttributePageType): Promise<ApiAttributePage[] | null> =>
  (await apiGet<{ results: ApiAttributePage[] }>(`/products/attribute-pages/${type}`))?.results ?? null;

/** Shown when the admin's settings can't be read. */
const FALLBACK_CONTACT: ShopContact = {
  email: 'support@printerpoint.co.in',
  whatsapp: '+917009902737',
  phone: '+917009902737',
};

/**
 * What every page needs from the admin's settings: the logo from Company Details (null means the
 * built-in one), the header's email and numbers, and the tag IDs from Events & Tracking (null means off). Every page waits for
 * this, so it gives up quickly, and it is re-read each minute so a change shows soon.
 */
export const getShopSettings = async (): Promise<{
  logo: string | null;
  contact: ShopContact;
  tracking: TrackingIds | null;
}> => {
  const unread = { logo: null, contact: FALLBACK_CONTACT, tracking: null };
  try {
    const res = await fetch(`${API_BASE_URL}/settings`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return unread;
    const settings = (await res.json()) as {
      company?: { logo?: string };
      contact?: ShopContact;
      tracking?: TrackingIds | null;
    };
    return {
      logo: settings.company?.logo || null,
      contact: settings.contact ?? FALLBACK_CONTACT,
      tracking: settings.tracking ?? null,
    };
  } catch {
    return unread;
  }
};

/** Read again each minute, and given up on quickly, because the page waits for it. */
const quickGet = async (path: string): Promise<unknown> => {
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2000),
    });
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
};

/**
 * The home page's biggest pictures: the top banners on a computer, the Printers banner on a
 * phone. Sent with the page so they start loading at once. Anything missing here is loaded by
 * the browser instead.
 */
export const getHomeBanners = async (): Promise<HomeBanners> => {
  const [hero, printers] = await Promise.all([
    quickGet(`/banners?type=${HERO_BANNER_TYPE_SLUG}`),
    quickGet(`/categories/${PRINTER_CATEGORY_SLUG}/details?limit=1`),
  ]);
  const printersBanner = (printers as { banners?: unknown[] } | null)?.banners?.[0];
  return {
    hero: publicBannersResponseSchema.safeParse(hero).data?.results ?? null,
    printers: publicBannerSchema.safeParse(printersBanner).data ?? null,
  };
};

/** null when the brand list could not be loaded (not the same as "no brands"). */
export const getBrands = async (): Promise<ApiBrand[] | null> =>
  (await apiGet<{ results: ApiBrand[] }>('/brands'))?.results ?? null;

/** A brand is missing only if the list loaded and the slug is not in it. */
export const getBrand = async (slug: string) => {
  const brands = await getBrands();
  const brand = brands?.find((item) => item.slug === decodeURIComponent(slug)) ?? null;
  return { data: brand, missing: brands !== null && brand === null };
};

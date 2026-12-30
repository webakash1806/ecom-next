import { headers } from 'next/headers';

import { buildGetBrandProductsRequest, buildGetProductsRequest } from '@/api/catalog.api';
import type { ShopContact, SocialLinks } from '@/components/shop-contact';
import { parseShopSearchState, toShopProductsParams } from '@/components/shop/shop-query.helpers';
import { BRAND_PRODUCTS_LIMIT, CATEGORY_PRODUCTS_LIMIT } from '@/components/shop/shop.constants';
import { type AttributePageType, getCategoryPath } from '@/helpers/catalog.helpers';
import {
  HERO_BANNER_TYPE_SLUG,
  CATEGORY_BANNER_TYPE_SLUG,
  type HomeServerData,
  PRINTER_CATEGORY_SLUG,
  publicBannersResponseSchema,
} from '@/types/banner.types';
import {
  type CatalogBrandList,
  type CatalogCategoryTreeList,
  type CatalogProductList,
  type CategoryLink,
  catalogBrandsResponseSchema,
  catalogCategoriesTreeResponseSchema,
  catalogProductsResponseSchema,
  categoryPageSchema,
} from '@/types/catalog.types';
import {
  type PolicyPageSlug,
  marqueeTextsResponseSchema,
  policyPageSchema,
} from '@/types/settings.types';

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

/** The admin's SEO box; empty means the page makes its own. */
type SeoFields = { metaTitle?: string | null; metaDescription?: string | null };

/** What the SEO box says wins, exactly as typed; empty ones fall back to the name and the page's own text. */
export const getSeoText = (
  { name, metaTitle, metaDescription }: SeoFields & { name: string },
  ...descriptions: Parameters<typeof toDescription>
) => {
  const typed = metaTitle?.trim();
  return {
    title: typed ? { absolute: typed } : name,
    /** For link previews, which never add the shop's name. */
    shareTitle: typed || name,
    description: metaDescription?.trim() || toDescription(...descriptions),
  };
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

export type ApiProduct = SeoFields & {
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
  categories: CategoryLink[];
  currency?: string;
};

export type ApiCategoryDetails = {
  category: SeoFields & {
    id: number;
    name: string;
    slug: string;
    description: string | null;
    imageUrl: string | null;
  };
};

export type ApiBrand = SeoFields & {
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  productCount: number;
  mainCategories?: string[];
};

/** Re-read each minute, not each hour: buyers see this price and stock until the browser has checked them. */
export const getProduct = (slug: string) => apiLookup<ApiProduct>(`/products/${encodeURIComponent(slug)}`, 60);

export const getCategoryDetails = (slug: string) =>
  apiLookup<ApiCategoryDetails>(
    `/categories/${encodeURIComponent(slug)}/details?limit=${CATEGORY_PRODUCTS_LIMIT}`,
    60
  );

type ApiAttributePage = { slug: string; name: string };
export type ApiAttributePageDetails = ApiAttributePage & { productCount?: number; mainCategories?: string[] };

export const getAttributePage = (type: AttributePageType, slug: string) =>
  apiLookup<ApiAttributePageDetails>(`/products/attribute-pages/${type}/${encodeURIComponent(slug)}`);

/** null when the list could not be loaded. */
export const getAttributePages = async (type: AttributePageType): Promise<ApiAttributePage[] | null> =>
  (await apiGet<{ results: ApiAttributePage[] }>(`/products/attribute-pages/${type}`))?.results ?? null;

/** Shown when the admin's settings can't be read. */
const FALLBACK_CONTACT: ShopContact = {
  email: 'support@printerpoint.co.in',
  whatsapp: '+917009902737',
  phone: '+917009902737',
};

type Company = Partial<
  Record<
    'name' | 'addressLine1' | 'addressLine2' | 'city' | 'state' | 'postcode' | 'country' | 'logo',
    string
  >
>;

/**
 * What every page needs from the admin's settings: the logo from Company Details (null means the
 * built-in one), the header's email and numbers, and the tag IDs from Events & Tracking (null means off). Every page waits for
 * this, so it gives up quickly, and it is re-read each minute so a change shows soon.
 */
export const getShopSettings = async (): Promise<{
  logo: string | null;
  contact: ShopContact;
  /** Empty when they could not be read, so the footer shows no icons rather than old ones. */
  social: SocialLinks;
  company: Company;
  tracking: TrackingIds | null;
}> => {
  const unread = { logo: null, contact: FALLBACK_CONTACT, social: {}, company: {}, tracking: null };
  try {
    const res = await fetch(`${API_BASE_URL}/settings`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(2000),
    });
    if (!res.ok) return unread;
    const settings = (await res.json()) as {
      company?: Company;
      contact?: ShopContact;
      social?: SocialLinks;
      tracking?: TrackingIds | null;
    };
    return {
      logo: settings.company?.logo || null,
      contact: settings.contact ?? FALLBACK_CONTACT,
      social: settings.social ?? {},
      company: settings.company ?? {},
      tracking: settings.tracking ?? null,
    };
  } catch {
    return unread;
  }
};

/**
 * Who runs this site, for Google: name, logo, contact, address and official social pages, from the
 * admin's Company Details. Blank ones are left out.
 */
export const getOrganizationJsonLd = async () => {
  const { company, contact, logo, social } = await getShopSettings();
  const street = [company.addressLine1, company.addressLine2].filter(Boolean).join(', ');
  const organization = `${SITE_URL}/#organization`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'OnlineStore',
        '@id': organization,
        name: SITE_NAME,
        legalName: company.name || undefined,
        url: `${SITE_URL}/`,
        logo: logo ?? `${SITE_URL}/assets/logo.png`,
        email: contact.email || undefined,
        telephone: contact.phone || undefined,
        address: street
          ? {
              '@type': 'PostalAddress',
              streetAddress: street,
              addressLocality: company.city || undefined,
              addressRegion: company.state || undefined,
              postalCode: company.postcode || undefined,
              // Google asks for the two-letter code; the admin's box is free text.
              addressCountry: /^india$/i.test(company.country ?? '')
                ? 'IN'
                : company.country || undefined,
            }
          : undefined,
        sameAs: Object.values(social).filter(Boolean),
      },
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        publisher: { '@id': organization },
      },
    ],
  };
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
 * The top of the home page: the big banners, the moving text, the category banners and the Printers
 * section with its products. Sent with the page so they show at once and nothing pushes the rest
 * down. Anything missing here is loaded by the browser instead.
 */
export const getHomeServerData = async (): Promise<HomeServerData> => {
  const [hero, marquee, categoryBanners, printers] = await Promise.all([
    quickGet(`/banners?type=${HERO_BANNER_TYPE_SLUG}`),
    quickGet('/settings/marquee-texts'),
    quickGet(`/banners?type=${CATEGORY_BANNER_TYPE_SLUG}`),
    quickGet(`/categories/${PRINTER_CATEGORY_SLUG}/details?limit=20`),
  ]);
  return {
    hero: publicBannersResponseSchema.safeParse(hero).data?.results ?? null,
    marqueeTexts: marqueeTextsResponseSchema.safeParse(marquee).data?.marqueeTexts ?? null,
    categoryBanners:
      publicBannersResponseSchema.safeParse(categoryBanners).data?.results ?? null,
    printers: categoryPageSchema.safeParse(printers).data ?? null,
  };
};

type Crumb = { name: string; path: string };

/** The path shown at the top of a page, for Google. Home is added in front. */
export const getBreadcrumbJsonLd = (crumbs: Crumb[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [{ name: 'Home', path: '' }, ...crumbs].map(({ name, path }, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name,
    item: `${SITE_URL}${path}/`,
  })),
});

export const toCategoryCrumbs = (categories: CategoryLink[]): Crumb[] =>
  categories.map(({ name, slug }) => ({ name, path: getCategoryPath(slug) }));

type FlatCategory = CategoryLink & { parentId: number | null; productCount: number };

/** A category with its parents, top one first. */
const withParents = (id: number, byId: Map<number, FlatCategory>): FlatCategory[] => {
  const trail: FlatCategory[] = [];
  let category = byId.get(id);
  while (category && !trail.includes(category)) {
    trail.unshift(category);
    category = byId.get(category.parentId ?? 0);
  }
  return trail;
};

/** The words of a name, without a plural "s". */
const nameWords = (name: string) =>
  new Set((name.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []).map((word) => word.replace(/s+$/, '')));

/**
 * The categories to show above a product or category page, top one first. A product is often in
 * several, some of them wrong: the deepest wins, then the one that shares most words with the
 * product's name, then the one with the fewest products. Empty when the list could not be read.
 */
export const getCategoryTrail = async (
  categoryIds: number[],
  productName = ''
): Promise<CategoryLink[]> => {
  const list = (await quickGet('/categories?flat=true')) as { results?: FlatCategory[] } | null;
  const byId = new Map(list?.results?.map((category) => [category.id, category]));
  const words = nameWords(productName);
  const [{ trail } = { trail: [] }] = categoryIds
    .map((id) => withParents(id, byId))
    .filter((trail) => trail.length > 0)
    .map((trail) => {
      const { name, productCount } = trail[trail.length - 1];
      const shared = [...nameWords(name)].filter((word) => words.has(word)).length;
      return { trail, shared, productCount };
    })
    .sort(
      (a, b) =>
        b.trail.length - a.trail.length ||
        b.shared - a.shared ||
        a.productCount - b.productCount
    );
  // Goes to the browser with the page, so only what the links need.
  return trail.map(({ id, name, slug }) => ({ id, name, slug }));
};

const getProductList = async ({ url, params }: ReturnType<typeof buildGetProductsRequest>) =>
  catalogProductsResponseSchema.safeParse(await quickGet(`${url}?${new URLSearchParams(params)}`)).data;

export type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export const toQuery = (searchParams: Awaited<SearchParams>) =>
  new URLSearchParams(
    Object.entries(searchParams).flatMap(([key, value]) => (typeof value === 'string' ? [[key, value]] : []))
  );

/** One page of products of a shop list. undefined when the browser should load them itself. */
export const getShopProducts = async (
  searchParams: SearchParams,
  fixedFilter?: { attribute: AttributePageType; term: string },
  onSale = false
): Promise<CatalogProductList | undefined> => {
  // Already in the shop, changing a filter or scrolling: the browser is loading the list by now.
  if ((await headers()).get('sec-fetch-dest') === 'empty') return undefined;

  const state = parseShopSearchState(toQuery(await searchParams));
  // Prices are typed in the buyer's currency, which the server does not know. Category names are
  // looked up in the browser. Search words are endless, and each one would be kept on disk.
  if (state.search || state.categorySlug || state.minPrice !== undefined || state.maxPrice !== undefined) {
    return undefined;
  }
  return getProductList(
    buildGetProductsRequest({
      ...toShopProductsParams(state, state.categoryId, fixedFilter),
      ...(onSale ? { onSale: true } : {}),
    })
  );
};

/** For the Brands page. undefined when the browser should load the list itself. */
export const getBrandList = async (): Promise<CatalogBrandList | undefined> =>
  catalogBrandsResponseSchema.safeParse(await quickGet('/brands')).data;

/** For the Categories page: the two levels it shows, without texts, which is a third of the size. */
export const getCategoryList = async (): Promise<CatalogCategoryTreeList | undefined> => {
  const tree = catalogCategoriesTreeResponseSchema.safeParse(await quickGet('/categories')).data;
  return (
    tree && {
      results: tree.results.map((category) => ({
        ...category,
        description: null,
        children: category.children.map((child) => ({ ...child, description: null, children: [] })),
      })),
    }
  );
};

// The browser cleans a policy text before showing it; the server has no page to clean it in. So
// anything but plain text, links and pictures is left to the browser.
const NEEDS_CLEANING =
  /<(?:script|iframe|object|embed|form|button|svg|math|base|meta|link|style)\b|[\s"'/]on\w+\s*=|\b(?:href|src|srcset|action)\s*=\s*(?!"(?:https?:|mailto:|tel:|[/#]))/i;

/** The saved text of a policy page. undefined when the browser should load it itself. */
export const getPolicyContent = async (slug: PolicyPageSlug): Promise<string | undefined> => {
  const content = policyPageSchema.safeParse(await quickGet(`/settings/policies/${slug}`)).data?.content;
  return content && !NEEDS_CLEANING.test(content) ? content : undefined;
};

export const getBrandProducts = (slug: string) =>
  getProductList(buildGetBrandProductsRequest(slug, { page: 1, limit: BRAND_PRODUCTS_LIMIT, sortBy: 'name:asc' }));

/** null when the brand list could not be loaded (not the same as "no brands"). */
export const getBrands = async (): Promise<ApiBrand[] | null> =>
  (await apiGet<{ results: ApiBrand[] }>('/brands'))?.results ?? null;

/** A brand is missing only if the list loaded and the slug is not in it. */
export const getBrand = async (slug: string) => {
  const brands = await getBrands();
  const brand = brands?.find((item) => item.slug === decodeURIComponent(slug)) ?? null;
  return { data: brand, missing: brands !== null && brand === null };
};

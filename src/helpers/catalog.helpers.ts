import oldCategoryParents from '@/data/old-category-parents.json';
import type { PublicBanner } from '@/types/banner.types';
import type { CatalogBrand, CatalogProductVariation } from '@/types/catalog.types';
import type { PolicyPageSlug } from '@/types/settings.types';

import { getPolicyPagePath } from './policy.helpers';

const HERO_BANNER_TYPE_TERMS = ['hero', 'slider', 'slide', 'carousel'];
const CATEGORY_BANNER_TYPE_TERMS = ['category', 'strip', 'collection', 'tile'];

const includesAnyTerm = (value: string, terms: readonly string[]): boolean => {
  const normalizedValue = value.trim().toLowerCase();
  return terms.some((term) => normalizedValue.includes(term));
};

export const SHOP_PATH = '/shop';

// Google has the old site's category addresses, which include a parent the current
// category tree no longer has. Categories not in the list have no parent in the address.
const categoryParents: Record<string, string | undefined> = oldCategoryParents;

export const getCategoryPath = (slug: string): string => {
  const trimmedSlug = slug.trim();
  return ['/product-category', categoryParents[trimmedSlug], encodeURIComponent(trimmedSlug)]
    .filter(Boolean)
    .join('/');
};

export const getBrandPath = (slug: string): string =>
  `/shop/brand/${encodeURIComponent(slug.trim())}`;

export type AttributePageType = 'compatible-model' | 'product-code' | 'compatible-brand';

export const getAttributePagePath = (type: AttributePageType, slug: string): string =>
  `/${type}/${encodeURIComponent(slug)}`;

// Menus and cards open the real category and brand pages above, as on the old site. These filtered
// lists are for the "see all products" buttons.
export const getCategoryProductsPath = (categoryId: number): string =>
  `${SHOP_PATH}?categoryId=${categoryId}`;

export const getCategoryProductsPathBySlug = (categorySlug: string): string =>
  `${SHOP_PATH}?category=${encodeURIComponent(categorySlug.trim())}`;

export const getBrandProductsPath = (brand: string): string =>
  `${SHOP_PATH}?brand=${encodeURIComponent(brand.trim())}`;

export const getProductPath = (slug: string): string => {
  const trimmedSlug = slug.trim();
  // A few imported slugs are saved already encoded ("44%e2%80%b3"); don't encode those twice.
  const isEncoded = /%[0-9a-f]{2}/i.test(trimmedSlug);
  return `/product/${isEncoded ? trimmedSlug : encodeURIComponent(trimmedSlug)}`;
};

/** Saved instead of a slug when a banner opens the page with all products, categories or brands. */
const ALL = '*';

export const getBannerRedirectPath = ({
  redirectType,
  redirectSlug,
}: Pick<PublicBanner, 'redirectType' | 'redirectSlug'>): string => {
  switch (redirectType) {
    case 'brand':
      return redirectSlug === ALL ? '/brands' : getBrandPath(redirectSlug);
    case 'category':
      return redirectSlug === ALL ? '/categories' : getCategoryPath(redirectSlug);
    case 'policy':
      return getPolicyPagePath(redirectSlug as PolicyPageSlug);
    case 'page':
      return redirectSlug; // an address in the shop, such as /on-sale
    case 'product':
    default:
      return redirectSlug === ALL ? SHOP_PATH : getProductPath(redirectSlug);
  }
};

export const getHomeBannerGroups = (banners: PublicBanner[]) => {
  const heroBanners = banners.filter((banner) =>
    includesAnyTerm(banner.typeSlug, HERO_BANNER_TYPE_TERMS)
  );
  const heroBannerIds = new Set(heroBanners.map((banner) => banner.id));
  const categoryBanners = banners.filter(
    (banner) =>
      !heroBannerIds.has(banner.id) && includesAnyTerm(banner.typeSlug, CATEGORY_BANNER_TYPE_TERMS)
  );

  return {
    heroBanners: heroBanners.length > 0 ? heroBanners : banners.slice(0, 3),
    categoryBanners,
  };
};

export const findBrandByName = (
  brands: CatalogBrand[],
  brandName: string
): CatalogBrand | undefined => {
  const normalizedBrandName = brandName.trim().toLowerCase();

  return brands.find((brand) => brand.name.trim().toLowerCase() === normalizedBrandName);
};

export const getVariationLabel = (
  variation: Pick<CatalogProductVariation, 'attributes'>
): string => {
  const label = variation.attributes
    .map((attribute) => attribute.value.trim())
    .filter(Boolean)
    .join(' / ');

  return label || 'Default option';
};

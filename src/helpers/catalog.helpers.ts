import type { PublicBanner } from '@/types/banner.types';
import type { CatalogBrand, CatalogProductVariation } from '@/types/catalog.types';

const HERO_BANNER_TYPE_TERMS = ['hero', 'slider', 'slide', 'carousel'];
const CATEGORY_BANNER_TYPE_TERMS = ['category', 'strip', 'collection', 'tile'];

const includesAnyTerm = (value: string, terms: readonly string[]): boolean => {
  const normalizedValue = value.trim().toLowerCase();
  return terms.some((term) => normalizedValue.includes(term));
};

export const getCategoryPath = (slug: string): string =>
  `/categories/${encodeURIComponent(slug.trim())}`;

export const getBrandPath = (slug: string): string => `/brands/${encodeURIComponent(slug.trim())}`;

export const getCategoryProductsPath = (categoryId: number): string =>
  `/product?categoryId=${categoryId}`;

export const getCategoryProductsPathBySlug = (categorySlug: string): string =>
  `/product?category=${encodeURIComponent(categorySlug.trim())}`;

export const getBrandProductsPath = (brand: string): string =>
  `/product?brand=${encodeURIComponent(brand.trim())}`;

export const getProductPath = (slug: string): string =>
  `/product/${encodeURIComponent(slug.trim())}`;

export const getBannerRedirectPath = (
  banner: Pick<PublicBanner, 'redirectType' | 'redirectSlug'>
): string => {
  switch (banner.redirectType) {
    case 'brand':
      return getBrandPath(banner.redirectSlug);
    case 'category':
      return getCategoryProductsPathBySlug(banner.redirectSlug);
    case 'product':
    default:
      return getProductPath(banner.redirectSlug);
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

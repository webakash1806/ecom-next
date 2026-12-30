import type { AttributePageType } from '@/helpers/catalog.helpers';
import {
  type CatalogProductsParams,
  type CatalogSortBy,
  catalogSortByValues,
} from '@/types/catalog.types';

import { SHOP_DEFAULT_PAGE, SHOP_DEFAULT_SORT, SHOP_PAGE_SIZE } from './shop.constants';

export interface ShopSearchState {
  page: number;
  sortBy: CatalogSortBy;
  categoryId?: number;
  categorySlug?: string;
  brand?: string;
  brandId?: number;
  search?: string;
  condition?: string;
  inStock?: boolean;
  minPrice?: number;
  maxPrice?: number;
}

type ShopSearchUpdates = {
  page?: number | null;
  sortBy?: CatalogSortBy | null;
  categoryId?: number | null;
  categorySlug?: string | null;
  brand?: string | null;
  brandId?: number | null;
  search?: string | null;
  condition?: string | null;
  inStock?: boolean | null;
  minPrice?: number | null;
  maxPrice?: number | null;
};

const isCatalogSortBy = (value: string | null): value is CatalogSortBy => {
  return Boolean(value && catalogSortByValues.includes(value as CatalogSortBy));
};

const parsePositiveInteger = (value: string | null): number | undefined => {
  if (!value) {
    return undefined;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return undefined;
  }

  return parsed;
};

const parseNonNegativeNumber = (value: string | null): number | undefined => {
  if (!value) {
    return undefined;
  }

  const parsed = Number.parseFloat(value);
  if (!Number.isFinite(parsed) || parsed < 0) {
    return undefined;
  }

  return parsed;
};

const normalizeStringParam = (value: string | null): string | undefined => {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim();
  return normalized ? normalized : undefined;
};

const setStringParam = (searchParams: URLSearchParams, key: string, value?: string | null) => {
  const normalized = value?.trim();
  if (!normalized) {
    searchParams.delete(key);
    return;
  }

  searchParams.set(key, normalized);
};

const setNumberParam = (searchParams: URLSearchParams, key: string, value?: number | null) => {
  if (!value || value < 1) {
    searchParams.delete(key);
    return;
  }

  searchParams.set(key, String(value));
};

const setBooleanParam = (searchParams: URLSearchParams, key: string, value?: boolean | null) => {
  if (value !== true) {
    searchParams.delete(key);
    return;
  }

  searchParams.set(key, 'true');
};

const setNonNegativeNumberParam = (
  searchParams: URLSearchParams,
  key: string,
  value?: number | null
) => {
  if (value === undefined || value === null || !Number.isFinite(value) || value < 0) {
    searchParams.delete(key);
    return;
  }

  searchParams.set(key, String(value));
};

export const parseShopSearchState = (searchParams: URLSearchParams): ShopSearchState => {
  const parsedPage = parsePositiveInteger(searchParams.get('page')) ?? SHOP_DEFAULT_PAGE;
  const sortBy = isCatalogSortBy(searchParams.get('sortBy'))
    ? (searchParams.get('sortBy') as CatalogSortBy)
    : SHOP_DEFAULT_SORT;
  const categoryId = parsePositiveInteger(searchParams.get('categoryId'));
  const categorySlug = normalizeStringParam(searchParams.get('category'));
  const brand = normalizeStringParam(searchParams.get('brand'));
  const brandId = parsePositiveInteger(searchParams.get('brandId'));
  const search = normalizeStringParam(searchParams.get('search'));
  const condition =
    normalizeStringParam(searchParams.get('condition')) ??
    normalizeStringParam(searchParams.get('conditional'));
  const inStock = searchParams.get('inStock') === 'true' ? true : undefined;
  const minPrice = parseNonNegativeNumber(searchParams.get('minPrice'));
  const maxPrice = parseNonNegativeNumber(searchParams.get('maxPrice'));

  return {
    page: parsedPage,
    sortBy,
    categoryId,
    categorySlug,
    brand,
    brandId,
    search,
    condition,
    inStock,
    minPrice,
    maxPrice,
  };
};

/** Which numbered page this is; null when it is filtered or sorted, which is no page of its own for Google. */
export const getPlainListPage = (searchParams: URLSearchParams): number | null => {
  const { page, sortBy, ...filters } = parseShopSearchState(searchParams);
  const isPlain = sortBy === SHOP_DEFAULT_SORT && Object.values(filters).every((value) => value === undefined);
  return isPlain ? page : null;
};

/** The product list the shop page asks for. The server uses it too, so both show the same products. */
export const toShopProductsParams = (
  state: ShopSearchState,
  categoryId?: number,
  fixedFilter?: { attribute: AttributePageType; term: string }
): CatalogProductsParams => ({
  page: state.page,
  limit: SHOP_PAGE_SIZE,
  sortBy: state.sortBy,
  ...(fixedFilter ? { attribute: fixedFilter.attribute, term: fixedFilter.term } : {}),
  ...(categoryId ? { categoryId } : {}),
  ...(state.brand ? { brand: state.brand } : {}),
  ...(state.brandId ? { brandId: state.brandId } : {}),
  ...(state.search ? { search: state.search } : {}),
  ...(state.condition ? { condition: state.condition } : {}),
  ...(state.inStock ? { inStock: true } : {}),
  ...(state.minPrice !== undefined ? { minPrice: state.minPrice } : {}),
  ...(state.maxPrice !== undefined ? { maxPrice: state.maxPrice } : {}),
});

export const applyShopSearchUpdates = (
  currentParams: URLSearchParams,
  updates: ShopSearchUpdates
): URLSearchParams => {
  const nextParams = new URLSearchParams(currentParams);

  if ('sortBy' in updates) {
    setStringParam(nextParams, 'sortBy', updates.sortBy ?? null);
  }
  if ('categoryId' in updates) {
    setNumberParam(nextParams, 'categoryId', updates.categoryId ?? null);
  }
  if ('categorySlug' in updates) {
    setStringParam(nextParams, 'category', updates.categorySlug ?? null);
  }
  if ('brand' in updates) {
    setStringParam(nextParams, 'brand', updates.brand ?? null);
  }
  if ('brandId' in updates) {
    setNumberParam(nextParams, 'brandId', updates.brandId ?? null);
  }
  if ('search' in updates) {
    setStringParam(nextParams, 'search', updates.search ?? null);
  }
  if ('condition' in updates) {
    setStringParam(nextParams, 'condition', updates.condition ?? null);
    nextParams.delete('conditional');
  }
  if ('inStock' in updates) {
    setBooleanParam(nextParams, 'inStock', updates.inStock ?? null);
  }
  if ('minPrice' in updates) {
    setNonNegativeNumberParam(nextParams, 'minPrice', updates.minPrice ?? null);
  }
  if ('maxPrice' in updates) {
    setNonNegativeNumberParam(nextParams, 'maxPrice', updates.maxPrice ?? null);
  }
  if ('page' in updates) {
    setNumberParam(nextParams, 'page', updates.page ?? null);
  }

  return nextParams;
};

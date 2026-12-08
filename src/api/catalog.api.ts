import { buildQueryParams } from '@/helpers/api.helpers';
import { publicBannersResponseSchema } from '@/types/banner.types';
import {
  type CatalogBrandProductsParams,
  type CatalogProductsParams,
  catalogBrandsResponseSchema,
  catalogCategoriesResponseSchema,
  catalogCategoriesTreeResponseSchema,
  catalogProductDetailSchema,
  catalogProductsResponseSchema,
  categoryDetailSchema,
  categoryPageSchema,
} from '@/types/catalog.types';

import type { BaseQueryConfig } from './base.query';

const PRODUCTS_BASE_PATH = '/products';
const BRANDS_BASE_PATH = '/brands';
const CATEGORIES_BASE_PATH = '/categories';
const BANNERS_BASE_PATH = '/banners';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const DEFAULT_SORT_BY = 'createdAt:desc';

export const buildGetProductsRequest = (params: CatalogProductsParams = {}): BaseQueryConfig => {
  const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, sortBy = DEFAULT_SORT_BY } = params;

  return {
    url: PRODUCTS_BASE_PATH,
    method: 'GET',
    params: buildQueryParams({
      ...params,
      page,
      limit,
      sortBy,
    }),
    schema: catalogProductsResponseSchema,
    responseLabel: 'catalog products response',
  };
};

export const buildGetProductBySlugRequest = (slug: string): BaseQueryConfig => {
  return {
    url: `${PRODUCTS_BASE_PATH}/${encodeURIComponent(slug)}`,
    method: 'GET',
    schema: catalogProductDetailSchema,
    responseLabel: 'catalog product detail response',
  };
};

export const buildGetBannersRequest = (type?: string): BaseQueryConfig => {
  return {
    url: BANNERS_BASE_PATH,
    method: 'GET',
    params: buildQueryParams(type ? { type } : {}),
    schema: publicBannersResponseSchema,
    responseLabel: 'public banners response',
  };
};

export const buildGetBrandsRequest = (): BaseQueryConfig => {
  return {
    url: BRANDS_BASE_PATH,
    method: 'GET',
    schema: catalogBrandsResponseSchema,
    responseLabel: 'catalog brands response',
  };
};

export const buildGetFlatCategoriesRequest = (): BaseQueryConfig => {
  return {
    url: CATEGORIES_BASE_PATH,
    method: 'GET',
    params: { flat: 'true' },
    schema: catalogCategoriesResponseSchema,
    responseLabel: 'catalog categories response',
  };
};

export const buildGetCategoriesTreeRequest = (): BaseQueryConfig => {
  return {
    url: CATEGORIES_BASE_PATH,
    method: 'GET',
    schema: catalogCategoriesTreeResponseSchema,
    responseLabel: 'catalog categories tree response',
  };
};

export const buildGetCategoryByIdRequest = (id: number): BaseQueryConfig => {
  return {
    url: `${CATEGORIES_BASE_PATH}/${id}`,
    method: 'GET',
    schema: categoryDetailSchema,
    responseLabel: 'catalog category detail response',
  };
};

export const buildGetCategoryPageRequest = (
  slug: string,
  limit: number = DEFAULT_LIMIT
): BaseQueryConfig => {
  return {
    url: `${CATEGORIES_BASE_PATH}/${encodeURIComponent(slug)}/details`,
    method: 'GET',
    params: buildQueryParams({ limit }),
    schema: categoryPageSchema,
    responseLabel: 'catalog category page response',
  };
};

export const buildGetBrandProductsRequest = (
  brandName: string,
  params: CatalogBrandProductsParams = {}
): BaseQueryConfig => {
  const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT, sortBy = DEFAULT_SORT_BY, inStock } = params;

  return {
    url: `${BRANDS_BASE_PATH}/${encodeURIComponent(brandName)}/products`,
    method: 'GET',
    params: buildQueryParams({
      page,
      limit,
      sortBy,
      ...(typeof inStock === 'boolean' ? { inStock } : {}),
    }),
    schema: catalogProductsResponseSchema,
    responseLabel: 'brand products response',
  };
};

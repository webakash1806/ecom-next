import {
  buildGetBannersRequest,
  buildGetBrandProductsRequest,
  buildGetBrandsRequest,
  buildGetCategoriesTreeRequest,
  buildGetCategoryByIdRequest,
  buildGetCategoryPageRequest,
  buildGetFlatCategoriesRequest,
  buildGetProductBySlugRequest,
  buildGetProductsRequest,
} from '@/api/catalog.api';
import type { PublicBannerList } from '@/types/banner.types';
import type {
  CatalogBrandList,
  CatalogBrandProductsParams,
  CatalogCategoryDetail,
  CatalogCategoryList,
  CatalogCategoryNode,
  CatalogCategoryPage,
  CatalogCategoryTreeList,
  CatalogProductDetail,
  CatalogProductList,
  CatalogProductsParams,
} from '@/types/catalog.types';

import { appApi } from './appApi';

const sortItemsByName = <T extends { name: string }>(items: T[]): T[] => {
  return [...items].sort((leftItem, rightItem) =>
    leftItem.name.localeCompare(rightItem.name, undefined, { sensitivity: 'base' })
  );
};

const sortCategoryTreeByName = (categories: CatalogCategoryNode[]): CatalogCategoryNode[] => {
  return sortItemsByName(categories).map((category) => ({
    ...category,
    children: sortCategoryTreeByName(category.children),
  }));
};

export const catalogApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<CatalogProductList, CatalogProductsParams | void>({
      query: (params) => buildGetProductsRequest(params ?? {}),
      serializeQueryArgs: ({ endpointName, queryArgs }) => {
        const queryArgWithoutPage = { ...(queryArgs ?? {}) };
        delete queryArgWithoutPage.page;
        return `${endpointName}-${JSON.stringify(queryArgWithoutPage)}`;
      },
      merge: (currentCache, newData, { arg }) => {
        const page = (arg as CatalogProductsParams | void)?.page ?? 1;
        const hasCurrencyChanged =
          Boolean(currentCache.currency) &&
          Boolean(newData.currency) &&
          currentCache.currency !== newData.currency;

        if (page <= 1 || hasCurrencyChanged) {
          currentCache.results = newData.results;
        } else {
          const existingProductIndexById = new Map<number, number>();
          currentCache.results.forEach((product, index) => {
            existingProductIndexById.set(product.id, index);
          });

          newData.results.forEach((product) => {
            const existingProductIndex = existingProductIndexById.get(product.id);
            if (typeof existingProductIndex === 'number') {
              currentCache.results[existingProductIndex] = product;
              return;
            }

            existingProductIndexById.set(product.id, currentCache.results.length);
            currentCache.results.push(product);
          });
        }

        currentCache.page = newData.page;
        currentCache.limit = newData.limit;
        currentCache.totalPages = newData.totalPages;
        currentCache.totalResults = newData.totalResults;
        currentCache.currency = newData.currency;
      },
      forceRefetch: ({ currentArg, previousArg }) => {
        if (!currentArg || !previousArg) {
          return true;
        }

        return JSON.stringify(currentArg) !== JSON.stringify(previousArg);
      },
      providesTags: ['Catalog'],
    }),
    getProductBySlug: builder.query<CatalogProductDetail, string>({
      query: (slug) => buildGetProductBySlugRequest(slug),
      providesTags: (_result, _error, slug) => [{ type: 'Catalog', id: `product-${slug}` }],
    }),
    getBanners: builder.query<PublicBannerList, string | undefined>({
      query: (type) => buildGetBannersRequest(type),
      providesTags: ['Catalog'],
    }),
    getBrands: builder.query<CatalogBrandList, void>({
      query: () => buildGetBrandsRequest(),
      providesTags: ['Catalog'],
    }),
    getFlatCategories: builder.query<CatalogCategoryList, void>({
      query: () => buildGetFlatCategoriesRequest(),
      transformResponse: (response: CatalogCategoryList): CatalogCategoryList => ({
        ...response,
        results: sortItemsByName(response.results),
      }),
      providesTags: ['Catalog'],
    }),
    getCategoriesTree: builder.query<CatalogCategoryTreeList, void>({
      query: () => buildGetCategoriesTreeRequest(),
      transformResponse: (response: CatalogCategoryTreeList): CatalogCategoryTreeList => ({
        ...response,
        results: sortCategoryTreeByName(response.results),
      }),
      providesTags: ['Catalog'],
    }),
    getCategoryById: builder.query<CatalogCategoryDetail, number>({
      query: (id) => buildGetCategoryByIdRequest(id),
      transformResponse: (response: CatalogCategoryDetail): CatalogCategoryDetail => ({
        ...response,
        children: sortItemsByName(response.children),
      }),
      providesTags: (_result, _error, id) => [{ type: 'Catalog', id: `category-${id}` }],
    }),
    getCategoryPage: builder.query<CatalogCategoryPage, { slug: string; limit?: number }>({
      query: ({ slug, limit }) => buildGetCategoryPageRequest(slug, limit),
      transformResponse: (response: CatalogCategoryPage): CatalogCategoryPage => ({
        ...response,
        subcategories: sortItemsByName(response.subcategories),
      }),
      providesTags: (_result, _error, { slug }) => [
        { type: 'Catalog', id: `category-page-${slug}` },
      ],
    }),
    getBrandProducts: builder.query<
      CatalogProductList,
      { brandName: string; params?: CatalogBrandProductsParams }
    >({
      query: ({ brandName, params }) => buildGetBrandProductsRequest(brandName, params),
      providesTags: (_result, _error, { brandName }) => [
        { type: 'Catalog', id: `brand-products-${brandName}` },
      ],
    }),
  }),
});

export const {
  useGetBannersQuery,
  useGetBrandsQuery,
  useGetBrandProductsQuery,
  useGetCategoryByIdQuery,
  useGetCategoryPageQuery,
  useGetCategoriesTreeQuery,
  useGetFlatCategoriesQuery,
  useGetProductBySlugQuery,
  useGetProductsQuery,
} = catalogApi;

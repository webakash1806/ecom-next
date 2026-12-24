import {
  useGetBannersQuery,
  useGetBrandProductsQuery,
  useGetBrandsQuery,
  useGetCategoriesTreeQuery,
  useGetCategoryByIdQuery,
  useGetCategoryPageQuery,
  useGetFlatCategoriesQuery,
  useGetProductBySlugQuery,
  useGetProductsQuery,
} from '@/store/api/catalogApi';
import { useAppSelector } from '@/store/hooks';
import { DEFAULT_CURRENCY, selectCurrency } from '@/store/slices/currencySlice';
import type { PublicBanner } from '@/types/banner.types';
import type {
  CatalogBrand,
  CatalogBrandProductsParams,
  CatalogCategory,
  CatalogCategoryChild,
  CatalogCategoryDetail,
  CatalogCategoryNode,
  CatalogCategoryPage,
  CatalogProduct,
  CatalogProductDetail,
  CatalogProductsParams,
} from '@/types/catalog.types';

export const useProductsQuery = (params: CatalogProductsParams, enabled: boolean = true) => {
  return useGetProductsQuery(params, {
    skip: !enabled,
  });
};

/**
 * Top end of the price filter. The fixed limit is in rupees; for any other currency ask for
 * the dearest product in the same list. Undefined until that is known.
 */
export const usePriceFilterMax = (
  params: CatalogProductsParams,
  rupeeMax: number,
  enabled: boolean = true
): number | undefined => {
  const isRupee = useAppSelector(selectCurrency) === DEFAULT_CURRENCY;
  const { data } = useProductsQuery(
    {
      ...params,
      page: 1,
      limit: 1,
      sortBy: 'price:desc',
      minPrice: undefined,
      maxPrice: undefined,
    },
    enabled && !isRupee
  );

  if (isRupee) return rupeeMax;
  if (data?.currency === DEFAULT_CURRENCY) return undefined; // still the previous currency
  return Math.ceil(Number(data?.results[0]?.price ?? 0)) || undefined;
};

export const useBrandsQuery = (enabled: boolean = true) => {
  return useGetBrandsQuery(undefined, {
    skip: !enabled,
  });
};

export const useProductBySlugQuery = (slug?: string) => {
  return useGetProductBySlugQuery(slug ?? '', {
    skip: !slug,
  });
};

export const useBannersQuery = (type?: string, enabled: boolean = true) => {
  return useGetBannersQuery(type, {
    skip: !enabled,
  });
};

export const useFlatCategoriesQuery = (enabled: boolean = true) => {
  return useGetFlatCategoriesQuery(undefined, {
    skip: !enabled,
  });
};

export const useCategoriesTreeQuery = (enabled: boolean = true) => {
  return useGetCategoriesTreeQuery(undefined, {
    skip: !enabled,
  });
};

export const useCategoryByIdQuery = (categoryId?: number, enabled: boolean = true) => {
  return useGetCategoryByIdQuery(categoryId ?? 0, {
    skip: !enabled || !categoryId,
  });
};

export const useCategoryPageQuery = (slug?: string, limit?: number, enabled: boolean = true) => {
  return useGetCategoryPageQuery(
    { slug: slug ?? '', limit },
    {
      skip: !enabled || !slug,
    }
  );
};

export const useBrandProductsQuery = (
  brandName?: string,
  params: CatalogBrandProductsParams = {},
  enabled: boolean = true
) => {
  return useGetBrandProductsQuery(
    { brandName: brandName ?? '', params },
    {
      skip: !enabled || !brandName,
    }
  );
};

export type {
  CatalogBrand,
  CatalogCategory,
  CatalogCategoryChild,
  CatalogCategoryDetail,
  CatalogCategoryPage,
  CatalogCategoryNode,
  CatalogProduct,
  CatalogProductDetail,
  PublicBanner,
};

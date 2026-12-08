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

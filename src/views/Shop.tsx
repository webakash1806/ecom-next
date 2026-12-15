'use client';

import { useEffect, useMemo, useState } from 'react';
import { useInView } from 'react-intersection-observer';
import { Link, useSearchParams } from 'react-router-dom';

import { SlidersHorizontal } from 'lucide-react';

import ProductFiltersSidebar from '@/components/product/ProductFiltersSidebar';
import ProductToolbar from '@/components/product/ProductToolbar';
import ShopProductGrid from '@/components/shop/ShopProductGrid';
import { getProductNumericPrice } from '@/components/shop/shop-product.helpers';
import { applyShopSearchUpdates, parseShopSearchState } from '@/components/shop/shop-query.helpers';
import { SHOP_DEFAULT_PAGE, SHOP_PAGE_SIZE } from '@/components/shop/shop.constants';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import type { AttributePageType } from '@/helpers/catalog.helpers';
import { useBrandsQuery, useCategoriesTreeQuery, useProductsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogCategoryNode, CatalogSortBy } from '@/types/catalog.types';

const normalizeCategorySlug = (value: string) => value.trim().toLowerCase();

const findCategoryIdBySlug = (
  categories: CatalogCategoryNode[],
  targetSlug: string
): number | undefined => {
  for (const category of categories) {
    if (normalizeCategorySlug(category.slug) === targetSlug) {
      return category.id;
    }

    if (category.children.length > 0) {
      const childMatch = findCategoryIdBySlug(category.children, targetSlug);
      if (childMatch !== undefined) {
        return childMatch;
      }
    }
  }

  return undefined;
};

type ShopProps = {
  /** Set on the model, product-code and compatible-brand pages. */
  fixedFilter?: { attribute: AttributePageType; term: string; title: string };
};

const Shop = ({ fixedFilter }: ShopProps) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const searchState = useMemo(() => parseShopSearchState(searchParams), [searchParams]);
  const categoriesTreeQuery = useCategoriesTreeQuery();
  const brandsQuery = useBrandsQuery();
  const categoryTree = categoriesTreeQuery.data?.results;
  const searchCategoryId = searchState.categoryId;
  const searchCategorySlug = searchState.categorySlug;

  const resolvedCategoryId = useMemo(() => {
    if (searchCategoryId) {
      return searchCategoryId;
    }

    const targetSlug = searchCategorySlug ? normalizeCategorySlug(searchCategorySlug) : undefined;
    if (!targetSlug || !categoryTree || categoryTree.length === 0) {
      return undefined;
    }

    return findCategoryIdBySlug(categoryTree, targetSlug);
  }, [categoryTree, searchCategoryId, searchCategorySlug]);

  const isCategorySlugPendingResolution = Boolean(
    searchState.categorySlug &&
    searchState.categoryId === undefined &&
    resolvedCategoryId === undefined &&
    (categoriesTreeQuery.isLoading || categoriesTreeQuery.isFetching)
  );

  const productQueryParams = useMemo(
    () => ({
      page: searchState.page,
      limit: SHOP_PAGE_SIZE,
      sortBy: searchState.sortBy,
      ...(fixedFilter ? { attribute: fixedFilter.attribute, term: fixedFilter.term } : {}),
      ...(resolvedCategoryId ? { categoryId: resolvedCategoryId } : {}),
      ...(searchState.brand ? { brand: searchState.brand } : {}),
      ...(searchState.brandId ? { brandId: searchState.brandId } : {}),
      ...(searchState.search ? { search: searchState.search } : {}),
      ...(searchState.condition ? { condition: searchState.condition } : {}),
      ...(searchState.inStock ? { inStock: true } : {}),
      ...(searchState.minPrice !== undefined ? { minPrice: searchState.minPrice } : {}),
      ...(searchState.maxPrice !== undefined ? { maxPrice: searchState.maxPrice } : {}),
    }),
    [
      fixedFilter,
      searchState.brand,
      searchState.brandId,
      searchState.condition,
      searchState.inStock,
      searchState.maxPrice,
      searchState.minPrice,
      searchState.page,
      searchState.search,
      searchState.sortBy,
      resolvedCategoryId,
    ]
  );

  const productsQuery = useProductsQuery(productQueryParams, !isCategorySlugPendingResolution);

  const updateSearchState = (updates: {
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
  }) => {
    const nextParams = applyShopSearchUpdates(searchParams, updates);
    setSearchParams(nextParams, { replace: true, preventScrollReset: true });
  };

  const handleSortChange = (sortBy: CatalogSortBy) => {
    updateSearchState({
      sortBy,
      page: SHOP_DEFAULT_PAGE,
    });
  };

  const handleCategoryChange = (categoryId?: number) => {
    updateSearchState({
      categoryId: categoryId ?? null,
      categorySlug: null,
      page: SHOP_DEFAULT_PAGE,
    });
    setIsMobileFiltersOpen(false);
  };

  const handleBrandChange = (brand?: string, brandId?: number) => {
    updateSearchState({
      brand: brand ?? null,
      brandId: brandId ?? null,
      page: SHOP_DEFAULT_PAGE,
    });
    setIsMobileFiltersOpen(false);
  };

  const handleSearchSubmit = (searchInput: string) => {
    updateSearchState({
      search: searchInput || null,
      page: SHOP_DEFAULT_PAGE,
    });
  };

  const handleInStockChange = (enabled: boolean) => {
    updateSearchState({
      inStock: enabled ? true : null,
      page: SHOP_DEFAULT_PAGE,
    });
    setIsMobileFiltersOpen(false);
  };

  const handlePriceRangeApply = (minPrice?: number, maxPrice?: number) => {
    updateSearchState({
      minPrice: minPrice ?? null,
      maxPrice: maxPrice ?? null,
      page: SHOP_DEFAULT_PAGE,
    });
    setIsMobileFiltersOpen(false);
  };

  const handlePriceRangeClear = () => {
    updateSearchState({
      minPrice: null,
      maxPrice: null,
      page: SHOP_DEFAULT_PAGE,
    });
    setIsMobileFiltersOpen(false);
  };

  const handleResetFilters = () => {
    setSearchParams({}, { replace: true, preventScrollReset: true });
  };

  useEffect(() => {
    if (!searchState.categorySlug || searchState.categoryId !== undefined) {
      return;
    }

    if (categoriesTreeQuery.isLoading || categoriesTreeQuery.isFetching) {
      return;
    }

    const nextParams = applyShopSearchUpdates(searchParams, {
      categoryId: resolvedCategoryId ?? null,
      categorySlug: null,
      page: SHOP_DEFAULT_PAGE,
    });

    if (nextParams.toString() !== searchParams.toString()) {
      setSearchParams(nextParams, { replace: true, preventScrollReset: true });
    }
  }, [
    categoriesTreeQuery.isFetching,
    categoriesTreeQuery.isLoading,
    resolvedCategoryId,
    searchParams,
    searchState.categoryId,
    searchState.categorySlug,
    setSearchParams,
  ]);

  const hasPriceRangeFilter =
    searchState.minPrice !== undefined || searchState.maxPrice !== undefined;
  const activeSidebarFiltersCount = [
    resolvedCategoryId !== undefined,
    searchState.brand !== undefined || searchState.brandId !== undefined,
    searchState.condition !== undefined,
    searchState.inStock === true,
    hasPriceRangeFilter,
  ].filter(Boolean).length;
  const totalResults = productsQuery.data?.totalResults ?? 0;
  const displayedResultsCount = totalResults;
  const totalPages = productsQuery.data?.totalPages ?? 0;
  const currentPage = productsQuery.data?.page ?? searchState.page;
  const isInitialProductsLoading =
    isCategorySlugPendingResolution || (productsQuery.isLoading && !productsQuery.data);
  const hasMorePages = totalPages > 0 && currentPage < totalPages;
  const priceBoundValues = useMemo(() => {
    const productList = productsQuery.data?.results ?? [];
    const numericPrices = productList
      .map((product) => getProductNumericPrice(product))
      .filter((price): price is number => price !== null);

    if (numericPrices.length === 0) {
      return {
        min: 0,
        max: 290000,
      };
    }

    return {
      min: 0,
      max: Math.max(290000, Math.ceil(Math.max(...numericPrices))),
    };
  }, [productsQuery.data?.results]);

  const { ref: loadMoreRef } = useInView({
    rootMargin: '320px 0px',
    threshold: 0,
    onChange: (inView) => {
      if (!inView || !hasMorePages || productsQuery.isFetching) {
        return;
      }

      updateSearchState({ page: currentPage + 1 });
    },
  });
  const filterSidebarKey = `${searchState.minPrice ?? 'min-none'}-${searchState.maxPrice ?? 'max-none'}`;
  const filtersSidebarProps = {
    categories: categoriesTreeQuery.data?.results ?? [],
    brands: brandsQuery.data?.results ?? [],
    currency: productsQuery.data?.currency,
    initialMinPrice: searchState.minPrice,
    initialMaxPrice: searchState.maxPrice,
    priceMinBound: priceBoundValues.min,
    priceMaxBound: priceBoundValues.max,
    selectedCategoryId: resolvedCategoryId,
    selectedBrand: searchState.brand,
    selectedBrandId: searchState.brandId,
    inStockOnly: searchState.inStock === true,
    isCategoriesLoading: categoriesTreeQuery.isLoading,
    isBrandsLoading: brandsQuery.isLoading,
    onApplyPriceRange: handlePriceRangeApply,
    onCategoryChange: handleCategoryChange,
    onBrandChange: handleBrandChange,
    onClearPriceRange: handlePriceRangeClear,
    onInStockChange: handleInStockChange,
  };

  return (
    <section className="bg-[#f2f4f8] px-3 py-4 md:px-6 md:py-6">
      <div className="mx-auto w-full max-w-[1400px]">
        <div className="pb-3">
          <nav aria-label="breadcrumb">
            <ol className="flex items-center gap-2 text-xs text-slate-600">
              <li>
                <Link to="/" className="hover:text-primary">
                  Home
                </Link>
              </li>
              <li>/</li>
              <li className="font-medium text-slate-700">{fixedFilter?.title ?? 'Products'}</li>
            </ol>
          </nav>
          {fixedFilter ? (
            <h1 className="mt-2 text-xl font-semibold text-slate-900 md:text-2xl">
              {fixedFilter.title}
            </h1>
          ) : null}
        </div>

        <div className="mb-3 lg:hidden">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full justify-center"
            onClick={() => setIsMobileFiltersOpen(true)}
          >
            <SlidersHorizontal size={16} />
            Filters
            {activeSidebarFiltersCount > 0 ? ` (${activeSidebarFiltersCount})` : ''}
          </Button>
        </div>

        <Drawer open={isMobileFiltersOpen} onOpenChange={setIsMobileFiltersOpen}>
          <DrawerContent side="left" className="w-[88%] max-w-[360px] p-0 sm:max-w-[360px]">
            <DrawerHeader className="pr-12">
              <DrawerTitle>Filters</DrawerTitle>
              <DrawerDescription>Select filters to refine products</DrawerDescription>
            </DrawerHeader>
            <DrawerBody className="bg-[#f2f4f8] p-3">
              <ProductFiltersSidebar key={`mobile-${filterSidebarKey}`} {...filtersSidebarProps} />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
        <ProductToolbar
          initialSearchInput={searchState.search ?? ''}
          selectedSortBy={searchState.sortBy}
          totalResults={displayedResultsCount}
          onSearchSubmit={handleSearchSubmit}
          onSortByChange={handleSortChange}
          onResetFilters={handleResetFilters}
        />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_minmax(0,1fr)] lg:gap-5">
          <div className="hidden lg:block">
            <ProductFiltersSidebar key={`desktop-${filterSidebarKey}`} {...filtersSidebarProps} />
          </div>

          <div className="min-w-0">
            <ShopProductGrid
              currency={productsQuery.data?.currency}
              products={productsQuery.data?.results ?? []}
              isLoading={isInitialProductsLoading}
              isError={productsQuery.isError}
            />

            <div className="pb-2">
              {hasMorePages ? (
                <div ref={loadMoreRef} className="mt-6 flex items-center justify-center">
                  <div className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                    {productsQuery.isFetching ? 'Loading more products...' : 'Scroll to load more'}
                  </div>
                </div>
              ) : (
                <div className="mt-6 flex items-center justify-center">
                  <div className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-600">
                    You have reached the end.
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Shop;

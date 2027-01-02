'use client';

import { useParams } from 'react-router-dom';

import ErrorView from '@/components/ErrorView';
import SidePage, { SidePageLoading } from '@/components/catalog/SidePage';
import { toBrandTiles } from '@/components/catalog/tile-groups';
import { BRAND_PRODUCTS_LIMIT } from '@/components/shop/shop.constants';
import { findBrandByName, getBrandProductsPath } from '@/helpers/catalog.helpers';
import { useBrandProductsQuery, useBrandsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogBrandList, CatalogProductList } from '@/types/catalog.types';

interface BrandDetailProps {
  /** Both are sent with the page. Shown until the browser has its own copy. */
  serverBrands?: CatalogBrandList;
  serverProducts?: CatalogProductList;
}

const BrandDetail = ({ serverBrands, serverProducts }: BrandDetailProps) => {
  const { slug = '' } = useParams<{ slug: string }>();
  const { data: brandList = serverBrands } = useBrandsQuery();
  const productsQuery = useBrandProductsQuery(
    slug,
    { page: 1, limit: BRAND_PRODUCTS_LIMIT, sortBy: 'name:asc' },
    Boolean(slug)
  );

  const brands = brandList?.results ?? [];
  const brand = brands.find((item) => item.slug === slug) ?? findBrandByName(brands, slug);
  const products = productsQuery.data ?? serverProducts;

  if (productsQuery.isLoading && !products) return <SidePageLoading />;

  if (!products) {
    return (
      <ErrorView error={productsQuery.error} onRetry={() => void productsQuery.refetch()} />
    );
  }

  // Brands without products would only lead to empty pages.
  const others = brands.filter((item) => item.productCount > 0 || item === brand);

  return (
    <SidePage
      name={brand?.name ?? slug}
      path={[{ name: 'Brands', to: '/brands' }]}
      side={
        brand && {
          label: 'Brands',
          items: toBrandTiles(others).map((tile) => ({
            ...tile,
            id: String(tile.id),
            pictures: [tile],
          })),
          currentId: String(brand.id),
        }
      }
      description={brand?.description}
      products={products}
      productCount={products.totalResults}
      allProductsPath={getBrandProductsPath(brand?.slug ?? slug)}
      hasServerPrices={!productsQuery.data && !productsQuery.isError}
    />
  );
};

export default BrandDetail;

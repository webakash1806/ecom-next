import { useMemo } from 'react';
import { useLocation } from 'react-router-dom';

import ErrorView from '@/components/ErrorView';
import ProductCard from '@/components/home/ProductCard';
import { useTrackProductList } from '@/lib/tracking';
import type { CatalogProduct } from '@/types/catalog.types';

import {
  getProductCutPrice,
  getProductDiscountPercent,
  getProductDisplayPrice,
  getProductImageUrl,
  getProductRating,
} from './shop-product.helpers';

type ShopProductGridProps = {
  currency?: string;
  gridClassName?: string;
  /** Set when the list could not be loaded. */
  error?: unknown;
  onRetry?: () => void;
  isLoading: boolean;
  products: CatalogProduct[];
};

const DEFAULT_GRID_CLASS = 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4';

const ShopProductGrid = ({
  currency,
  gridClassName,
  error,
  onRetry,
  isLoading,
  products,
}: ShopProductGridProps) => {
  const resolvedGridClassName = gridClassName ?? DEFAULT_GRID_CLASS;
  const { pathname, search } = useLocation();
  // The page's own address names the list, e.g. "/product-category/toner".
  const listName = new URLSearchParams(search).has('search') ? 'Search results' : pathname;
  const productIds = useMemo(() => products.map((product) => product.id), [products]);
  useTrackProductList(listName, productIds);

  if (isLoading) {
    return (
      <section className={resolvedGridClassName}>
        {Array.from({ length: 10 }).map((_, index) => (
          <div
            key={`shop-product-skeleton-${index}`}
            className="h-[360px] animate-pulse rounded-[8px] border border-slate-200 bg-slate-100"
          />
        ))}
      </section>
    );
  }

  if (error) {
    return <ErrorView error={error} title="We couldn't load the products" onRetry={onRetry} />;
  }

  if (products.length === 0) {
    return (
      <section className="rounded-lg border border-slate-200 bg-white px-4 py-6">
        <h3 className="text-base font-semibold text-slate-900">No products found</h3>
        <p className="mt-1 text-sm text-slate-600">
          Try adjusting search or filter options to see more results.
        </p>
      </section>
    );
  }

  return (
    <section>
      <div data-product-list={listName} className={resolvedGridClassName}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            title={product.name}
            price={getProductDisplayPrice(product, currency)}
            regularPrice={getProductCutPrice(product, currency)}
            isOnSale={product.onSale}
            rating={getProductRating(product)}
            reviewCount={product.ratingCount}
            imageUrl={getProductImageUrl(product)}
            imageSrcSet={product.primaryImage?.srcSet}
            discountPercent={getProductDiscountPercent(product)}
            productId={product.id}
            productSlug={product.slug}
            productType={product.type}
            stockStatus={product.stockStatus}
          />
        ))}
      </div>
    </section>
  );
};

export default ShopProductGrid;

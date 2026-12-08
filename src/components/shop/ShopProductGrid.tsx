import ProductCard from '@/components/home/ProductCard';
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
  isError: boolean;
  isLoading: boolean;
  products: CatalogProduct[];
};

const DEFAULT_GRID_CLASS = 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4';

const ShopProductGrid = ({
  currency,
  gridClassName,
  isError,
  isLoading,
  products,
}: ShopProductGridProps) => {
  const resolvedGridClassName = gridClassName ?? DEFAULT_GRID_CLASS;

  if (isLoading) {
    return (
      <section className={resolvedGridClassName}>
        {Array.from({ length: 10 }).map((_, index) => (
          <div
            key={`shop-product-skeleton-${index}`}
            className="h-[360px] animate-pulse rounded-md border border-slate-200 bg-slate-100"
          />
        ))}
      </section>
    );
  }

  if (isError) {
    return (
      <section className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-5">
        <p className="text-sm font-medium text-rose-700">
          We could not load shop products right now. Please refresh and try again.
        </p>
      </section>
    );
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
      <div className={resolvedGridClassName}>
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

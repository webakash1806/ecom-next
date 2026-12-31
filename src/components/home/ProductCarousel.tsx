import { useMemo } from 'react';

import Carousel from '@/components/Carousel';
import { useTrackProductList } from '@/lib/tracking';

import ProductCard from './ProductCard';
import { parseProductIdFromCarouselItemId } from './product-carousel.helpers';

export type ProductCarouselItem = {
  discountPercent?: number;
  id: string;
  imageUrl: string;
  imageSrcSet?: string | null;
  isAddingToCart?: boolean;
  isBuyingNow?: boolean;
  isOnSale?: boolean;
  onAddToCart?: () => void;
  onBuyNow?: () => void;
  onCardClick?: () => void;
  price: string;
  productId?: number;
  productSlug?: string;
  productType?: string;
  regularPrice?: string;
  rating: number;
  reviewCount: number;
  stockStatus?: string;
  title: string;
};

type ProductCarouselProps = {
  isLoading?: boolean;
  navKey: string;
  nextAriaLabel: string;
  prevAriaLabel: string;
  products: ProductCarouselItem[];
  skeletonCount?: number;
};

const ProductCarousel = ({
  isLoading = false,
  navKey,
  nextAriaLabel,
  prevAriaLabel,
  products,
  skeletonCount = 8,
}: ProductCarouselProps) => {
  const productIds = useMemo(
    () => products.map((item) => item.productId ?? parseProductIdFromCarouselItemId(item.id)),
    [products]
  );
  useTrackProductList(navKey, productIds);

  return (
    <div data-product-list={navKey} className="relative">
      <Carousel
        className="[--gap:10px] [--slides:1.6] min-[420px]:[--slides:2] sm:[--gap:12px] sm:[--slides:3.2] md:[--slides:2.6] lg:[--gap:8px] lg:[--slides:7]"
        prevLabel={prevAriaLabel}
        nextLabel={nextAriaLabel}
        arrowClassName="h-10 w-10 lg:flex border-slate-300 bg-white text-blue-700 hover:bg-blue-700 hover:text-white disabled:hover:bg-white disabled:hover:text-blue-700"
        arrowSize={18}
        arrowStrokeWidth={2.5}
      >
        {isLoading
          ? Array.from({ length: skeletonCount }).map((_, index) => (
              <div
                key={`${navKey}-product-skeleton-${index}`}
                className="flex h-full flex-col rounded-md p-1"
              >
                <div className="h-48 w-full animate-pulse rounded-[8px] border border-slate-200 bg-slate-200" />
                <div className="mt-2.5 flex flex-1 flex-col gap-2">
                  <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
                  <div className="h-10 w-full animate-pulse rounded bg-slate-200" />
                  <div className="h-5 w-24 animate-pulse rounded bg-slate-200" />
                  <div className="h-8 w-full animate-pulse rounded bg-slate-200" />
                </div>
              </div>
            ))
          : null}

        {products.map((product) => {
          const parsedProductId = parseProductIdFromCarouselItemId(product.id);
          const resolvedProductId = product.productId ?? parsedProductId;

          return (
            <ProductCard
              key={product.id}
              discountPercent={product.discountPercent}
              title={product.title}
              price={product.price}
              regularPrice={product.regularPrice}
              isOnSale={product.isOnSale}
              rating={product.rating}
              reviewCount={product.reviewCount}
              imageUrl={product.imageUrl}
              imageSrcSet={product.imageSrcSet}
              productId={resolvedProductId}
              productSlug={product.productSlug}
              productType={product.productType}
              stockStatus={product.stockStatus}
              isAddingToCart={product.isAddingToCart}
              isBuyingNow={product.isBuyingNow}
              onAddToCart={product.onAddToCart}
              onBuyNow={product.onBuyNow}
              onCardClick={product.onCardClick}
            />
          );
        })}
      </Carousel>
    </div>
  );
};

export default ProductCarousel;

import { type CSSProperties, useMemo } from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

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
  carouselClassName?: string;
  isLoading?: boolean;
  largeSlidesPerView?: number;
  navKey: string;
  nextAriaLabel: string;
  prevAriaLabel: string;
  products: ProductCarouselItem[];
  skeletonCount?: number;
};

const ProductCarousel = ({
  carouselClassName = 'px-0.5 pt-2.5 pb-3.5',
  isLoading = false,
  largeSlidesPerView = 7,
  navKey,
  nextAriaLabel,
  prevAriaLabel,
  products,
  skeletonCount = 8,
}: ProductCarouselProps) => {
  const prevClass = `${navKey}-nav-prev`;
  const nextClass = `${navKey}-nav-next`;
  const productIds = useMemo(
    () => products.map((item) => item.productId ?? parseProductIdFromCarouselItemId(item.id)),
    [products]
  );
  useTrackProductList(navKey, productIds);

  return (
    <div data-product-list={navKey} className="relative [&_.swiper-button-disabled]:!pointer-events-auto [&_.swiper-button-disabled]:cursor-not-allowed [&_.swiper-button-disabled]:opacity-40 [&_.swiper-button-lock]:hidden">
      <Swiper
        modules={[Navigation, A11y]}
        watchOverflow
        navigation={{
          prevEl: `.${prevClass}`,
          nextEl: `.${nextClass}`,
        }}
        spaceBetween={10}
        slidesPerView={1.6}
        breakpoints={{
          420: {
            slidesPerView: 2,
            spaceBetween: 10,
          },
          640: {
            slidesPerView: 3.2,
            spaceBetween: 12,
          },
          768: {
            slidesPerView: 2.6,
            spaceBetween: 12,
          },
          1024: {
            slidesPerView: largeSlidesPerView,
            spaceBetween: 8,
          },
        }}
        style={{ '--slides-lg': largeSlidesPerView } as CSSProperties}
        // Same numbers as slidesPerView and spaceBetween above, for the time before Swiper starts.
        className={`[--gap:10px] [--slides:1.6] min-[420px]:[--slides:2] sm:[--gap:12px] sm:[--slides:3.2] md:[--slides:2.6] lg:[--gap:8px] lg:[--slides:var(--slides-lg)] ${carouselClassName}`}
      >
        {isLoading
          ? Array.from({ length: skeletonCount }).map((_, index) => (
              <SwiperSlide key={`${navKey}-product-skeleton-${index}`} className="h-auto">
                <div className="flex h-full flex-col rounded-md p-1">
                  <div className="h-48 w-full animate-pulse rounded-md border border-slate-200 bg-slate-200" />
                  <div className="mt-2.5 flex flex-1 flex-col gap-2">
                    <div className="h-3 w-20 animate-pulse rounded bg-slate-200" />
                    <div className="h-10 w-full animate-pulse rounded bg-slate-200" />
                    <div className="h-5 w-24 animate-pulse rounded bg-slate-200" />
                    <div className="h-8 w-full animate-pulse rounded bg-slate-200" />
                  </div>
                </div>
              </SwiperSlide>
            ))
          : null}

        {products.map((product) => {
          const parsedProductId = parseProductIdFromCarouselItemId(product.id);
          const resolvedProductId = product.productId ?? parsedProductId;

          return (
            <SwiperSlide key={product.id} className="h-auto">
              <ProductCard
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
            </SwiperSlide>
          );
        })}
      </Swiper>

      <button
        type="button"
        aria-label={prevAriaLabel}
        className={`${prevClass} absolute top-1/2 left-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-blue-700 lg:flex`}
      >
        <ChevronLeft size={18} strokeWidth={2.5} />
      </button>
      <button
        type="button"
        aria-label={nextAriaLabel}
        className={`${nextClass} absolute top-1/2 right-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-blue-700 lg:flex`}
      >
        <ChevronRight size={18} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default ProductCarousel;

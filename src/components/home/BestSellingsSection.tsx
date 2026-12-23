import { ChevronRight } from 'lucide-react';

import PrefetchLink from '@/components/PrefetchLink';
import {
  getProductCutPrice,
  getProductDiscountPercent,
  getProductDisplayPrice,
  getProductImageUrl,
  getProductRating,
} from '@/components/shop/shop-product.helpers';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { useProductsQuery } from '@/hooks/useCatalog.hooks';

import ProductCarousel, { type ProductCarouselItem } from './ProductCarousel';

const NEW_ARRIVALS_LIMIT = 30;

const BestSellingsSection = () => {
  const newArrivalsQuery = useProductsQuery({
    page: 1,
    limit: NEW_ARRIVALS_LIMIT,
    sortBy: 'createdAt:desc',
  });
  const productsCurrency = newArrivalsQuery.data?.currency;

  const isNewArrivalsLoading =
    (newArrivalsQuery.isLoading || newArrivalsQuery.isFetching) && !newArrivalsQuery.data;

  const newArrivalProducts: ProductCarouselItem[] = (newArrivalsQuery.data?.results ?? []).map(
    (product) => ({
      id: `new-arrival-${product.id}`,
      title: product.name,
      price: getProductDisplayPrice(product, productsCurrency),
      regularPrice: getProductCutPrice(product, productsCurrency),
      isOnSale: product.onSale,
      rating: getProductRating(product),
      reviewCount: product.ratingCount,
      discountPercent: getProductDiscountPercent(product) ?? 0,
      imageUrl: getProductImageUrl(product),
      imageSrcSet: product.primaryImage?.srcSet,
      productId: product.id,
      productSlug: product.slug,
      productType: product.type,
      stockStatus: product.stockStatus,
    })
  );

  return (
    <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#DDE9FF] px-2 py-4 shadow-md md:px-6 md:py-8 lg:px-6 lg:py-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-slate-900 md:text-2xl">
          New arrivals
        </h2>
        <PrefetchLink
          to={`${SHOP_PATH}?sortBy=createdAt:desc`}
          className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-indigo-100 px-4 py-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-indigo-200"
        >
          View all
          <ChevronRight size={16} />
        </PrefetchLink>
      </div>

      <ProductCarousel
        isLoading={isNewArrivalsLoading}
        navKey="new-arrivals"
        prevAriaLabel="Previous new arrival products"
        nextAriaLabel="Next new arrival products"
        products={newArrivalProducts}
        largeSlidesPerView={7}
        carouselClassName="px-0.5 pt-3 pb-2"
      />
    </section>
  );
};

export default BestSellingsSection;

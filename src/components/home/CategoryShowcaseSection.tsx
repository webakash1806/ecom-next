import { ChevronRight, Grid2x2 } from 'lucide-react';

import Carousel from '@/components/Carousel';
import PrefetchLink from '@/components/PrefetchLink';
import {
  getProductCutPrice,
  getProductDiscountPercent,
  getProductDisplayPrice,
  getProductImageUrl,
  getProductRating,
} from '@/components/shop/shop-product.helpers';
import {
  getBannerRedirectPath,
  getCategoryPath,
  getCategoryProductsPath,
  getCategoryProductsPathBySlug,
} from '@/helpers/catalog.helpers';
import { buttonVariants } from '@/components/ui/button';
import { handleApiError } from '@/helpers/error.helpers';
import { type CatalogCategoryChild, useCategoryPageQuery } from '@/hooks/useCatalog.hooks';
import { cn } from '@/lib/utils';
import type { CatalogCategoryPage } from '@/types/catalog.types';

import ProductCarousel, { type ProductCarouselItem } from './ProductCarousel';

type CategoryShowcaseSectionProps = {
  categoryCardBackgroundClassName: string;
  categoryCardBorderClassName: string;
  categoryEmptyMessage: string;
  categoryLoadErrorMessage: string;
  categorySlug: string;
  /** Sent with the page. Shown until this section's own data arrives. */
  serverPage?: CatalogCategoryPage | null;
  heroImageAlt: string;
  /** On a phone its banner is the page's biggest picture, so load it first. */
  isFirstOnPage?: boolean;
  navKey: string;
  nextCategoryAriaLabel: string;
  nextProductsAriaLabel: string;
  prevCategoryAriaLabel: string;
  prevProductsAriaLabel: string;
  productIdPrefix: string;
  productLoadErrorMessage: string;
  productsLimit?: number;
  sectionClassName: string;
  title: string;
};

type CategoryCardProps = {
  backgroundClassName: string;
  borderClassName: string;
  category: CatalogCategoryChild;
};

const CategoryCard = ({ backgroundClassName, borderClassName, category }: CategoryCardProps) => {
  return (
    <PrefetchLink to={getCategoryPath(category.slug)} className="block h-full">
      <article
        className={cn(
          'relative h-full overflow-hidden rounded-xl border p-1.5 shadow-sm',
          borderClassName,
          !category.imageUrl && backgroundClassName
        )}
      >
        {category.imageUrl ? (
          <>
            <img
              sizes="48px"
              srcSet={category.imageSrcSet ?? undefined}
              src={category.imageUrl}
              alt=""
              aria-hidden
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover blur-md"
            />
          </>
        ) : null}

        <div className="relative z-10">
          <div
            className={cn('relative overflow-hidden rounded-lg border bg-white', borderClassName)}
          >
            {category.imageUrl ? (
              <img
                sizes="auto, 240px"
                srcSet={category.imageSrcSet ?? undefined}
                src={category.imageUrl}
                alt={category.name}
                loading="lazy"
                className="aspect-square w-full bg-white object-contain"
              />
            ) : (
              <div className="flex aspect-square w-full items-center justify-center bg-slate-100 text-slate-400">
                <Grid2x2 size={22} />
              </div>
            )}
            <div className="pointer-events-none absolute bottom-0 z-20 flex w-full justify-center text-center">
              <span className="w-full bg-gradient-to-r from-[#00A6F1] to-[#02BA85] px-2.5 py-0.5 text-[13px] font-semibold text-white shadow-sm backdrop-blur-sm">
                {category.productCount} Products
              </span>
            </div>
          </div>

          <div className="px-1 py-0.5">
            <h3 className="line-clamp-1 text-center text-sm font-semibold text-[#2f343d]">
              {category.name}
            </h3>
          </div>
        </div>
      </article>
    </PrefetchLink>
  );
};

const CategoryShowcaseSection = ({
  categoryCardBackgroundClassName,
  categoryCardBorderClassName,
  categoryEmptyMessage,
  categoryLoadErrorMessage,
  categorySlug,
  heroImageAlt,
  isFirstOnPage = false,
  navKey,
  nextCategoryAriaLabel,
  nextProductsAriaLabel,
  prevCategoryAriaLabel,
  prevProductsAriaLabel,
  productIdPrefix,
  productLoadErrorMessage,
  productsLimit = 20,
  sectionClassName,
  serverPage,
  title,
}: CategoryShowcaseSectionProps) => {
  const categoryPageQuery = useCategoryPageQuery(categorySlug, productsLimit);
  const page = categoryPageQuery.data ?? serverPage;
  const hasServerPrices = !categoryPageQuery.data && !categoryPageQuery.isError;
  const productsCurrency = page?.products.currency;

  const category = page?.category;
  const heroBanner = page?.banners[0];
  const categories = page?.subcategories ?? [];
  const products: ProductCarouselItem[] = (page?.products.results ?? []).map((product) => ({
    id: `${productIdPrefix}-product-${product.id}`,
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
  }));

  const showCategoryLoader = (categoryPageQuery.isLoading || categoryPageQuery.isFetching) && !page;
  const heroSource = heroBanner ?? category;
  const heroImage = heroSource?.imageUrl ?? null;
  const categoryRoute = category?.id
    ? getCategoryProductsPath(category.id)
    : getCategoryProductsPathBySlug(categorySlug);
  const heroBannerRoute = heroBanner
    ? getBannerRedirectPath(heroBanner)
    : getCategoryPath(categorySlug);

  return (
    <section
      className={cn(
        'max-w-8xl mx-auto w-full rounded-xl px-2 py-4 shadow-md md:px-6 md:py-8 lg:px-6 lg:py-7',
        sectionClassName,
        hasServerPrices && 'server-prices'
      )}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-black md:text-2xl">{title}</h2>
        <PrefetchLink to={categoryRoute} className={buttonVariants({ variant: 'outline' })}>
          View all
          <ChevronRight size={16} />
        </PrefetchLink>
      </div>

      <div>
        <div className="mb-5 grid gap-3 md:grid-cols-[1.24fr_1fr] md:items-start lg:grid-cols-[1.2fr_2fr]">
          {!heroImage ? (
            <div className="aspect-[675/300] w-full min-w-0 animate-pulse self-start rounded-lg bg-slate-200" />
          ) : (
            <PrefetchLink
              to={heroBannerRoute}
              className="block aspect-[675/300] w-full min-w-0 self-start overflow-hidden rounded-lg border border-slate-300 bg-white shadow-sm"
            >
              <img
                sizes={isFirstOnPage ? '(min-width: 768px) 675px, 100vw' : 'auto, 675px'}
                srcSet={heroSource?.imageSrcSet ?? undefined}
                src={heroImage}
                alt={heroImageAlt}
                loading={isFirstOnPage ? 'eager' : 'lazy'}
                fetchPriority={isFirstOnPage ? 'high' : 'auto'}
                className="h-full w-full object-cover"
              />
            </PrefetchLink>
          )}
          {showCategoryLoader ? (
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={`${navKey}-category-skeleton-${index}`}
                  className="aspect-square animate-pulse rounded-lg bg-white/70"
                />
              ))}
            </div>
          ) : categoryPageQuery.isError && !page ? (
            <p className="flex items-center justify-center rounded-lg border border-rose-200 bg-rose-50 px-3 py-4 text-sm font-medium text-rose-700">
              {categoryLoadErrorMessage} {handleApiError(categoryPageQuery.error).message}
            </p>
          ) : categories.length === 0 ? (
            <p className="flex items-center justify-center rounded-lg border border-slate-200 bg-white px-3 py-4 text-sm font-medium text-slate-700">
              {categoryEmptyMessage}
            </p>
          ) : (
            <div className="relative w-full min-w-0 overflow-hidden">
              <Carousel
                className="[--gap:10px] [--slides:2] md:[--gap:12px] lg:[--slides:4]"
                prevLabel={prevCategoryAriaLabel}
                nextLabel={nextCategoryAriaLabel}
                arrowClassName="h-9 w-9 md:flex border-slate-300 bg-white text-blue-700 hover:bg-blue-700 hover:text-white disabled:hover:bg-white disabled:hover:text-blue-700"
              >
                {categories.map((item) => (
                  <CategoryCard
                    key={item.id}
                    category={item}
                    borderClassName={categoryCardBorderClassName}
                    backgroundClassName={categoryCardBackgroundClassName}
                  />
                ))}
              </Carousel>
            </div>
          )}
        </div>

        {categoryPageQuery.isError && !page ? (
          <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-4 text-center text-sm font-medium text-rose-700">
            {productLoadErrorMessage} {handleApiError(categoryPageQuery.error).message}
          </p>
        ) : (
          <ProductCarousel
            isLoading={showCategoryLoader}
            navKey={navKey}
            prevAriaLabel={prevProductsAriaLabel}
            nextAriaLabel={nextProductsAriaLabel}
            products={products}
          />
        )}
      </div>
    </section>
  );
};

export default CategoryShowcaseSection;

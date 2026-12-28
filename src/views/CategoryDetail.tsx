'use client';

import { Link } from 'react-router-dom';

import { ChevronLeft, ChevronRight, FileText, Grid2x2 } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import RichText from '@/components/RichText';
import ShopProductGrid from '@/components/shop/ShopProductGrid';
import { CATEGORY_PRODUCTS_LIMIT } from '@/components/shop/shop.constants';
import {
  getBannerRedirectPath,
  getCategoryPath,
  getCategoryProductsPath,
} from '@/helpers/catalog.helpers';
import { getApiErrorStatus, handleApiError } from '@/helpers/error.helpers';
import { useCategoryPageQuery } from '@/hooks/useCatalog.hooks';
import type {
  CatalogCategory,
  CatalogCategoryChild,
  CatalogCategoryPage,
  CategoryLink,
} from '@/types/catalog.types';

const productPlaceholderImage = '/assets/PrinterPointPlaceHolder.jpg';

const SubcategoryCarouselCard = ({
  category,
}: {
  category: CatalogCategoryChild | CatalogCategory;
}) => {
  const categoryImage = category.imageUrl ?? productPlaceholderImage;

  return (
    <Link to={getCategoryPath(category.slug)} className="block h-full">
      <article className="h-full rounded-xl border border-slate-200 bg-white p-2 shadow-sm">
        <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
          {category.imageUrl ? (
            <img
              sizes="auto, 240px"
              srcSet={category.imageSrcSet ?? undefined}
              src={categoryImage}
              alt={category.name}
              loading="lazy"
              className="aspect-square w-full bg-white object-contain"
            />
          ) : (
            <div className="flex aspect-square w-full items-center justify-center bg-slate-100 text-slate-400">
              <Grid2x2 size={22} />
            </div>
          )}
          <div className="absolute right-0 bottom-0 left-0 flex items-center justify-center gap-1 bg-gradient-to-r from-sky-500 to-emerald-500 px-2 py-1.5 text-xs font-semibold text-white">
            <FileText size={12} />
            {category.productCount}
          </div>
        </div>
        <div className="px-1 pt-1 pb-0.5 text-center">
          <h3 className="line-clamp-2 text-xs font-semibold text-[#2f343d] sm:text-sm">
            {category.name}
          </h3>
        </div>
      </article>
    </Link>
  );
};

interface CategoryDetailProps {
  slug?: string;
  /** Sent with the page. Shown until the browser has its own copy. */
  serverPage?: CatalogCategoryPage;
  /** The categories above it, top one first. */
  parents?: CategoryLink[];
}

const CategoryDetail = ({ slug, serverPage, parents = [] }: CategoryDetailProps) => {
  const categoryPageQuery = useCategoryPageQuery(slug, CATEGORY_PRODUCTS_LIMIT);
  const page = categoryPageQuery.data ?? serverPage;
  const hasServerPrices = !categoryPageQuery.data && !categoryPageQuery.isError;

  if (!slug) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          Invalid category link.
        </div>
      </section>
    );
  }

  if (categoryPageQuery.isLoading && !page) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="space-y-4">
          <div className="h-10 w-40 animate-pulse rounded-md bg-slate-200" />
          <div className="grid gap-4 rounded-2xl bg-slate-100 p-5 md:grid-cols-[1.3fr_0.9fr]">
            <div className="h-48 animate-pulse rounded-xl bg-white" />
            <div className="h-48 animate-pulse rounded-xl bg-white" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={`category-detail-skeleton-${index}`}
                className="h-[118px] animate-pulse rounded-[5px] bg-slate-100"
              />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={`category-product-skeleton-${index}`}
                className="h-[360px] animate-pulse rounded-md bg-slate-100"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (!page || getApiErrorStatus(categoryPageQuery.error) === 404) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          {handleApiError(categoryPageQuery.error).message ||
            'Unable to load this category right now.'}
        </div>
      </section>
    );
  }

  const { category, subcategories, banners, products } = page;
  const bannerPrevClass = 'category-detail-banner-nav-prev';
  const bannerNextClass = 'category-detail-banner-nav-next';
  const subcategoryPrevClass = 'category-detail-subcategory-nav-prev';
  const subcategoryNextClass = 'category-detail-subcategory-nav-next';

  return (
    <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
      <nav aria-label="breadcrumb" className="mb-4">
        <ol className="flex flex-wrap items-center gap-2 text-xs text-[#4e6382]">
          <li>
            <Link to="/" className="hover:text-[#1b4f89]">
              Home
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight size={14} />
          </li>
          <li>
            <Link to="/categories" className="hover:text-[#1b4f89]">
              Categories
            </Link>
          </li>
          {parents.map((parent) => (
            <li key={parent.id} className="contents">
              <span aria-hidden>
                <ChevronRight size={14} />
              </span>
              <Link to={getCategoryPath(parent.slug)} className="hover:text-[#1b4f89]">
                {parent.name}
              </Link>
            </li>
          ))}
          <li aria-hidden>
            <ChevronRight size={14} />
          </li>
          <li className="font-medium text-[#1b2f4b]">{category.name}</li>
        </ol>
      </nav>

      <section className="grid gap-4 overflow-hidden rounded-3xl bg-linear-to-br from-[#e6effa] via-white to-[#f4f7fb] p-5 shadow-sm md:grid-cols-[1.3fr_0.9fr] md:p-7">
        <div className="space-y-4">
          <span className="inline-flex rounded-full bg-[#dce8f7] px-3 py-1 text-xs font-semibold tracking-[0.08em] text-[#1d4f85] uppercase">
            Category
          </span>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#102a4a] md:text-4xl">
              {category.name}
            </h1>
            <div className="mt-3 max-w-2xl text-sm leading-7 text-[#526781] md:text-base">
              {category.description ? (
                <RichText html={category.description} />
              ) : (
                <p>Browse featured products and subcategories curated for this category.</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-sm">
              <p className="text-xs font-semibold tracking-[0.08em] text-[#72839a] uppercase">
                Total Products
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#102a4a]">{category.productCount}</p>
            </div>
            <div className="rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-sm">
              <p className="text-xs font-semibold tracking-[0.08em] text-[#72839a] uppercase">
                Subcategories
              </p>
              <p className="mt-1 text-2xl font-semibold text-[#102a4a]">{subcategories.length}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={getCategoryProductsPath(category.id)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#155da0] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104e89]"
            >
              Browse All Products
              <ChevronRight size={16} />
            </Link>
            <Link
              to="/categories"
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfd9e6] bg-white px-4 py-2.5 text-sm font-semibold text-[#1b4f89] transition hover:border-[#aebed3] hover:bg-[#f6f9fc]"
            >
              View All Categories
            </Link>
          </div>
        </div>

        <div className="rounded-3xl bg-white/90">
          {banners.length > 0 ? (
            <div className="relative w-full min-w-0 overflow-hidden rounded-[20px] [&_.swiper-button-disabled]:!pointer-events-auto [&_.swiper-button-disabled]:opacity-40 [&_.swiper-button-lock]:hidden">
              <Swiper
                modules={[A11y, Navigation]}
                watchOverflow
                navigation={{
                  prevEl: `.${bannerPrevClass}`,
                  nextEl: `.${bannerNextClass}`,
                }}
                slidesPerView={1}
                spaceBetween={0}
                className="w-full"
              >
                {banners.map((banner, index) => (
                  <SwiperSlide key={banner.id}>
                    <Link
                      to={getBannerRedirectPath(banner)}
                      className="block aspect-[675/300] overflow-hidden rounded-[20px] bg-white"
                    >
                      <img
                        sizes="auto, 675px"
                        srcSet={banner.imageSrcSet ?? undefined}
                        src={banner.imageUrl}
                        alt={`${category.name} banner ${index + 1}`}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </Link>
                  </SwiperSlide>
                ))}
              </Swiper>

              <button
                type="button"
                aria-label="Previous category banner"
                className={`${bannerPrevClass} absolute top-1/2 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white md:flex`}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next category banner"
                className={`${bannerNextClass} absolute top-1/2 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white md:flex`}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          ) : category.imageUrl ? (
            <div className="aspect-[675/300] overflow-hidden rounded-[20px] bg-white">
              <img
                sizes="auto, 675px"
                srcSet={category.imageSrcSet ?? undefined}
                src={category.imageUrl}
                alt={category.name}
                loading="lazy"
                className="h-full w-full object-cover"
              />
            </div>
          ) : (
            <div className="flex aspect-[675/300] items-center justify-center rounded-[20px] bg-[#edf2f8] px-6 text-center text-sm text-[#64758b]">
              Category artwork is not available for this section yet.
            </div>
          )}
        </div>
      </section>

      {subcategories.length > 0 ? (
        <section className="mt-6 rounded-2xl bg-[#eceef1] p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-xl font-semibold text-[#132d4f] md:text-2xl">Subcategories</h2>
          </div>
          <div className="relative w-full min-w-0 overflow-hidden [&_.swiper-button-disabled]:!pointer-events-auto [&_.swiper-button-disabled]:opacity-40 [&_.swiper-button-lock]:hidden">
            <Swiper
              modules={[A11y, Navigation]}
              watchOverflow
              navigation={{
                prevEl: `.${subcategoryPrevClass}`,
                nextEl: `.${subcategoryNextClass}`,
              }}
              slidesPerView={2}
              spaceBetween={10}
              breakpoints={{
                768: {
                  slidesPerView: 3,
                  spaceBetween: 12,
                },
                1024: {
                  slidesPerView: 4,
                  spaceBetween: 12,
                },
              }}
              className="w-full [--gap:10px] [--slides:2] md:[--gap:12px] md:[--slides:3] lg:[--slides:4]"
            >
              {subcategories.map((subcategory) => (
                <SwiperSlide key={subcategory.id} className="!h-auto">
                  <SubcategoryCarouselCard category={subcategory} />
                </SwiperSlide>
              ))}
            </Swiper>

            <button
              type="button"
              aria-label="Previous subcategory"
              className={`${subcategoryPrevClass} absolute top-1/2 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white md:flex`}
            >
              <ChevronLeft size={16} />
            </button>
            <button
              type="button"
              aria-label="Next subcategory"
              className={`${subcategoryNextClass} absolute top-1/2 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white md:flex`}
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </section>
      ) : null}

      <section className={`mt-6 ${hasServerPrices ? 'server-prices' : ''}`}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#132d4f] md:text-2xl">Latest Products</h2>
            <p className="mt-1 text-sm text-[#607389]">
              Showing {products.results.length} of {products.totalResults} product
              {products.totalResults === 1 ? '' : 's'} in this category.
            </p>
          </div>
          {products.totalResults > products.results.length ? (
            <Link
              to={getCategoryProductsPath(category.id)}
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfd9e6] bg-white px-4 py-2 text-sm font-semibold text-[#1b4f89] transition hover:border-[#aebed3] hover:bg-[#f6f9fc]"
            >
              View Full Catalog
              <ChevronRight size={16} />
            </Link>
          ) : null}
        </div>
        <ShopProductGrid
          currency={products.currency}
          isError={false}
          isLoading={false}
          products={products.results}
        />
      </section>
    </section>
  );
};

export default CategoryDetail;

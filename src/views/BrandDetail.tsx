'use client';

import { Link, useParams } from 'react-router-dom';

import { ChevronRight } from 'lucide-react';

import RichText from '@/components/RichText';
import ShopProductGrid from '@/components/shop/ShopProductGrid';
import { BRAND_PRODUCTS_LIMIT } from '@/components/shop/shop.constants';
import { findBrandByName, getBrandProductsPath } from '@/helpers/catalog.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { useBrandProductsQuery, useBrandsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogBrand, CatalogProductList } from '@/types/catalog.types';

interface BrandDetailProps {
  /** Both are sent with the page. Shown until the browser has its own copy. */
  serverBrand?: CatalogBrand;
  serverProducts?: CatalogProductList;
}

const BrandDetail = ({ serverBrand, serverProducts }: BrandDetailProps) => {
  const { slug } = useParams<{ slug: string }>();
  const brandsQuery = useBrandsQuery();
  const brandProductsQuery = useBrandProductsQuery(
    slug,
    {
      page: 1,
      limit: BRAND_PRODUCTS_LIMIT,
      sortBy: 'name:asc',
    },
    Boolean(slug)
  );

  const brands = brandsQuery.data?.results ?? [];
  const brand =
    brands.find((item) => item.slug === slug) ??
    (slug ? findBrandByName(brands, slug) : undefined) ??
    (brandsQuery.data ? undefined : serverBrand);
  const productList = brandProductsQuery.data ?? serverProducts;
  const hasServerPrices = !brandProductsQuery.data && !brandProductsQuery.isError;
  const isInvalidBrand =
    Boolean(slug) &&
    brandsQuery.isSuccess &&
    !brand &&
    !brandsQuery.isFetching &&
    !brandsQuery.isLoading;

  if (!slug) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          Invalid brand link.
        </div>
      </section>
    );
  }

  if (isInvalidBrand) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          We could not find that brand.
        </div>
      </section>
    );
  }

  if ((brandsQuery.isLoading && !brand) || (brandProductsQuery.isLoading && !productList)) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="space-y-4">
          <div className="h-10 w-40 animate-pulse rounded-md bg-slate-200" />
          <div className="grid gap-4 rounded-2xl bg-slate-100 p-5 md:grid-cols-[0.7fr_1.3fr]">
            <div className="h-44 animate-pulse rounded-2xl bg-white" />
            <div className="h-44 animate-pulse rounded-2xl bg-white" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div
                key={`brand-product-skeleton-${index}`}
                className="h-[360px] animate-pulse rounded-md bg-slate-100"
              />
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (brandProductsQuery.isError && !productList) {
    return (
      <section className="mx-auto w-full max-w-[1320px] px-3 py-4 md:px-4 md:py-5">
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-5 text-sm font-medium text-red-700">
          {handleApiError(brandProductsQuery.error).message ||
            'Unable to load this brand right now.'}
        </div>
      </section>
    );
  }

  const products = productList?.results ?? [];
  const totalProducts = productList?.totalResults ?? brand?.productCount ?? 0;
  const brandTitle = brand?.name ?? slug;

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
            <Link to="/brands" className="hover:text-[#1b4f89]">
              Brands
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight size={14} />
          </li>
          <li className="font-medium text-[#1b2f4b]">{brandTitle}</li>
        </ol>
      </nav>

      <section className="grid gap-4 overflow-hidden rounded-3xl bg-linear-to-br from-[#f1f5fa] via-white to-[#e8eef6] p-5 shadow-sm md:grid-cols-[0.7fr_1.3fr] md:p-7">
        <div className="flex min-h-[220px] items-center justify-center rounded-3xl border border-white/70 bg-white/90 p-6 shadow-sm">
          {brand?.imageUrl ? (
            <img
              sizes="auto, 480px"
              srcSet={brand.imageSrcSet ?? undefined}
              src={brand.imageUrl}
              alt={brandTitle}
              loading="lazy"
              className="max-h-[180px] w-full object-contain"
            />
          ) : (
            <div className="flex h-[180px] w-full items-center justify-center rounded-2xl bg-[#eef3f8] text-lg font-semibold tracking-[0.12em] text-[#6f8097] uppercase">
              {brandTitle.slice(0, 2)}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <span className="inline-flex rounded-full bg-[#dce8f7] px-3 py-1 text-xs font-semibold tracking-[0.08em] text-[#1d4f85] uppercase">
            Brand
          </span>
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-[#102a4a] md:text-4xl">
              {brandTitle}
            </h1>
            <div className="mt-3 max-w-2xl text-sm leading-7 text-[#526781] md:text-base">
              {brand?.description ? (
                <RichText html={brand.description} />
              ) : (
                <p>{`Explore products available from ${brandTitle}.`}</p>
              )}
            </div>
          </div>
          <div className="rounded-2xl border border-white/70 bg-white/85 px-4 py-3 shadow-sm">
            <p className="text-xs font-semibold tracking-[0.08em] text-[#72839a] uppercase">
              Available Products
            </p>
            <p className="mt-1 text-2xl font-semibold text-[#102a4a]">{totalProducts}</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to={getBrandProductsPath(brand?.slug ?? brandTitle)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#155da0] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#104e89]"
            >
              Browse All Products
              <ChevronRight size={16} />
            </Link>
            <Link
              to="/brands"
              className="inline-flex items-center gap-2 rounded-xl border border-[#cfd9e6] bg-white px-4 py-2.5 text-sm font-semibold text-[#1b4f89] transition hover:border-[#aebed3] hover:bg-[#f6f9fc]"
            >
              View All Brands
            </Link>
          </div>
        </div>
      </section>

      <section className={`mt-6 ${hasServerPrices ? 'server-prices' : ''}`}>
        <div className="mb-3">
          <h2 className="text-xl font-semibold text-[#132d4f] md:text-2xl">Products</h2>
          <p className="mt-1 text-sm text-[#607389]">
            Showing {products.length} of {totalProducts} product{totalProducts === 1 ? '' : 's'}.
          </p>
        </div>
        <ShopProductGrid
          currency={productList?.currency}
          isError={false}
          isLoading={false}
          products={products}
        />
      </section>
    </section>
  );
};

export default BrandDetail;

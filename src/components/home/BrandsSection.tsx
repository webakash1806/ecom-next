import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import PrefetchLink from '@/components/PrefetchLink';
import { getBrandLogoUrl } from '@/config/brandLogos';
import { getBrandProductsPath } from '@/helpers/catalog.helpers';
import { useBrandsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogBrand } from '@/types/catalog.types';

import './brands-section.css';

const BrandsSection = () => {
  const { data, isLoading, isFetching, isError } = useBrandsQuery();
  const brands = data?.results ?? [];
  const isBrandsLoading = isLoading || isFetching;

  const renderBrandCard = ({ name: brandName, imageUrl, imageSrcSet }: CatalogBrand) => {
    const logoUrl = imageUrl ?? getBrandLogoUrl(brandName);

    if (logoUrl) {
      return (
        <img
          sizes="auto, 200px"
          srcSet={imageSrcSet ?? undefined}
          src={logoUrl}
          alt={brandName}
          loading="lazy"
          className="object-contain"
        />
      );
    }

    return (
      <span className="line-clamp-2 px-2 text-center text-xs font-semibold text-slate-700">
        {brandName}
      </span>
    );
  };

  const showNoBrands = !isBrandsLoading && !isError && brands.length === 0;

  return (
    <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#eceef1] px-2 py-4 shadow-md md:px-6 md:py-7 lg:px-6 lg:py-6">
      <div className="w-full">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-3xl font-semibold tracking-tight text-black">Brands</h2>
          <PrefetchLink
            to="/brands"
            className="inline-flex items-center gap-2 rounded-lg bg-[#dce0f3] px-4 py-2 text-sm font-semibold text-[#135ca3] transition-colors hover:bg-[#cfd5ee]"
          >
            View All
            <ChevronRight size={16} />
          </PrefetchLink>
        </div>

        <div className="relative">
          <Swiper
            modules={[Navigation, A11y]}
            watchOverflow
            navigation={{
              prevEl: '.brands-nav-prev',
              nextEl: '.brands-nav-next',
              disabledClass: 'opacity-40 cursor-not-allowed !pointer-events-auto',
              lockClass: 'hidden',
            }}
            spaceBetween={4}
            slidesPerView={3}
            breakpoints={{
              420: { slidesPerView: 3.8, spaceBetween: 4 },
              640: { slidesPerView: 5.2, spaceBetween: 5 },
              768: { slidesPerView: 6.4, spaceBetween: 6 },
              1024: { slidesPerView: 8.8, spaceBetween: 10 },
              1280: { slidesPerView: 10, spaceBetween: 14 },
            }}
            className="brands-swiper"
          >
            {isBrandsLoading &&
              Array.from({ length: 10 }).map((_, index) => (
                <SwiperSlide key={`brand-skeleton-${index}`}>
                  <article className="flex aspect-square w-full animate-pulse items-center justify-center overflow-hidden rounded-[10px] border border-[#aeb0b5] bg-white">
                    <div className="h-8 w-16 rounded bg-slate-200" />
                  </article>
                </SwiperSlide>
              ))}

            {!isBrandsLoading &&
              brands.map((brand) => (
                <SwiperSlide key={brand.name}>
                  <PrefetchLink to={getBrandProductsPath(brand.name)}>
                    <article className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[10px] border border-[#aeb0b5] bg-white">
                      {renderBrandCard(brand)}
                    </article>
                  </PrefetchLink>
                </SwiperSlide>
              ))}
          </Swiper>

          <button
            type="button"
            aria-label="Previous brands"
            className="brands-nav-prev absolute top-1/2 left-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#c8d1e4] bg-white text-[#135ca3] shadow-sm transition hover:bg-[#135ca3] hover:text-white disabled:hover:bg-white disabled:hover:text-[#135ca3] md:flex"
          >
            <ChevronLeft size={18} strokeWidth={2.5} />
          </button>

          <button
            type="button"
            aria-label="Next brands"
            className="brands-nav-next absolute top-1/2 right-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-[#c8d1e4] bg-white text-[#135ca3] shadow-sm transition hover:bg-[#135ca3] hover:text-white disabled:hover:bg-white disabled:hover:text-[#135ca3] md:flex"
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
        </div>

        {isError && (
          <p className="mt-3 text-xs font-medium text-rose-600">
            Could not load brands right now. Please try again.
          </p>
        )}
        {showNoBrands && (
          <p className="mt-3 text-xs font-medium text-slate-600">
            No brands are available at the moment.
          </p>
        )}
      </div>
    </section>
  );
};

export default BrandsSection;

import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import PrefetchLink from '@/components/PrefetchLink';
import { getBannerRedirectPath } from '@/helpers/catalog.helpers';
import type { PublicBanner } from '@/types/banner.types';

interface CategoryBannerStripProps {
  banners?: PublicBanner[];
  isLoading?: boolean;
}

const CategoryBannerStrip = ({ banners = [], isLoading = false }: CategoryBannerStripProps) => {
  const resolvedBanners = banners.map((banner, index) => ({
    id: `category-banner-${banner.id}`,
    imageUrl: banner.imageUrl,
    imageSrcSet: banner.imageSrcSet,
    to: getBannerRedirectPath(banner),
    alt: `Category banner ${index + 1}`,
  }));

  if (isLoading || resolvedBanners.length === 0) {
    return (
      <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#eceef1] p-2 shadow-md sm:p-3 lg:p-2">
        <div className="grid auto-rows-[0px] grid-cols-1 grid-rows-1 gap-3 overflow-hidden min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`category-banner-skeleton-${index}`}
              className="aspect-[675/300] animate-pulse rounded-lg bg-slate-200"
            />
          ))}
        </div>
      </section>
    );
  }

  const prevClass = 'category-banner-nav-prev';
  const nextClass = 'category-banner-nav-next';

  return (
    <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#eceef1] p-2 shadow-md sm:p-3 lg:p-2">
      <div className="relative w-full min-w-0 overflow-hidden [&_.swiper-button-disabled]:!pointer-events-auto [&_.swiper-button-disabled]:cursor-not-allowed [&_.swiper-button-disabled]:opacity-40 [&_.swiper-button-lock]:hidden">
        <Swiper
          modules={[A11y, Navigation]}
          watchOverflow
          navigation={{
            prevEl: `.${prevClass}`,
            nextEl: `.${nextClass}`,
          }}
          slidesPerView={1}
          spaceBetween={10}
          breakpoints={{
            480: {
              slidesPerView: 2,
              spaceBetween: 10,
            },
            768: {
              slidesPerView: 3,
              spaceBetween: 12,
            },
            1024: {
              slidesPerView: 4,
              spaceBetween: 12,
            },
            1280: {
              slidesPerView: 5,
              spaceBetween: 10,
            },
          }}
          className="w-full"
        >
          {resolvedBanners.map((banner) => (
            <SwiperSlide key={banner.id} className="!h-auto">
              <PrefetchLink to={banner.to} className="block">
                <article className="aspect-[675/300] overflow-hidden rounded-lg border border-slate-200 bg-white">
                  <img
                    sizes="auto, 480px"
                    srcSet={banner.imageSrcSet ?? undefined}
                    src={banner.imageUrl}
                    alt={banner.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                </article>
              </PrefetchLink>
            </SwiperSlide>
          ))}
        </Swiper>

        <button
          type="button"
          aria-label="Previous category banners"
          className={`${prevClass} absolute top-1/2 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-blue-700 md:flex`}
        >
          <ChevronLeft size={16} />
        </button>
        <button
          type="button"
          aria-label="Next category banners"
          className={`${nextClass} absolute top-1/2 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-blue-700 md:flex`}
        >
          <ChevronRight size={16} />
        </button>
      </div>
    </section>
  );
};

export default CategoryBannerStrip;

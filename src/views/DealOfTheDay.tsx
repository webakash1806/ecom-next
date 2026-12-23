'use client';

import React from 'react';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import HomeLayout from '@/Layout/HomeLayout';
import { useActiveDealsQuery } from '@/hooks/useDealOfTheDay.hooks';

const DEAL_IMAGE_ASPECT_CLASS = 'aspect-[1545/2000]';

const DealOfTheDay: React.FC = () => {
  const { data, isLoading, isFetching, isError } = useActiveDealsQuery();
  const deals = [...(data?.results ?? [])].sort((left, right) => left.sortOrder - right.sortOrder);
  const isDealsLoading = isLoading || isFetching;
  const prevClass = 'deal-of-the-day-page-nav-prev';
  const nextClass = 'deal-of-the-day-page-nav-next';

  return (
    <HomeLayout>
      <section className="py-6 md:py-8">
        <div className="mx-auto w-full max-w-7xl px-3 sm:px-4">
          <h1 className="py-3 text-center text-2xl font-semibold text-slate-900 capitalize md:py-4">
            Deal of the day
          </h1>

          {isDealsLoading ? (
            <div className="relative w-full min-w-0 overflow-hidden">
              <Swiper
                modules={[A11y]}
                watchOverflow
                slidesPerView={1}
                spaceBetween={12}
                breakpoints={{
                  640: {
                    slidesPerView: 2,
                    spaceBetween: 12,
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
                    spaceBetween: 12,
                  },
                }}
                className="w-full"
              >
                {Array.from({ length: 8 }).map((_, index) => (
                  <SwiperSlide key={`deal-skeleton-${index}`} className="!h-auto">
                    <div
                      className={`${DEAL_IMAGE_ASPECT_CLASS} animate-pulse rounded-lg bg-slate-200`}
                    />
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          ) : null}

          {!isDealsLoading && isError ? (
            <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-8 text-center text-sm text-red-700">
              Unable to load deal of the day images right now.
            </div>
          ) : null}

          {!isDealsLoading && !isError && deals.length === 0 ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">
              No active deals are available right now.
            </div>
          ) : null}

          {!isDealsLoading && !isError && deals.length > 0 ? (
            <div className="relative w-full min-w-0 overflow-hidden [&_.swiper-button-disabled]:!pointer-events-auto [&_.swiper-button-disabled]:opacity-40 [&_.swiper-button-lock]:hidden">
              <Swiper
                modules={[A11y, Navigation]}
                watchOverflow
                navigation={{
                  prevEl: `.${prevClass}`,
                  nextEl: `.${nextClass}`,
                }}
                slidesPerView={1}
                spaceBetween={12}
                breakpoints={{
                  640: {
                    slidesPerView: 2,
                    spaceBetween: 12,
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
                    spaceBetween: 12,
                  },
                }}
                className="w-full"
              >
                {deals.map((deal, index) => (
                  <SwiperSlide key={deal.id} className="!h-auto">
                    <article
                      className={`${DEAL_IMAGE_ASPECT_CLASS} overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm`}
                    >
                      <img
                        sizes="auto, 480px"
                        srcSet={deal.imageSrcSet ?? undefined}
                        src={deal.imageUrl}
                        alt={`Deal of the day ${index + 1}`}
                        className="h-full w-full rounded-lg object-cover"
                        loading="lazy"
                      />
                    </article>
                  </SwiperSlide>
                ))}
              </Swiper>

              <button
                type="button"
                aria-label="Previous deals"
                className={`${prevClass} absolute top-1/2 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-sm transition hover:bg-slate-900 hover:text-white md:flex`}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next deals"
                className={`${nextClass} absolute top-1/2 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-900 shadow-sm transition hover:bg-slate-900 hover:text-white md:flex`}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          ) : null}
        </div>
      </section>
    </HomeLayout>
  );
};

export default DealOfTheDay;

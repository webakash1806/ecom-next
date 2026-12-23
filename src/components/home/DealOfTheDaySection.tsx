import { ChevronLeft, ChevronRight } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import { useActiveDealsQuery } from '@/hooks/useDealOfTheDay.hooks';

const DEAL_IMAGE_ASPECT_CLASS = 'aspect-[1545/2000]';

const DealOfTheDaySection = () => {
  const dealsQuery = useActiveDealsQuery();
  const deals = [...(dealsQuery.data?.results ?? [])].sort(
    (left, right) => left.sortOrder - right.sortOrder
  );
  const prevClass = 'deal-of-the-day-nav-prev';
  const nextClass = 'deal-of-the-day-nav-next';

  return (
    <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#ECEEF1] px-2 py-4 shadow-md md:px-6 md:py-8 lg:px-6 lg:py-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight text-black md:text-2xl">
          DEAL OF THE DAY
        </h2>
      </div>

      {(dealsQuery.isLoading || dealsQuery.isFetching) && !dealsQuery.data ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`deal-of-the-day-skeleton-${index}`}
              className={`${DEAL_IMAGE_ASPECT_CLASS} animate-pulse rounded-lg bg-white/10`}
            />
          ))}
        </div>
      ) : dealsQuery.isError ? (
        <p className="rounded-lg border border-rose-300/30 bg-rose-500/10 px-4 py-6 text-center text-sm font-medium text-rose-100">
          Unable to load deal of the day right now.
        </p>
      ) : deals.length === 0 ? (
        <p className="rounded-lg border border-white/15 bg-white/5 px-4 py-6 text-center text-sm font-medium text-slate-200">
          No active deal of the day is available right now.
        </p>
      ) : (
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
                  className={`${DEAL_IMAGE_ASPECT_CLASS} overflow-hidden rounded-lg border border-white/10 bg-black/30 shadow-sm`}
                >
                  <img
                    sizes="auto, 480px"
                    srcSet={deal.imageSrcSet ?? undefined}
                    src={deal.imageUrl}
                    alt={`Deal of the day ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </article>
              </SwiperSlide>
            ))}
          </Swiper>

          <button
            type="button"
            aria-label="Previous deals"
            className={`${prevClass} absolute top-1/2 left-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white text-slate-900 shadow-sm transition hover:bg-slate-900 hover:text-white disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-slate-900 md:flex`}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            aria-label="Next deals"
            className={`${nextClass} absolute top-1/2 right-2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/20 bg-white text-slate-900 shadow-sm transition hover:bg-slate-900 hover:text-white disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:text-slate-900 md:flex`}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </section>
  );
};

export default DealOfTheDaySection;

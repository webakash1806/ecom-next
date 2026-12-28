'use client';

import React from 'react';

import HomeLayout from '@/Layout/HomeLayout';
import Carousel from '@/components/Carousel';
import { useActiveDealsQuery } from '@/hooks/useDealOfTheDay.hooks';

const DEAL_IMAGE_ASPECT_CLASS = 'aspect-[1545/2000]';

const DealOfTheDay: React.FC = () => {
  const { data, isLoading, isFetching, isError } = useActiveDealsQuery();
  const deals = [...(data?.results ?? [])].sort((left, right) => left.sortOrder - right.sortOrder);
  const isDealsLoading = isLoading || isFetching;

  return (
    <HomeLayout>
      <section className="py-6 md:py-8">
        <div className="mx-auto w-full max-w-7xl px-3 sm:px-4">
          <h1 className="py-3 text-center text-2xl font-semibold text-slate-900 capitalize md:py-4">
            Deal of the day
          </h1>

          {isDealsLoading ? (
            <div className="relative w-full min-w-0 overflow-hidden">
              <Carousel
                className="[--gap:12px] [--slides:1] sm:[--slides:2] md:[--slides:3] lg:[--slides:4] xl:[--slides:5]"
                prevLabel="Previous deals"
                nextLabel="Next deals"
                arrowClassName=""
              >
                {Array.from({ length: 8 }).map((_, index) => (
                  <div
                    key={`deal-skeleton-${index}`}
                    className={`${DEAL_IMAGE_ASPECT_CLASS} animate-pulse rounded-lg bg-slate-200`}
                  />
                ))}
              </Carousel>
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
            <div className="relative w-full min-w-0 overflow-hidden">
              <Carousel
                className="[--gap:12px] [--slides:1] sm:[--slides:2] md:[--slides:3] lg:[--slides:4] xl:[--slides:5]"
                prevLabel="Previous deals"
                nextLabel="Next deals"
                arrowClassName="h-9 w-9 border-slate-200 md:flex bg-white text-slate-900 hover:bg-slate-900 hover:text-white disabled:hover:bg-white disabled:hover:text-slate-900"
              >
                {deals.map((deal, index) => (
                  <article
                    key={deal.id}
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
                ))}
              </Carousel>
            </div>
          ) : null}
        </div>
      </section>
    </HomeLayout>
  );
};

export default DealOfTheDay;

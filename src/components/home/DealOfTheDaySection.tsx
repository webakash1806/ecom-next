
import Carousel from '@/components/Carousel';
import { handleApiError } from '@/helpers/error.helpers';
import { useActiveDealsQuery } from '@/hooks/useDealOfTheDay.hooks';

const DEAL_IMAGE_ASPECT_CLASS = 'aspect-[1545/2000]';

const DealOfTheDaySection = () => {
  const dealsQuery = useActiveDealsQuery();
  const deals = [...(dealsQuery.data?.results ?? [])].sort(
    (left, right) => left.sortOrder - right.sortOrder
  );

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
          We couldn't load the deals. {handleApiError(dealsQuery.error).message}
        </p>
      ) : deals.length === 0 ? (
        <p className="rounded-lg border border-white/15 bg-white/5 px-4 py-6 text-center text-sm font-medium text-slate-200">
          No active deal of the day is available right now.
        </p>
      ) : (
        <div className="relative w-full min-w-0 overflow-hidden">
          <Carousel
            className="[--gap:10px] [--slides:1] sm:[--gap:12px] sm:[--slides:2] md:[--slides:3] lg:[--slides:4] xl:[--slides:5]"
            prevLabel="Previous deals"
            nextLabel="Next deals"
            arrowClassName="h-9 w-9 border-white/20 md:flex bg-white text-slate-900 hover:bg-slate-900 hover:text-white disabled:hover:bg-white disabled:hover:text-slate-900"
          >
            {deals.map((deal, index) => (
              <article
                key={deal.id}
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
            ))}
          </Carousel>
        </div>
      )}
    </section>
  );
};

export default DealOfTheDaySection;

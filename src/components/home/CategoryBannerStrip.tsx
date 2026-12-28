import Carousel from '@/components/Carousel';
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
        <div className="grid auto-rows-[0px] grid-cols-1 grid-rows-1 gap-x-3 overflow-hidden min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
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

  return (
    <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#eceef1] p-2 shadow-md sm:p-3 lg:p-2">
      <div className="relative w-full min-w-0 overflow-hidden">
        <Carousel
          className="[--gap:10px] [--slides:1] min-[480px]:[--slides:2] md:[--gap:12px] md:[--slides:3] lg:[--slides:4] xl:[--gap:10px] xl:[--slides:5]"
          prevLabel="Previous category banners"
          nextLabel="Next category banners"
          arrowClassName="h-9 w-9 md:flex border-slate-300 bg-white text-blue-700 hover:bg-blue-700 hover:text-white disabled:hover:bg-white disabled:hover:text-blue-700"
        >
          {resolvedBanners.map((banner) => (
            <PrefetchLink key={banner.id} to={banner.to} className="block">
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
          ))}
        </Carousel>
      </div>
    </section>
  );
};

export default CategoryBannerStrip;

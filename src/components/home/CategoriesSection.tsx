import { useState } from 'react';

import { ChevronLeft, ChevronRight, Grid2x2 } from 'lucide-react';
import 'swiper/css';
import 'swiper/css/navigation';
import { A11y, Navigation } from 'swiper/modules';
import { Swiper, SwiperSlide } from 'swiper/react';

import PrefetchLink from '@/components/PrefetchLink';
import { SHOP_PATH, getCategoryProductsPath } from '@/helpers/catalog.helpers';
import { type CatalogCategoryNode, useCategoriesTreeQuery } from '@/hooks/useCatalog.hooks';

type CategoryCardProps = {
  category: CatalogCategoryNode;
};

const CategoryCard = ({ category }: CategoryCardProps) => {
  const [hasImageError, setHasImageError] = useState(false);
  const showImage = Boolean(category.imageUrl && !hasImageError);

  return (
    <PrefetchLink to={getCategoryProductsPath(category.id)} className="block h-full w-full">
      <article className="flex h-full w-full flex-col gap-1 rounded-lg border border-slate-400 bg-white p-1 transition-transform hover:-translate-y-0.5">
        <div className="aspect-square w-full overflow-hidden rounded-md bg-slate-100">
          {showImage ? (
            <img
              sizes="auto, 200px"
              srcSet={category.imageSrcSet ?? undefined}
              src={category.imageUrl as string}
              alt={category.name}
              loading="lazy"
              onError={() => setHasImageError(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-slate-400">
              <Grid2x2 size={22} />
            </div>
          )}
        </div>
        <h3 className="line-clamp-1 text-center text-[11px] leading-4 font-semibold text-slate-900">
          {category.name}
        </h3>
      </article>
    </PrefetchLink>
  );
};

const CategoriesSection = () => {
  const { data, isLoading, isFetching, isError } = useCategoriesTreeQuery();
  const tree = data?.results ?? [];
  const categories = tree.reduce<CatalogCategoryNode[]>((acc, node) => {
    acc.push(node);
    if (node.children?.length > 0) {
      acc.push(...node.children);
    }
    return acc;
  }, []);
  const isCategoriesLoading = (isLoading || isFetching) && categories.length === 0;

  return (
    <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#ECEEF1] px-2 py-4 shadow-md md:px-6 md:py-7 lg:px-6 lg:py-6">
      <div className="w-full">
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900">Categories</h2>
          <PrefetchLink
            to={SHOP_PATH}
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-100 px-4 py-2 text-sm font-semibold text-blue-700 transition-colors hover:bg-indigo-200"
          >
            View All
            <ChevronRight size={16} />
          </PrefetchLink>
        </div>

        <div className="relative">
          {isCategoriesLoading ? (
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 md:grid-cols-7 lg:grid-cols-10">
              {Array.from({ length: 10 }).map((_, index) => (
                <div
                  key={`category-skeleton-${index}`}
                  className="aspect-square animate-pulse rounded-md bg-white/30"
                />
              ))}
            </div>
          ) : isError ? (
            <p className="rounded-md bg-white/90 px-3 py-4 text-center text-sm font-medium text-rose-600">
              Unable to load categories right now.
            </p>
          ) : categories.length === 0 ? (
            <p className="rounded-md bg-white/90 px-3 py-4 text-center text-sm font-medium text-slate-700">
              No categories available.
            </p>
          ) : (
            <>
              <Swiper
                modules={[Navigation, A11y]}
                watchOverflow
                navigation={{
                  prevEl: '.categories-nav-prev',
                  nextEl: '.categories-nav-next',
                  disabledClass: 'opacity-40 cursor-not-allowed !pointer-events-auto',
                  lockClass: 'hidden',
                }}
                spaceBetween={4}
                slidesPerView={2.8}
                breakpoints={{
                  320: { slidesPerView: 3.4, spaceBetween: 3 },
                  420: { slidesPerView: 3.7, spaceBetween: 3 },
                  640: { slidesPerView: 5.4, spaceBetween: 5 },
                  768: { slidesPerView: 6.4, spaceBetween: 7 },
                  1024: { slidesPerView: 9.6, spaceBetween: 8 },
                  1280: { slidesPerView: 13, spaceBetween: 9 },
                }}
                className="w-full"
              >
                {categories.map((category) => (
                  <SwiperSlide key={category.id} className="h-auto">
                    <CategoryCard category={category} />
                  </SwiperSlide>
                ))}
              </Swiper>

              <button
                type="button"
                aria-label="Previous categories"
                className="categories-nav-prev absolute top-1/2 left-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white disabled:hover:bg-white disabled:hover:text-blue-700 md:flex"
              >
                <ChevronLeft size={18} strokeWidth={2.5} />
              </button>

              <button
                type="button"
                aria-label="Next categories"
                className="categories-nav-next absolute top-1/2 right-2 z-10 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-slate-300 bg-white text-blue-700 shadow-sm transition hover:bg-blue-700 hover:text-white disabled:hover:bg-white disabled:hover:text-blue-700 md:flex"
              >
                <ChevronRight size={18} strokeWidth={2.5} />
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default CategoriesSection;

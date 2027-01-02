import { useState } from 'react';

import { ChevronRight, Grid2x2 } from 'lucide-react';

import Carousel from '@/components/Carousel';
import PrefetchLink from '@/components/PrefetchLink';
import { buttonVariants } from '@/components/ui/button';
import { SHOP_PATH, getCategoryPath } from '@/helpers/catalog.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { type CatalogCategoryNode, useCategoriesTreeQuery } from '@/hooks/useCatalog.hooks';

type CategoryCardProps = {
  category: CatalogCategoryNode;
};

const CategoryCard = ({ category }: CategoryCardProps) => {
  const [hasImageError, setHasImageError] = useState(false);
  const showImage = Boolean(category.imageUrl && !hasImageError);

  return (
    <PrefetchLink to={getCategoryPath(category.slug)} className="block h-full w-full">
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
  const { data, isLoading, isFetching, isError, error } = useCategoriesTreeQuery();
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
          <PrefetchLink to={SHOP_PATH} className={buttonVariants({ variant: 'outline' })}>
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
              We couldn't load the categories. {handleApiError(error).message}
            </p>
          ) : categories.length === 0 ? (
            <p className="rounded-md bg-white/90 px-3 py-4 text-center text-sm font-medium text-slate-700">
              No categories available.
            </p>
          ) : (
            <>
              <Carousel
                className="[--gap:4px] [--slides:2.8] min-[320px]:[--gap:3px] min-[320px]:[--slides:3.4] min-[420px]:[--slides:3.7] sm:[--gap:5px] sm:[--slides:5.4] md:[--gap:7px] md:[--slides:6.4] lg:[--gap:8px] lg:[--slides:9.6] xl:[--gap:9px] xl:[--slides:13]"
                prevLabel="Previous categories"
                nextLabel="Next categories"
                arrowClassName="flex h-10 w-10 border-slate-300 bg-white text-blue-700 hover:bg-blue-700 hover:text-white disabled:hover:bg-white disabled:hover:text-blue-700"
                arrowSize={18}
                arrowStrokeWidth={2.5}
              >
                {categories.map((category) => (
                  <CategoryCard key={category.id} category={category} />
                ))}
              </Carousel>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default CategoriesSection;

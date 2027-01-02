import { ChevronRight } from 'lucide-react';

import Carousel from '@/components/Carousel';
import PrefetchLink from '@/components/PrefetchLink';
import { buttonVariants } from '@/components/ui/button';
import { getBrandPath } from '@/helpers/catalog.helpers';
import { handleApiError } from '@/helpers/error.helpers';
import { useBrandsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogBrand } from '@/types/catalog.types';

const BrandsSection = () => {
  const { data, isLoading, isFetching, isError, error } = useBrandsQuery();
  const brands = data?.results ?? [];
  const isBrandsLoading = isLoading || isFetching;

  const renderBrandCard = ({ name: brandName, imageUrl, imageSrcSet }: CatalogBrand) => {
    if (imageUrl) {
      return (
        <img
          sizes="auto, 200px"
          srcSet={imageSrcSet ?? undefined}
          src={imageUrl}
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
          <PrefetchLink to="/brands" className={buttonVariants({ variant: 'outline' })}>
            View All
            <ChevronRight size={16} />
          </PrefetchLink>
        </div>

        <div className="relative">
          <Carousel
            className="[--gap:4px] [--slides:3] min-[420px]:[--slides:3.8] sm:[--gap:5px] sm:[--slides:5.2] md:[--gap:6px] md:[--slides:6.4] lg:[--gap:10px] lg:[--slides:8.8] xl:[--gap:14px] xl:[--slides:10]"
            prevLabel="Previous brands"
            nextLabel="Next brands"
            arrowClassName="flex h-10 w-10 border-[#c8d1e4] bg-white text-[#135ca3] hover:bg-[#135ca3] hover:text-white disabled:hover:bg-white disabled:hover:text-[#135ca3]"
            arrowSize={18}
            arrowStrokeWidth={2.5}
          >
            {isBrandsLoading &&
              Array.from({ length: 10 }).map((_, index) => (
                <article
                  key={`brand-skeleton-${index}`}
                  className="flex aspect-square w-full animate-pulse items-center justify-center overflow-hidden rounded-[10px] border border-[#aeb0b5] bg-white"
                >
                  <div className="h-8 w-16 rounded bg-slate-200" />
                </article>
              ))}

            {!isBrandsLoading &&
              brands.map((brand) => (
                <PrefetchLink key={brand.name} to={getBrandPath(brand.slug)}>
                  <article className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-[10px] border border-[#aeb0b5] bg-white">
                    {renderBrandCard(brand)}
                  </article>
                </PrefetchLink>
              ))}
          </Carousel>
        </div>

        {isError && (
          <p className="mt-3 text-xs font-medium text-rose-600">
            We couldn't load the brands. {handleApiError(error).message}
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

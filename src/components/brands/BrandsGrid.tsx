import type { CatalogBrand } from '@/types/catalog.types';

import BrandCard from './BrandCard';

const SKELETON_CARD_COUNT = 12;

type BrandsGridProps = {
  brands: CatalogBrand[];
  isLoading: boolean;
  isError: boolean;
  activeSearchTerm: string;
};

const BrandsGrid = ({ brands, isLoading, isError, activeSearchTerm }: BrandsGridProps) => {
  if (isError) {
    return (
      <p className="mb-4 rounded-[5px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
        Could not load brands right now. Please try again.
      </p>
    );
  }

  if (!isLoading && brands.length === 0) {
    return (
      <p className="mb-4 rounded-[5px] border border-[#e5e5e5] bg-white px-4 py-3 text-sm text-[#3c3c3c]">
        {activeSearchTerm
          ? `No brands found for "${activeSearchTerm}".`
          : 'No brands are available at the moment.'}
      </p>
    );
  }

  return (
    <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[15px]">
      {isLoading
        ? Array.from({ length: SKELETON_CARD_COUNT }).map((_, index) => (
            <div
              key={`brand-skeleton-${index}`}
              className="h-[118px] animate-pulse rounded-[5px] border border-[#e5e5e5] bg-white p-2.5"
            >
              <div className="mx-auto mt-1 h-20 w-[70px] rounded-sm bg-slate-200" />
              <div className="mt-2 h-3 rounded-sm bg-slate-200" />
            </div>
          ))
        : brands.map((brand) => <BrandCard key={brand.id} brand={brand} />)}
    </div>
  );
};

export default BrandsGrid;

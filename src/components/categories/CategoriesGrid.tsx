import ErrorView from '@/components/ErrorView';
import type { CatalogCategory } from '@/types/catalog.types';

import CategoryCard from './CategoryCard';

const SKELETON_CARD_COUNT = 12;

type CategoriesGridProps = {
  categories: CatalogCategory[];
  isLoading: boolean;
  /** Set when the list could not be loaded. */
  error?: unknown;
  onRetry: () => void;
  activeSearchTerm: string;
};

const CategoriesGrid = ({
  categories,
  isLoading,
  error,
  onRetry,
  activeSearchTerm,
}: CategoriesGridProps) => {
  if (error) {
    return <ErrorView error={error} title="We couldn't load the categories" onRetry={onRetry} />;
  }

  if (!isLoading && categories.length === 0) {
    return (
      <p className="mb-4 rounded-[5px] border border-[#e5e5e5] bg-white px-4 py-3 text-sm text-[#3c3c3c]">
        {activeSearchTerm
          ? `No categories found for "${activeSearchTerm}".`
          : 'No categories are available at the moment.'}
      </p>
    );
  }

  return (
    <div className="mb-4 grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-[15px]">
      {isLoading
        ? Array.from({ length: SKELETON_CARD_COUNT }).map((_, index) => (
            <div
              key={`category-skeleton-${index}`}
              className="h-[118px] animate-pulse rounded-[5px] border border-[#e5e5e5] bg-white p-2.5"
            >
              <div className="mx-auto mt-1 h-20 w-[70px] rounded-sm bg-slate-200" />
              <div className="mt-2 h-3 rounded-sm bg-slate-200" />
            </div>
          ))
        : categories.map((category) => <CategoryCard key={category.id} category={category} />)}
    </div>
  );
};

export default CategoriesGrid;

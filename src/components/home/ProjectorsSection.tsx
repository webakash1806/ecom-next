import { useCategoryByIdQuery } from '@/hooks/useCatalog.hooks';

import CategoryShowcaseSection from './CategoryShowcaseSection';

const PROJECTOR_CATEGORY_ID = 213;

const ProjectorsSection = () => {
  const projectorCategoryQuery = useCategoryByIdQuery(PROJECTOR_CATEGORY_ID);
  const projectorSlug = projectorCategoryQuery.data?.slug;

  if (
    (projectorCategoryQuery.isLoading || projectorCategoryQuery.isFetching) &&
    !projectorCategoryQuery.data
  ) {
    return (
      <section className="max-w-8xl mx-auto w-full rounded-xl bg-[#eceef1] px-2 py-4 shadow-md md:px-6 md:py-8 lg:px-6 lg:py-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <div className="h-7 w-36 animate-pulse rounded bg-slate-200" />
          <div className="h-10 w-24 animate-pulse rounded-lg bg-slate-200" />
        </div>
        <div className="mb-5 grid gap-3 md:grid-cols-[1.2fr_2fr]">
          <div className="aspect-[675/300] animate-pulse rounded-lg bg-slate-200" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={`projectors-category-skeleton-${index}`}
                className="aspect-square animate-pulse rounded-lg bg-slate-200"
              />
            ))}
          </div>
        </div>
        <div className="h-52 animate-pulse rounded-lg bg-slate-200" />
      </section>
    );
  }

  return (
    <CategoryShowcaseSection
      title="PROJECTORS"
      categorySlug={projectorSlug ?? 'projectors'}
      heroImageAlt="Projectors"
      navKey="projectors"
      productIdPrefix="projector"
      sectionClassName="bg-[#eceef1]"
      categoryCardBorderClassName="border-[#c7d7f2]"
      categoryCardBackgroundClassName="bg-[#dce8ff]"
      categoryLoadErrorMessage="Unable to load projector subcategories."
      categoryEmptyMessage="No projector subcategories available."
      productLoadErrorMessage="Unable to load projector products."
      prevCategoryAriaLabel="Previous projector categories"
      nextCategoryAriaLabel="Next projector categories"
      prevProductsAriaLabel="Previous projectors"
      nextProductsAriaLabel="Next projectors"
    />
  );
};

export default ProjectorsSection;

import { PRINTER_CATEGORY_SLUG, type PublicBanner } from '@/types/banner.types';

import CategoryShowcaseSection from './CategoryShowcaseSection';

const PrintersSection = ({ banner }: { banner?: PublicBanner | null }) => (
  <CategoryShowcaseSection
    title="PRINTERS"
    categorySlug={PRINTER_CATEGORY_SLUG}
    heroImageAlt="Printers"
    firstBanner={banner}
    isFirstOnPage
    navKey="printers"
    productIdPrefix="printer"
    sectionClassName="bg-[#eceef1]"
    categoryCardBorderClassName="border-[#d9c7a3]"
    categoryCardBackgroundClassName="bg-[#e8d7b8]"
    categoryLoadErrorMessage="Unable to load printer subcategories."
    categoryEmptyMessage="No printer subcategories available."
    productLoadErrorMessage="Unable to load printer products."
    prevCategoryAriaLabel="Previous printer categories"
    nextCategoryAriaLabel="Next printer categories"
    prevProductsAriaLabel="Previous products"
    nextProductsAriaLabel="Next products"
  />
);

export default PrintersSection;

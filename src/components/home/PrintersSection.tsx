import { PRINTER_CATEGORY_SLUG } from '@/types/banner.types';
import type { CatalogCategoryPage } from '@/types/catalog.types';

import CategoryShowcaseSection from './CategoryShowcaseSection';

const PrintersSection = ({ serverPage }: { serverPage?: CatalogCategoryPage | null }) => (
  <CategoryShowcaseSection
    title="PRINTERS"
    categorySlug={PRINTER_CATEGORY_SLUG}
    heroImageAlt="Printers"
    serverPage={serverPage}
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

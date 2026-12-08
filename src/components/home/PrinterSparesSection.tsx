import CategoryShowcaseSection from './CategoryShowcaseSection';

const SPARE_PARTS_CATEGORY_SLUG = 'spare-parts';

const PrinterSparesSection = () => (
  <CategoryShowcaseSection
    title="PRINTER SPARES"
    categorySlug={SPARE_PARTS_CATEGORY_SLUG}
    heroImageAlt="Printer Spares"
    navKey="spares"
    productIdPrefix="spare"
    sectionClassName="bg-[#eceef1]"
    categoryCardBorderClassName="border-[#c8c5d9]"
    categoryCardBackgroundClassName="bg-[#DEDCF0]"
    categoryLoadErrorMessage="Unable to load spare part subcategories."
    categoryEmptyMessage="No spare part subcategories available."
    productLoadErrorMessage="Unable to load spare part products."
    prevCategoryAriaLabel="Previous spare part categories"
    nextCategoryAriaLabel="Next spare part categories"
    prevProductsAriaLabel="Previous spares"
    nextProductsAriaLabel="Next spares"
  />
);

export default PrinterSparesSection;

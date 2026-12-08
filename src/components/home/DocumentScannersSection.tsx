import CategoryShowcaseSection from './CategoryShowcaseSection';

const SCANNER_CATEGORY_SLUG = 'document-scanner';
const DocumentScannersSection = () => (
  <CategoryShowcaseSection
    title="DOCUMENT SCANNER"
    categorySlug={SCANNER_CATEGORY_SLUG}
    heroImageAlt="Document Scanner"
    navKey="document-scanner"
    productIdPrefix="scanner"
    sectionClassName="bg-[#eceef1]"
    categoryCardBorderClassName="border-[#d9c7a3]"
    categoryCardBackgroundClassName="bg-[#e8d7b8]"
    categoryLoadErrorMessage="Unable to load scanner subcategories."
    categoryEmptyMessage="No scanner subcategories available."
    productLoadErrorMessage="Unable to load scanner products."
    prevCategoryAriaLabel="Previous scanner categories"
    nextCategoryAriaLabel="Next scanner categories"
    prevProductsAriaLabel="Previous document scanner products"
    nextProductsAriaLabel="Next document scanner products"
  />
);

export default DocumentScannersSection;

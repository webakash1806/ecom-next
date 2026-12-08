import CategoryShowcaseSection from './CategoryShowcaseSection';

const CONSUMABLE_CATEGORY_SLUG = 'printer-consumables';

const PrinterConsumablesSection = () => (
  <CategoryShowcaseSection
    title="PRINTER CONSUMABLE"
    categorySlug={CONSUMABLE_CATEGORY_SLUG}
    heroImageAlt="Printer Consumable"
    navKey="consumables"
    productIdPrefix="consumable"
    sectionClassName="bg-[#eceef1]"
    categoryCardBorderClassName="border-[#d9c7a3]"
    categoryCardBackgroundClassName="bg-[#E4D8D5]"
    categoryLoadErrorMessage="Unable to load consumable subcategories."
    categoryEmptyMessage="No consumable subcategories available."
    productLoadErrorMessage="Unable to load consumable products."
    prevCategoryAriaLabel="Previous consumable categories"
    nextCategoryAriaLabel="Next consumable categories"
    prevProductsAriaLabel="Previous consumables"
    nextProductsAriaLabel="Next consumables"
  />
);

export default PrinterConsumablesSection;

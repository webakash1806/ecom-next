import { useMemo, useState } from 'react';
import type { FocusEvent, FormEvent } from 'react';

import { ChevronDown, Filter, Grid2x2 } from 'lucide-react';

import { formatPriceLabel } from '@/components/shop/shop-product.helpers';
import { getBrandLogoUrl } from '@/config/brandLogos';
import { useHydrated } from '@/hooks/useHydrated';
import type { CatalogBrand, CatalogCategoryNode } from '@/types/catalog.types';

type ProductFiltersSidebarProps = {
  brands: CatalogBrand[];
  categories: CatalogCategoryNode[];
  currency?: string;
  initialMaxPrice?: number;
  initialMinPrice?: number;
  inStockOnly: boolean;
  isBrandsLoading: boolean;
  isCategoriesLoading: boolean;
  priceMaxBound?: number;
  priceMinBound?: number;
  onApplyPriceRange: (minPrice?: number, maxPrice?: number) => void;
  onBrandChange: (brand?: string, brandId?: number) => void;
  onClearPriceRange: () => void;
  onCategoryChange: (categoryId?: number) => void;
  onInStockChange: (enabled: boolean) => void;
  selectedBrand?: string;
  selectedBrandId?: number;
  selectedCategoryId?: number;
};

type CategoryTreeFilterItemProps = {
  expandedCategoryIds: Set<number>;
  category: CatalogCategoryNode;
  level: number;
  onCategoryChange: (categoryId?: number) => void;
  onToggleExpand: (categoryId: number) => void;
  selectedCategoryId?: number;
};

const CategoryThumb = ({
  category: { imageUrl, imageSrcSet, name },
}: {
  category: CatalogCategoryNode;
}) => {
  const fallbackBrandLogo = getBrandLogoUrl(name);

  if (imageUrl || fallbackBrandLogo) {
    return (
      <img
        sizes="20px"
        srcSet={imageSrcSet ?? undefined}
        src={imageUrl || fallbackBrandLogo || undefined}
        alt={name}
        loading="lazy"
        className="h-5 w-5 rounded object-contain"
      />
    );
  }

  return (
    <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-slate-200 text-slate-500">
      <Grid2x2 size={12} />
    </span>
  );
};

const CategoryTreeFilterItem = ({
  expandedCategoryIds,
  category,
  level,
  onCategoryChange,
  onToggleExpand,
  selectedCategoryId,
}: CategoryTreeFilterItemProps) => {
  const hasChildren = category.children.length > 0;
  const isExpanded = expandedCategoryIds.has(category.id);
  const isSelected = selectedCategoryId === category.id;

  return (
    <li>
      <div
        className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-slate-100"
        style={{ paddingLeft: `${8 + level * 12}px` }}
      >
        <button
          type="button"
          onClick={() => onCategoryChange(category.id)}
          className={`flex min-w-0 flex-1 items-center gap-2 text-left text-sm font-medium ${
            isSelected ? 'text-primary' : 'text-slate-700'
          }`}
        >
          <CategoryThumb category={category} />
          <span className="truncate">
            {category.name} ({category.productCount})
          </span>
        </button>

        {hasChildren ? (
          <button
            type="button"
            aria-label={isExpanded ? `Collapse ${category.name}` : `Expand ${category.name}`}
            onClick={() => onToggleExpand(category.id)}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-500 hover:bg-slate-200"
          >
            <ChevronDown size={14} className={isExpanded ? 'rotate-180' : ''} />
          </button>
        ) : null}
      </div>

      {hasChildren && isExpanded && (
        <ul className="space-y-1">
          {category.children.map((child) => (
            <CategoryTreeFilterItem
              key={child.id}
              expandedCategoryIds={expandedCategoryIds}
              category={child}
              level={level + 1}
              onCategoryChange={onCategoryChange}
              onToggleExpand={onToggleExpand}
              selectedCategoryId={selectedCategoryId}
            />
          ))}
        </ul>
      )}
    </li>
  );
};

const ProductFiltersSidebar = ({
  brands,
  categories,
  currency,
  initialMaxPrice,
  initialMinPrice,
  inStockOnly,
  isBrandsLoading,
  isCategoriesLoading,
  priceMaxBound,
  priceMinBound = 0,
  onApplyPriceRange,
  onBrandChange,
  onClearPriceRange,
  onCategoryChange,
  onInStockChange,
  selectedBrand,
  selectedBrandId,
  selectedCategoryId,
}: ProductFiltersSidebarProps) => {
  const hydrated = useHydrated(); // price labels use the saved currency
  const [expandedCategoryIds, setExpandedCategoryIds] = useState<Set<number>>(new Set());
  const [minPriceInput, setMinPriceInput] = useState(
    initialMinPrice !== undefined ? String(initialMinPrice) : ''
  );
  const [maxPriceInput, setMaxPriceInput] = useState(
    initialMaxPrice !== undefined ? String(initialMaxPrice) : ''
  );

  const minBound = Math.max(0, Number.isFinite(priceMinBound) ? priceMinBound : 0);
  const maxBound = Math.max(minBound + 1, priceMaxBound ?? 290000);

  const sortedBrands = useMemo(
    () => [...brands].sort((a, b) => b.productCount - a.productCount),
    [brands]
  );

  const parseInputPrice = (value: string, fallback: number) => {
    if (!value.trim()) {
      return fallback;
    }

    const parsed = Number.parseFloat(value);
    if (!Number.isFinite(parsed)) {
      return fallback;
    }

    return Math.min(maxBound, Math.max(minBound, parsed));
  };

  const rangeMin = parseInputPrice(minPriceInput, minBound);
  const rangeMax = parseInputPrice(maxPriceInput, maxBound);
  const sliderMinValue = Math.min(rangeMin, rangeMax);
  const sliderMaxValue = Math.max(rangeMin, rangeMax);
  const sliderSpan = maxBound - minBound;
  const minThumbPosition = ((sliderMinValue - minBound) / sliderSpan) * 100;
  const maxThumbPosition = ((sliderMaxValue - minBound) / sliderSpan) * 100;

  const toggleCategoryExpand = (categoryId: number) => {
    setExpandedCategoryIds((currentSet) => {
      const nextSet = new Set(currentSet);
      if (nextSet.has(categoryId)) {
        nextSet.delete(categoryId);
      } else {
        nextSet.add(categoryId);
      }
      return nextSet;
    });
  };

  const handlePriceRangeSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const hasMinInput = minPriceInput.trim() !== '';
    const hasMaxInput = maxPriceInput.trim() !== '';
    const parsedMin = Number.parseFloat(minPriceInput);
    const parsedMax = Number.parseFloat(maxPriceInput);

    let minPrice =
      hasMinInput && Number.isFinite(parsedMin) && parsedMin >= 0 ? parsedMin : undefined;
    let maxPrice =
      hasMaxInput && Number.isFinite(parsedMax) && parsedMax >= 0 ? parsedMax : undefined;

    // If both are provided but min is greater than max, swap them
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      const temp = minPrice;
      minPrice = maxPrice;
      maxPrice = temp;
      setMinPriceInput(String(minPrice));
      setMaxPriceInput(String(maxPrice));
    }

    onApplyPriceRange(minPrice, maxPrice);
  };

  // Applying redraws this panel (and closes it on phones), so wait while the buyer is only
  // moving between the Min and Max boxes.
  const handlePriceBlur = (event: FocusEvent<HTMLInputElement>) => {
    const { form } = event.currentTarget;
    const next = event.relatedTarget;
    if (next instanceof HTMLInputElement && next.type === 'number' && next.form === form) return;
    form?.requestSubmit();
  };

  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm md:p-4">
      <div className="mb-3 flex items-center gap-2">
        <Filter size={18} className="text-slate-700" />
        <h2 className="text-base font-semibold text-slate-900">Filters</h2>
      </div>

      <section className="border-t border-slate-200 pt-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Price Range</h3>
          <button
            type="button"
            onClick={() => {
              setMinPriceInput('');
              setMaxPriceInput('');
              onClearPriceRange();
            }}
            className="text-primary hover:text-primary/80 text-xs font-semibold"
          >
            Clear
          </button>
        </div>
        <form onSubmit={handlePriceRangeSubmit} className="space-y-3 rounded-md bg-slate-50 p-3">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label
                htmlFor="price-min-input"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Min
              </label>
              <input
                id="price-min-input"
                type="number"
                min="0"
                step="0.01"
                value={minPriceInput}
                onChange={(event) => setMinPriceInput(event.target.value)}
                onBlur={handlePriceBlur}
                placeholder={
                  hydrated ? formatPriceLabel(String(Math.round(minBound)), currency) : undefined
                }
                className="focus:border-primary h-9 w-full rounded-md border border-slate-300 px-2 text-sm text-slate-900 outline-none"
              />
            </div>
            <div className="mb-2 text-xs font-semibold text-slate-500">-</div>
            <div className="flex-1">
              <label
                htmlFor="price-max-input"
                className="mb-1 block text-xs font-semibold text-slate-700"
              >
                Max
              </label>
              <input
                id="price-max-input"
                type="number"
                min="0"
                step="0.01"
                value={maxPriceInput}
                onChange={(event) => setMaxPriceInput(event.target.value)}
                onBlur={handlePriceBlur}
                placeholder={
                  hydrated && priceMaxBound !== undefined
                    ? formatPriceLabel(String(Math.round(maxBound)), currency)
                    : undefined
                }
                className="focus:border-primary h-9 w-full rounded-md border border-slate-300 px-2 text-sm text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="px-1 pt-1">
            <div className="relative h-6">
              <div className="absolute top-1/2 left-0 h-1 w-full -translate-y-1/2 rounded bg-slate-300" />
              <div
                className="bg-primary absolute top-1/2 h-1 -translate-y-1/2 rounded"
                style={{
                  left: `${minThumbPosition}%`,
                  width: `${Math.max(0, maxThumbPosition - minThumbPosition)}%`,
                }}
              />
              <input
                type="range"
                min={minBound}
                max={maxBound}
                step={1}
                value={sliderMinValue}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(event.target.value);
                  const nextMin = Math.min(nextValue, sliderMaxValue);
                  setMinPriceInput(String(Math.round(nextMin)));
                }}
                onMouseUp={(e) => e.currentTarget.form?.requestSubmit()}
                onTouchEnd={(e) => e.currentTarget.form?.requestSubmit()}
                className="[&::-webkit-slider-thumb]:bg-primary pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white"
              />
              <input
                type="range"
                min={minBound}
                max={maxBound}
                step={1}
                value={sliderMaxValue}
                onChange={(event) => {
                  const nextValue = Number.parseFloat(event.target.value);
                  const nextMax = Math.max(nextValue, sliderMinValue);
                  setMaxPriceInput(String(Math.round(nextMax)));
                }}
                onMouseUp={(e) => e.currentTarget.form?.requestSubmit()}
                onTouchEnd={(e) => e.currentTarget.form?.requestSubmit()}
                className="[&::-webkit-slider-thumb]:bg-primary pointer-events-none absolute inset-0 h-6 w-full appearance-none bg-transparent [&::-moz-range-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-white"
              />
            </div>
          </div>

          <button
            type="submit"
            aria-label="Apply price range"
            className="bg-primary hover:bg-primary/90 mt-1 flex h-9 w-full items-center justify-center rounded-md text-sm font-semibold text-white transition-colors"
          >
            Apply Price
          </button>
        </form>
      </section>

      <section className="border-t border-slate-200 pt-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Categories</h3>
          <button
            type="button"
            onClick={() => onCategoryChange(undefined)}
            className="text-primary hover:text-primary/80 text-xs font-semibold"
          >
            View All
          </button>
        </div>

        <div
          className="max-h-[360px] overflow-y-auto rounded-md bg-[#f4f4f4] p-1.5"
          data-lenis-prevent=""
        >
          {isCategoriesLoading ? (
            <div className="space-y-2">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={`category-filter-skeleton-${index}`}
                  className="h-8 animate-pulse rounded bg-slate-200"
                />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <p className="px-2 py-2 text-xs text-slate-600">No categories available.</p>
          ) : (
            <ul className="space-y-1">
              {categories.map((category) => (
                <CategoryTreeFilterItem
                  key={category.id}
                  expandedCategoryIds={expandedCategoryIds}
                  category={category}
                  level={0}
                  onCategoryChange={onCategoryChange}
                  onToggleExpand={toggleCategoryExpand}
                  selectedCategoryId={selectedCategoryId}
                />
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="mt-4 border-t border-slate-200 pt-3">
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Brands</h3>
          <button
            type="button"
            onClick={() => onBrandChange(undefined, undefined)}
            className="text-primary hover:text-primary/80 text-xs font-semibold"
          >
            View All
          </button>
        </div>
        <div
          className="max-h-[220px] space-y-1 overflow-y-auto rounded-md bg-slate-50 p-2"
          data-lenis-prevent=""
        >
          {isBrandsLoading
            ? Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={`brand-filter-skeleton-${index}`}
                  className="h-6 animate-pulse rounded bg-slate-200"
                />
              ))
            : sortedBrands.map((brand) => (
                <button
                  key={brand.name}
                  type="button"
                  onClick={() => onBrandChange(brand.name, brand.id)}
                  className={`w-full rounded px-2 py-1.5 text-left text-sm font-medium transition-colors ${
                    selectedBrandId === brand.id || selectedBrand === brand.name
                      ? 'bg-primary/10 text-primary'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="block truncate">
                    {brand.name} ({brand.productCount})
                  </span>
                </button>
              ))}
        </div>
      </section>

      <section className="mt-4 border-t border-slate-200 pt-3">
        <h3 className="mb-2 text-sm font-semibold text-slate-800">Availability</h3>
        <label className="inline-flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => onInStockChange(event.target.checked)}
            className="accent-primary h-4 w-4 rounded border-slate-300"
          />
          In stock only
        </label>
      </section>
    </aside>
  );
};

export default ProductFiltersSidebar;

import type { FormEvent } from 'react';

import { Filter, RotateCcw, Search } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { CatalogBrand, CatalogCategory, CatalogSortBy } from '@/types/catalog.types';

import { SHOP_SORT_OPTIONS } from './shop.constants';

type ShopFiltersProps = {
  brands: CatalogBrand[];
  categories: CatalogCategory[];
  inStockOnly: boolean;
  isBrandsLoading: boolean;
  isCategoriesLoading: boolean;
  searchInput: string;
  selectedBrand?: string;
  selectedCategoryId?: number;
  selectedSortBy: CatalogSortBy;
  onBrandChange: (brand?: string) => void;
  onCategoryChange: (categoryId?: number) => void;
  onInStockChange: (enabled: boolean) => void;
  onResetFilters: () => void;
  onSearchInputChange: (value: string) => void;
  onSearchSubmit: () => void;
  onSortByChange: (sortBy: CatalogSortBy) => void;
};

const ShopFilters = ({
  brands,
  categories,
  inStockOnly,
  isBrandsLoading,
  isCategoriesLoading,
  searchInput,
  selectedBrand,
  selectedCategoryId,
  selectedSortBy,
  onBrandChange,
  onCategoryChange,
  onInStockChange,
  onResetFilters,
  onSearchInputChange,
  onSearchSubmit,
  onSortByChange,
}: ShopFiltersProps) => {
  const ALL_CATEGORIES_VALUE = '__all_categories__';
  const ALL_BRANDS_VALUE = '__all_brands__';
  const selectedCategoryValue = selectedCategoryId
    ? String(selectedCategoryId)
    : ALL_CATEGORIES_VALUE;
  const selectedBrandValue = selectedBrand ?? ALL_BRANDS_VALUE;

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearchSubmit();
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-slate-700" />
          <h2 className="text-base font-semibold text-slate-900 md:text-lg">Filters</h2>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onResetFilters}>
          <RotateCcw size={14} />
          Reset
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
        <form onSubmit={handleSearchSubmit} className="xl:col-span-2">
          <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
            Search
          </label>
          <div className="flex">
            <input
              type="search"
              value={searchInput}
              onChange={(event) => onSearchInputChange(event.target.value)}
              placeholder="Search by name or SKU"
              className="focus:border-primary h-10 w-full rounded-l-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none"
            />
            <button
              type="submit"
              className="border-primary bg-primary hover:bg-primary/90 inline-flex h-10 items-center justify-center rounded-r-lg border border-l-0 px-3 text-white transition-colors"
              aria-label="Apply search"
            >
              <Search size={16} />
            </button>
          </div>
        </form>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
            Category
          </label>
          <Select
            value={selectedCategoryValue}
            onValueChange={(value) => {
              if (value === ALL_CATEGORIES_VALUE) {
                onCategoryChange(undefined);
                return;
              }

              const parsedCategoryId = Number.parseInt(value, 10);
              onCategoryChange(Number.isFinite(parsedCategoryId) ? parsedCategoryId : undefined);
            }}
            disabled={isCategoriesLoading}
          >
            <SelectTrigger aria-label="Select category" className="h-10 border-slate-300 bg-white">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_CATEGORIES_VALUE}>All categories</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
            Brand
          </label>
          <Select
            value={selectedBrandValue}
            onValueChange={(value) => onBrandChange(value === ALL_BRANDS_VALUE ? undefined : value)}
            disabled={isBrandsLoading}
          >
            <SelectTrigger aria-label="Select brand" className="h-10 border-slate-300 bg-white">
              <SelectValue placeholder="All brands" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_BRANDS_VALUE}>All brands</SelectItem>
              {brands.map((brand) => (
                <SelectItem key={brand.name} value={brand.name}>
                  {brand.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wide text-slate-600 uppercase">
            Sort
          </label>
          <Select
            value={selectedSortBy}
            onValueChange={(value) => onSortByChange(value as CatalogSortBy)}
          >
            <SelectTrigger aria-label="Sort products" className="h-10 border-slate-300 bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SHOP_SORT_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between">
        <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            checked={inStockOnly}
            onChange={(event) => onInStockChange(event.target.checked)}
            className="text-primary focus:ring-primary h-4 w-4 rounded border-slate-300"
          />
          In stock only
        </label>
      </div>
    </section>
  );
};

export default ShopFilters;

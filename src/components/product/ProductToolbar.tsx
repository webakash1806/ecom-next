import { useEffect, useMemo, useState } from 'react';

import { RotateCcw, SlidersHorizontal } from 'lucide-react';

import { SHOP_DEFAULT_SORT, SHOP_SORT_OPTIONS } from '@/components/shop/shop.constants';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { debounce, throttle } from '@/helpers/timing.helpers';
import type { CatalogSortBy } from '@/types/catalog.types';

type ProductToolbarProps = {
  activeFiltersCount: number;
  initialSearchInput: string;
  onOpenFilters: () => void;
  onResetFilters: () => void;
  onSearchSubmit: (value: string) => void;
  onSortByChange: (sortBy: CatalogSortBy) => void;
  selectedSortBy: CatalogSortBy;
  totalResults: number;
};

// One look for every control: 44px tall for fingers, 40px beside the desktop sidebar.
const CONTROL_CLASS = 'h-11 rounded-lg border-slate-300 bg-white shadow-none lg:h-10';

const ProductToolbar = ({
  activeFiltersCount,
  initialSearchInput,
  onOpenFilters,
  onResetFilters,
  onSearchSubmit,
  onSortByChange,
  selectedSortBy,
  totalResults,
}: ProductToolbarProps) => {
  const [searchInput, setSearchInput] = useState(initialSearchInput);

  const throttledSearchSubmit = useMemo(
    () =>
      throttle((value: string) => {
        onSearchSubmit(value);
      }, 700),
    [onSearchSubmit]
  );

  const debouncedSearchSubmit = useMemo(
    () =>
      debounce((value: string) => {
        throttledSearchSubmit(value);
      }, 350),
    [throttledSearchSubmit]
  );

  useEffect(() => {
    setSearchInput(initialSearchInput);
  }, [initialSearchInput]);

  useEffect(() => {
    return () => {
      debouncedSearchSubmit.cancel();
      throttledSearchSubmit.cancel();
    };
  }, [debouncedSearchSubmit, throttledSearchSubmit]);

  const canReset =
    activeFiltersCount > 0 || Boolean(searchInput.trim()) || selectedSortBy !== SHOP_DEFAULT_SORT;

  return (
    <section className="mb-3 flex flex-wrap items-center gap-2">
      <div className="flex w-full items-baseline justify-between sm:mr-2 sm:block sm:w-auto">
        <h1 className="text-xl leading-7 font-semibold text-slate-900">Products</h1>
        <p className="text-sm whitespace-nowrap text-slate-600 sm:text-xs">
          {totalResults.toLocaleString('en-IN')} {totalResults === 1 ? 'item' : 'items'}
        </p>
      </div>

      <input
        type="search"
        aria-label="Search products"
        value={searchInput}
        onChange={(event) => {
          const nextValue = event.target.value;
          setSearchInput(nextValue);
          debouncedSearchSubmit(nextValue.trim());
        }}
        placeholder="Search by name or SKU"
        className={`${CONTROL_CLASS} focus:border-primary w-full min-w-0 border px-3 text-base text-slate-900 outline-none sm:w-auto sm:flex-1 sm:text-sm lg:ml-auto lg:max-w-[360px]`}
      />

      <Button
        type="button"
        variant="outline"
        onClick={onOpenFilters}
        className={`${CONTROL_CLASS} px-4 lg:hidden`}
      >
        <SlidersHorizontal size={16} />
        Filters
        {activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
      </Button>

      <div className="min-w-0 flex-1 sm:w-[190px] sm:flex-none">
        <Select
          value={selectedSortBy}
          onValueChange={(value) => onSortByChange(value as CatalogSortBy)}
        >
          <SelectTrigger aria-label="Sort products" className={`${CONTROL_CLASS} text-left leading-tight`}>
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

      {canReset ? (
        <Button
          type="button"
          variant="outline"
          onClick={onResetFilters}
          className={`${CONTROL_CLASS} w-11 px-0 lg:w-auto lg:px-4`}
        >
          <RotateCcw size={16} />
          <span className="sr-only lg:not-sr-only">Reset</span>
        </Button>
      ) : null}
    </section>
  );
};

export default ProductToolbar;

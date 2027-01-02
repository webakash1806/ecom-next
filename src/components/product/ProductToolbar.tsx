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
import { Input } from '@/components/ui/input';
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
      {/* sr-only on phones, not hidden: Google and screen readers still need the page's heading. */}
      <div className="mr-2 max-lg:sr-only">
        <h1 className="text-xl leading-7 font-semibold text-slate-900">Products</h1>
        <p className="text-xs whitespace-nowrap text-slate-600">
          {totalResults.toLocaleString('en-IN')} {totalResults === 1 ? 'item' : 'items'}
        </p>
      </div>

      <div className="w-full min-w-0 sm:w-auto sm:flex-1 lg:ml-auto lg:max-w-[360px]">
        <Input
          type="search"
          aria-label="Search products"
          value={searchInput}
          onChange={(event) => {
            const nextValue = event.target.value;
            setSearchInput(nextValue);
            debouncedSearchSubmit(nextValue.trim());
          }}
          placeholder="Search by name or SKU"
        />
      </div>

      <Button type="button" variant="outline" onClick={onOpenFilters} className="lg:hidden">
        <SlidersHorizontal size={16} />
        Filters
        {activeFiltersCount > 0 ? ` (${activeFiltersCount})` : ''}
      </Button>

      <div className="min-w-0 flex-1 sm:w-[190px] sm:flex-none">
        <Select
          value={selectedSortBy}
          onValueChange={(value) => onSortByChange(value as CatalogSortBy)}
        >
          <SelectTrigger aria-label="Sort products">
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
        <Button type="button" variant="outline" onClick={onResetFilters}>
          <RotateCcw size={16} />
          <span className="sr-only lg:not-sr-only">Reset</span>
        </Button>
      ) : null}
    </section>
  );
};

export default ProductToolbar;

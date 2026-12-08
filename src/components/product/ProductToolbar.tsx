import { useEffect, useMemo, useState } from 'react';

import { ArrowUpDown, RotateCcw } from 'lucide-react';

import { SHOP_SORT_OPTIONS } from '@/components/shop/shop.constants';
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
  initialSearchInput: string;
  onResetFilters: () => void;
  onSearchSubmit: (value: string) => void;
  onSortByChange: (sortBy: CatalogSortBy) => void;
  selectedSortBy: CatalogSortBy;
  totalResults: number;
};

const ProductToolbar = ({
  initialSearchInput,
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

  return (
    <section className="mb-2 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm lg:flex-row lg:items-center">
      <div className="shrink-0">
        <h1 className="text-xl font-semibold text-slate-900 md:text-2xl">Products</h1>
        <p className="text-sm whitespace-nowrap text-slate-600">{totalResults} Items found</p>
      </div>

      <div className="w-full lg:ml-auto lg:w-fit">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
          <div className="w-full sm:w-auto">
            <div className="flex w-full sm:w-[300px] md:w-[340px] xl:w-[360px]">
              <input
                type="search"
                value={searchInput}
                onChange={(event) => {
                  const nextValue = event.target.value;
                  setSearchInput(nextValue);
                  debouncedSearchSubmit(nextValue.trim());
                }}
                placeholder="Search products..."
                className="focus:border-primary h-10 w-full rounded-lg border border-slate-300 px-3 text-sm text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="w-full sm:w-[220px]">
            <Select
              value={selectedSortBy}
              onValueChange={(value) => onSortByChange(value as CatalogSortBy)}
            >
              <SelectTrigger aria-label="Sort products" className="h-10">
                <span className="flex items-center gap-2">
                  <ArrowUpDown size={14} className="text-slate-500" />
                  <SelectValue />
                </span>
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

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onResetFilters}
            className="h-10 w-full sm:w-auto"
          >
            <RotateCcw size={14} />
            Reset
          </Button>
        </div>
      </div>
    </section>
  );
};

export default ProductToolbar;

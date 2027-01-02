'use client';

import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import BrandsGrid from '@/components/brands/BrandsGrid';
import BrandsHero from '@/components/brands/BrandsHero';
import { useBrandsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogBrand, CatalogBrandList } from '@/types/catalog.types';

const normalizeSearchTerm = (value: string): string => value.trim().replace(/\s+/g, ' ');

const getSearchTermFromParams = (params: URLSearchParams): string =>
  normalizeSearchTerm(params.get('search') ?? '');

const filterBrands = (brands: CatalogBrand[], searchTerm: string): CatalogBrand[] => {
  if (!searchTerm) {
    return brands;
  }

  const normalizedSearchTerm = searchTerm.toLowerCase();
  return brands.filter((brand) => brand.name.toLowerCase().includes(normalizedSearchTerm));
};

/** serverBrands is sent with the page and shown until the browser has its own copy. */
const Brands = ({ serverBrands }: { serverBrands?: CatalogBrandList }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSearchTerm = getSearchTermFromParams(searchParams);
  const [searchInputValue, setSearchInputValue] = useState(activeSearchTerm);

  const { data = serverBrands, isLoading, isFetching, error, refetch } = useBrandsQuery();
  const isBrandsLoading = !data && (isLoading || isFetching);

  const filteredBrands = useMemo(
    () => filterBrands(data?.results ?? [], activeSearchTerm),
    [activeSearchTerm, data?.results]
  );

  useEffect(() => {
    setSearchInputValue(activeSearchTerm);
  }, [activeSearchTerm]);

  const handleSearchSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const normalizedSearchTerm = normalizeSearchTerm(searchInputValue);
    const nextSearchParams = new URLSearchParams(searchParams);

    if (normalizedSearchTerm) {
      nextSearchParams.set('search', normalizedSearchTerm);
    } else {
      nextSearchParams.delete('search');
    }

    setSearchParams(nextSearchParams, { replace: true });
  };

  return (
    <section className="mx-auto w-full max-w-[1320px] px-3 pb-3 md:px-4 md:pb-4">
      <BrandsHero
        searchValue={searchInputValue}
        onSearchValueChange={setSearchInputValue}
        onSearchSubmit={handleSearchSubmit}
      />

      <BrandsGrid
        brands={filteredBrands}
        isLoading={isBrandsLoading}
        error={data ? undefined : error}
        onRetry={() => void refetch()}
        activeSearchTerm={activeSearchTerm}
      />
    </section>
  );
};

export default Brands;

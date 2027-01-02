'use client';

import type { FormEvent } from 'react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import CategoriesGrid from '@/components/categories/CategoriesGrid';
import CategoriesHero from '@/components/categories/CategoriesHero';
import { useCategoriesTreeQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogCategory, CatalogCategoryNode, CatalogCategoryTreeList } from '@/types/catalog.types';

const normalizeSearchTerm = (value: string): string => value.trim().replace(/\s+/g, ' ');

const getSearchTermFromParams = (params: URLSearchParams): string =>
  normalizeSearchTerm(params.get('search') ?? '');

const sortCategoriesByName = (categories: CatalogCategory[]): CatalogCategory[] => {
  return [...categories].sort((leftCategory, rightCategory) =>
    leftCategory.name.localeCompare(rightCategory.name, 'en', { sensitivity: 'base' })
  );
};

const mapRootNodesToFlatCategories = (categories: CatalogCategoryNode[]): CatalogCategory[] => {
  return categories.reduce<CatalogCategory[]>((acc, category) => {
    acc.push({
      id: category.id,
      name: category.name,
      slug: category.slug,
      description: category.description,
      parentId: null,
      imageUrl: category.imageUrl,
      imageSrcSet: category.imageSrcSet,
      productCount: category.productCount,
    });

    if (category.children?.length > 0) {
      category.children.forEach((child) => {
        acc.push({
          id: child.id,
          name: child.name,
          slug: child.slug,
          description: child.description,
          parentId: category.id,
          imageUrl: child.imageUrl,
          imageSrcSet: child.imageSrcSet,
          productCount: child.productCount,
        });
      });
    }

    return acc;
  }, []);
};

const filterCategories = (categories: CatalogCategory[], searchTerm: string): CatalogCategory[] => {
  if (!searchTerm) {
    return categories;
  }

  const normalizedSearchTerm = searchTerm.toLowerCase();
  return categories.filter((category) =>
    category.name.toLowerCase().includes(normalizedSearchTerm)
  );
};

/** serverCategories is sent with the page and shown until the browser has its own copy. */
const Categories = ({ serverCategories }: { serverCategories?: CatalogCategoryTreeList }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSearchTerm = getSearchTermFromParams(searchParams);
  const [searchInputValue, setSearchInputValue] = useState(activeSearchTerm);

  const { data = serverCategories, isLoading, isFetching, error, refetch } = useCategoriesTreeQuery();
  const isCategoriesLoading = !data && (isLoading || isFetching);

  const sortedCategories = useMemo(
    () => sortCategoriesByName(mapRootNodesToFlatCategories(data?.results ?? [])),
    [data?.results]
  );
  const filteredCategories = useMemo(
    () => filterCategories(sortedCategories, activeSearchTerm),
    [activeSearchTerm, sortedCategories]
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
      <CategoriesHero
        searchValue={searchInputValue}
        onSearchValueChange={setSearchInputValue}
        onSearchSubmit={handleSearchSubmit}
      />

      <CategoriesGrid
        categories={filteredCategories}
        isLoading={isCategoriesLoading}
        error={data ? undefined : error}
        onRetry={() => void refetch()}
        activeSearchTerm={activeSearchTerm}
      />
    </section>
  );
};

export default Categories;

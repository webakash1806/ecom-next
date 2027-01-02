'use client';

import { useMemo } from 'react';

import TileIndex from '@/components/catalog/TileIndex';
import { toCategoryGroups } from '@/components/catalog/tile-groups';
import { useCategoriesTreeQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogCategoryTreeList } from '@/types/catalog.types';

/** serverCategories is sent with the page and shown until the browser has its own copy. */
const Categories = ({ serverCategories }: { serverCategories?: CatalogCategoryTreeList }) => {
  const { data = serverCategories, error, refetch } = useCategoriesTreeQuery();
  const groups = useMemo(() => data && toCategoryGroups(data.results), [data]);

  return (
    <TileIndex
      title="Categories"
      one="category"
      example="roller"
      groups={groups}
      hasSide
      error={error}
      onRetry={() => void refetch()}
    />
  );
};

export default Categories;

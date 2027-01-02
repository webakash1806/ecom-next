'use client';

import { useMemo } from 'react';

import TileIndex from '@/components/catalog/TileIndex';
import { toBrandGroups } from '@/components/catalog/tile-groups';
import { useBrandsQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogBrandList } from '@/types/catalog.types';

/** serverBrands is sent with the page and shown until the browser has its own copy. */
const Brands = ({ serverBrands }: { serverBrands?: CatalogBrandList }) => {
  const { data = serverBrands, error, refetch } = useBrandsQuery();
  const groups = useMemo(() => data && toBrandGroups(data.results), [data]);

  return (
    <TileIndex
      title="Brands"
      one="brand"
      example="Epson"
      groups={groups}
      error={error}
      onRetry={() => void refetch()}
    />
  );
};

export default Brands;

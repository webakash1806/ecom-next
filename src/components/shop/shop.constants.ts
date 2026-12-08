import type { CatalogSortBy } from '@/types/catalog.types';

export const SHOP_PAGE_SIZE = 20;
export const SHOP_DEFAULT_PAGE = 1;
export const SHOP_DEFAULT_SORT: CatalogSortBy = 'createdAt:desc';

export const SHOP_SORT_OPTIONS: Array<{ label: string; value: CatalogSortBy }> = [
  { label: 'Newest First', value: 'createdAt:desc' },
  { label: 'Oldest First', value: 'createdAt:asc' },
  { label: 'Name (A to Z)', value: 'name:asc' },
  { label: 'Name (Z to A)', value: 'name:desc' },
  { label: 'Price (Low to High)', value: 'price:asc' },
  { label: 'Price (High to Low)', value: 'price:desc' },
];

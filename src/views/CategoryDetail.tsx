'use client';

import ErrorView from '@/components/ErrorView';
import SidePage, { SidePageLoading } from '@/components/catalog/SidePage';
import { readableName, toCategoryTiles } from '@/components/catalog/tile-groups';
import { CATEGORY_PRODUCTS_LIMIT } from '@/components/shop/shop.constants';
import { getCategoryPath, getCategoryProductsPath } from '@/helpers/catalog.helpers';
import { getApiErrorStatus } from '@/helpers/error.helpers';
import { useCategoryPageQuery } from '@/hooks/useCatalog.hooks';
import type { CatalogCategoryPage, CategoryLink } from '@/types/catalog.types';

type CategoryFamily = Pick<CatalogCategoryPage, 'category' | 'subcategories'>;

/** Everything in this category, or what is next to it when it has nothing below it. */
const getSideItems = ({ category, subcategories }: CategoryFamily) => {
  const tiles = toCategoryTiles(subcategories);
  return [
    {
      id: String(category.id),
      name: 'All',
      to: getCategoryPath(category.slug),
      pictures: [category, ...tiles],
    },
    ...tiles.map((tile) => ({ ...tile, id: String(tile.id), pictures: [tile] })),
  ];
};

interface CategoryDetailProps {
  slug?: string;
  /** Sent with the page. Shown until the browser has its own copy. */
  serverPage?: CatalogCategoryPage;
  /** The categories above it, top one first. */
  parents?: CategoryLink[];
  /** The one above, sent when this one has no subcategories. */
  parent?: CategoryFamily;
}

const CategoryDetail = ({ slug, serverPage, parents = [], parent }: CategoryDetailProps) => {
  const categoryPageQuery = useCategoryPageQuery(slug, CATEGORY_PRODUCTS_LIMIT);
  const page = categoryPageQuery.data ?? serverPage;
  const hasServerPrices = !categoryPageQuery.data && !categoryPageQuery.isError;

  if (categoryPageQuery.isLoading && !page) return <SidePageLoading />;

  if (!page || getApiErrorStatus(categoryPageQuery.error) === 404) {
    return (
      <ErrorView error={categoryPageQuery.error} onRetry={() => void categoryPageQuery.refetch()} />
    );
  }

  const { category, subcategories, products } = page;
  const name = readableName(category.name);
  const family = subcategories.length > 0 ? page : parent;

  return (
    <SidePage
      name={name}
      path={[
        { name: 'Categories', to: '/categories' },
        ...parents.map((step) => ({
          name: readableName(step.name),
          to: getCategoryPath(step.slug),
        })),
      ]}
      side={
        family && {
          label: `In ${readableName(family.category.name)}`,
          items: getSideItems(family),
          currentId: String(category.id),
        }
      }
      description={category.description}
      products={products}
      productCount={category.productCount}
      allProductsPath={getCategoryProductsPath(category.id)}
      hasServerPrices={hasServerPrices}
    />
  );
};

export default CategoryDetail;

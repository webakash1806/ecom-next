import type { MetadataRoute } from 'next';

import { SITE_URL, apiGet, getBrands } from '@/app/_seo/site';
import { getBrandPath, getCategoryPath, getProductPath } from '@/helpers/catalog.helpers';
import { getPolicyPagePath } from '@/helpers/policy.helpers';
import { policyPageSlugValues } from '@/types/settings.types';

// Built from the live catalog and re-generated at most once an hour, so new products
// show up without a redeploy. 11.7k products today; one file holds up to 50k URLs.
export const revalidate = 3600; // must be a literal; matches REVALIDATE_SECONDS

type ProductPage = { results: { slug: string; updatedAt?: string }[]; totalPages: number };
type CategoryNode = { slug: string; productCount?: number; children?: CategoryNode[] };

const PAGE_SIZE = 100; // the API's maximum

const allProducts = async () => {
  const first = await apiGet<ProductPage>(`/products?limit=${PAGE_SIZE}&page=1`);
  if (!first) return [];
  const rest = await Promise.all(
    Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
      apiGet<ProductPage>(`/products?limit=${PAGE_SIZE}&page=${i + 2}`)
    )
  );
  return [first, ...rest].flatMap((page) => page?.results ?? []);
};

// Keep a category only if it, or a subcategory under it, has products: empty pages
// in a sitemap count against the site. A parent with 0 direct products but stocked
// subcategories stays, since it is the page that links to them.
const stockedCategories = (nodes: CategoryNode[] = []): CategoryNode[] =>
  nodes.flatMap((node) => {
    const children = stockedCategories(node.children);
    return (node.productCount ?? 0) > 0 || children.length > 0 ? [node, ...children] : [];
  });

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categoryTree, brands] = await Promise.all([
    allProducts(),
    apiGet<{ results: CategoryNode[] }>('/categories'),
    getBrands(),
  ]);

  const url = (path: string) => `${SITE_URL}${path}`;
  const staticPaths = ['/', '/product', '/categories', '/brands', '/on-sale', '/deal-of-the-day', '/contact'];

  return [
    ...staticPaths.map((path) => ({ url: url(path) })),
    ...policyPageSlugValues.map((slug) => ({ url: url(getPolicyPagePath(slug)) })),
    ...stockedCategories(categoryTree?.results).map((category) => ({ url: url(getCategoryPath(category.slug)) })),
    ...(brands ?? [])
      .filter((brand) => brand.productCount > 0)
      .map((brand) => ({ url: url(getBrandPath(brand.slug)) })),
    ...products.map((product) => ({
      url: url(getProductPath(product.slug)),
      lastModified: product.updatedAt ? new Date(product.updatedAt) : undefined,
    })),
  ];
}

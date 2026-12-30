// Every sitemap file, under the names the old WordPress site used so the ones Google
// already has keep working. next.config.ts sends /product-sitemap2.xml and the like here.
//
//   /sitemap_index.xml  the main one: lists the files below (also at /sitemap.xml)
//   /page-sitemap.xml, /product-sitemap.xml, /product-sitemap2.xml, ...
import { SITE_URL, apiGet, getAttributePages, getBrands } from '@/app/_seo/site';
import {
  type AttributePageType,
  SHOP_PATH,
  getAttributePagePath,
  getBrandPath,
  getCategoryPath,
  getProductPath,
} from '@/helpers/catalog.helpers';
import { getPolicyPagePath } from '@/helpers/policy.helpers';
import { policyPageSlugValues } from '@/types/settings.types';

// Built on first request and again at most once an hour, so new products show up
// without a redeploy.
export const revalidate = 3600; // must be a literal; matches REVALIDATE_SECONDS
export const generateStaticParams = () => [];

type Entry = { path: string; lastModified?: string; image?: string };
type ProductPage = {
  results: { slug: string; updatedAt?: string; primaryImage: { url: string } | null }[];
  totalResults: number;
};
type CategoryNode = { slug: string; productCount?: number; children?: CategoryNode[] };

const FILE_SIZE = 1000; // addresses per file, as on the old site
const API_PAGE_SIZE = 100; // the API's maximum

// A failed request must fail the file, not shorten it: the last good copy then stays up
// instead of Google being told that pages are gone.
const loaded = <T>(value: T | null, name: string): T => {
  if (value === null) throw new Error(`Sitemap: could not load ${name}`);
  return value;
};

// Oldest first, so a product stays in the same file as new ones are added.
const getProducts = async (limit: number, page: number): Promise<ProductPage> =>
  loaded(
    await apiGet<ProductPage>(`/products?limit=${limit}&page=${page}&sortBy=createdAt:asc`),
    'products'
  );

const getProductEntries = async (file: number): Promise<Entry[]> => {
  const pagesPerFile = FILE_SIZE / API_PAGE_SIZE;
  const pages = await Promise.all(
    Array.from({ length: pagesPerFile }, (_, i) =>
      getProducts(API_PAGE_SIZE, (file - 1) * pagesPerFile + i + 1)
    )
  );
  return pages
    .flatMap((page) => page.results)
    .map((product) => ({
      path: getProductPath(product.slug),
      lastModified: product.updatedAt,
      image: product.primaryImage?.url,
    }));
};

// Keep a category only if it, or a subcategory under it, has products: empty pages
// in a sitemap count against the site. A parent with 0 direct products but stocked
// subcategories stays, since it is the page that links to them.
const stockedCategories = (nodes: CategoryNode[] = []): CategoryNode[] =>
  nodes.flatMap((node) => {
    const children = stockedCategories(node.children);
    return (node.productCount ?? 0) > 0 || children.length > 0 ? [node, ...children] : [];
  });

const getPageEntries = async (): Promise<Entry[]> =>
  [
    '/',
    SHOP_PATH,
    '/categories',
    '/brands',
    '/on-sale',
    '/deal-of-the-day',
    '/contact',
    '/about',
    ...policyPageSlugValues.map(getPolicyPagePath),
  ].map((path) => ({ path }));

const getCategoryEntries = async (): Promise<Entry[]> => {
  const tree = loaded(await apiGet<{ results: CategoryNode[] }>('/categories'), 'categories');
  return stockedCategories(tree.results).map(({ slug }) => ({ path: getCategoryPath(slug) }));
};

const getBrandEntries = async (): Promise<Entry[]> =>
  loaded(await getBrands(), 'brands')
    .filter((brand) => brand.productCount > 0)
    .map((brand) => ({ path: getBrandPath(brand.slug) }));

const attributeEntries = (type: AttributePageType) => async (): Promise<Entry[]> =>
  loaded(await getAttributePages(type), type).map(({ slug }) => ({
    path: getAttributePagePath(type, slug),
  }));

const groups: Record<string, () => Promise<Entry[]>> = {
  page: getPageEntries,
  product_cat: getCategoryEntries,
  brand: getBrandEntries,
  'pa_compatible-brand': attributeEntries('compatible-brand'),
  'pa_compatible-model': attributeEntries('compatible-model'),
  'pa_product-code': attributeEntries('product-code'),
};

const fileNames = (group: string, total: number): string[] =>
  Array.from({ length: Math.ceil(total / FILE_SIZE) }, (_, i) => `${group}-sitemap${i ? i + 1 : ''}.xml`);

const escapeXml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// "No photo yet" pictures are shared by many products, so they are no use in Google Images.
const imageXml = (image?: string): string =>
  !image || /place-?holder/i.test(image)
    ? ''
    : `<image:image><image:loc>${escapeXml(new URL(image, SITE_URL).href)}</image:loc></image:image>`;

const entryXml = ({ path, lastModified, image }: Entry): string =>
  `<url><loc>${escapeXml(`${SITE_URL}${path.replace(/\/*$/, '/')}`)}</loc>` +
  `${lastModified ? `<lastmod>${lastModified}</lastmod>` : ''}${imageXml(image)}</url>`;

const buildIndex = async (): Promise<string> => {
  const [products, ...others] = await Promise.all([
    getProducts(1, 1),
    ...Object.entries(groups).map(async ([group, load]) => fileNames(group, (await load()).length)),
  ]);
  const files = [...fileNames('product', products.totalResults), ...others.flat()];

  return [
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...files.map((file) => `<sitemap><loc>${SITE_URL}/${file}</loc></sitemap>`),
    '</sitemapindex>',
  ].join('\n');
};

/** null when there is no such file. */
const buildFile = async (name: string): Promise<string | null> => {
  const [, group, number] = name.match(/^([\w-]+)-sitemap([2-9]|[1-9]\d+)?\.xml$/) ?? [];
  const file = Number(number ?? 1);
  let entries: Entry[] = [];

  if (group === 'product') entries = await getProductEntries(file);
  else if (group && Object.hasOwn(groups, group))
    entries = (await groups[group]()).slice((file - 1) * FILE_SIZE, file * FILE_SIZE);
  if (entries.length === 0) return null;

  return [
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...entries.map(entryXml),
    '</urlset>',
  ].join('\n');
};

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const xml = file === 'sitemap_index.xml' ? await buildIndex() : await buildFile(file);

  return xml
    ? new Response(`<?xml version="1.0" encoding="UTF-8"?>\n${xml}\n`, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
      })
    : new Response('Not found', { status: 404 });
}

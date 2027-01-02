import { getBrandPath, getCategoryPath } from '@/helpers/catalog.helpers';
import type { CatalogBrand, CatalogCategoryNode } from '@/types/catalog.types';

export type Picture = { imageUrl: string | null; imageSrcSet?: string | null };

export type Tile = Picture & {
  id: number;
  name: string;
  to: string;
  productCount: number;
  /** Shown when there is no picture. Without it, a plain box. */
  initials?: string;
};

export type TileGroup = {
  /** Also its address on the page. */
  id: string;
  name: string;
  /** The group's own page, when it has one. */
  to?: string;
  /** For the list at the side; the first one that loads is shown. */
  pictures?: Picture[];
  tiles: Tile[];
};

type Sortable = { name: string; productCount: number };
const byName = (a: Sortable, b: Sortable) =>
  a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });
const byProducts = (a: Sortable, b: Sortable) => b.productCount - a.productCount || byName(a, b);

/** "SPARE PARTS" reads as shouting next to "Printer Consumables". Short names like "POS" stay. */
export const readableName = (name: string) =>
  name.length > 4 && name === name.toUpperCase()
    ? name.toLowerCase().replace(/(^|[\s/&(-])([a-z])/g, (_, before, letter) => before + letter.toUpperCase())
    : name;

type Category = Picture & { id: number; name: string; slug: string; productCount: number };

/** Fullest first, so empty ones come last. */
export const toCategoryTiles = (categories: Category[]): Tile[] =>
  [...categories].sort(byProducts).map(({ id, name, slug, productCount, imageUrl, imageSrcSet }) => ({
    id,
    name: readableName(name),
    to: getCategoryPath(slug),
    productCount,
    imageUrl,
    imageSrcSet,
  }));

export const toCategoryGroups = (categories: CatalogCategoryNode[]): TileGroup[] =>
  [...categories].sort(byProducts).map((group) => {
    const tiles = toCategoryTiles(group.children);
    return {
      id: group.slug,
      name: readableName(group.name),
      to: getCategoryPath(group.slug),
      pictures: [group, ...tiles],
      tiles,
    };
  });

const TOP_BRANDS = 12;

/** Fullest first. */
export const toBrandTiles = (brands: CatalogBrand[]): Tile[] =>
  [...brands].sort(byProducts).map(({ id, name, slug, productCount, imageUrl, imageSrcSet }) => ({
    id,
    name,
    to: getBrandPath(slug),
    productCount,
    imageUrl,
    imageSrcSet,
    initials: name.slice(0, 1).toUpperCase(),
  }));

/** The brands with the most products, then every brand by name. */
export const toBrandGroups = (brands: CatalogBrand[]): TileGroup[] => {
  const tiles = toBrandTiles(brands);
  return [
    { id: 'top', name: 'Top brands', tiles: tiles.slice(0, TOP_BRANDS) },
    { id: 'all', name: 'All brands', tiles: [...tiles].sort(byName) },
  ].filter((group) => group.tiles.length > 0);
};

/** Every word must be in the name. A group that matches itself keeps all its tiles. */
export const filterGroups = (groups: TileGroup[], search: string): TileGroup[] => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return groups;
  const matches = ({ name }: { name: string }) =>
    words.every((word) => name.toLowerCase().includes(word));
  const seen = new Set<number>();
  return groups.flatMap((group) => {
    // A brand is among the top ones and among all; one of the two is enough here.
    const tiles = (group.to && matches(group) ? group.tiles : group.tiles.filter(matches)).filter(
      ({ id }) => !seen.has(id)
    );
    tiles.forEach(({ id }) => seen.add(id));
    return tiles.length > 0 ? [{ ...group, tiles }] : [];
  });
};

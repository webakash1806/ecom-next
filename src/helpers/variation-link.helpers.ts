// Product options in the address, in the old site's format:
// /product/formatter-board/?attribute_type=Import

type LinkableVariation = {
  linkQuery?: string;
  stockStatus: string;
  stockQuantity: number | null;
};

const VARIATION_PARAM_PREFIX = 'attribute_';

// Ignores case, spacing and the "pa_" marker, so an old link still works if an
// attribute later becomes a shared one.
const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/^attribute_(pa_)?/, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const toOptionMap = (params: URLSearchParams): Map<string, string> =>
  new Map(
    [...params]
      .filter(([key]) => key.startsWith(VARIATION_PARAM_PREFIX))
      .map(([key, value]) => [normalize(key), normalize(value)])
  );

export const isStockAvailable = (status: string, stockQuantity: number | null): boolean =>
  ['instock', 'onbackorder'].includes(status.trim().toLowerCase()) || (stockQuantity ?? 0) > 0;

/** The variation the link names, else the first one in stock, else the first. */
export const pickVariation = <T extends LinkableVariation>(
  variations: T[],
  search: string
): T | null => {
  const wanted = toOptionMap(new URLSearchParams(search));
  const linked = variations.find((variation) => {
    const own = [...toOptionMap(new URLSearchParams(variation.linkQuery))];
    return own.length > 0 && own.every(([key, value]) => wanted.get(key) === value);
  });

  return (
    linked ??
    variations.find((variation) =>
      isStockAvailable(variation.stockStatus, variation.stockQuantity)
    ) ??
    variations[0] ??
    null
  );
};

/** Puts the variation in the query string and keeps everything else, such as ad tracking. */
export const withVariationLink = (search: string, linkQuery: string): string => {
  const rest = new URLSearchParams(
    [...new URLSearchParams(search)].filter(([key]) => !key.startsWith(VARIATION_PARAM_PREFIX))
  ).toString();
  const query = [linkQuery, rest].filter(Boolean).join('&');

  return query ? `?${query}` : '';
};

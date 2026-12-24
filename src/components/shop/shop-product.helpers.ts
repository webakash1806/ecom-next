const productPlaceholderImage = '/assets/PrinterPointPlaceHolder.jpg';
import { STORAGE_KEYS } from '@/config/constants';
import type { CatalogProduct } from '@/types/catalog.types';

const INR_CURRENCY_FORMATTER = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

const DEFAULT_CURRENCY = 'INR';
const CURRENCY_CODE_PATTERN = /^[A-Z]{3}$/;

const normalizeCurrencyCode = (value: string | null | undefined): string | null => {
  if (!value) {
    return null;
  }

  const normalizedValue = value.trim().toUpperCase();
  return CURRENCY_CODE_PATTERN.test(normalizedValue) ? normalizedValue : null;
};

const getStoredCurrencyCode = (): string | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    return normalizeCurrencyCode(window.localStorage.getItem(STORAGE_KEYS.CURRENCY));
  } catch {
    return null;
  }
};

const resolveDisplayCurrencyCode = (currency: string | null | undefined): string => {
  return getStoredCurrencyCode() ?? normalizeCurrencyCode(currency) ?? DEFAULT_CURRENCY;
};

const toPriceNumber = (value: string | null): number | null => {
  if (value === null) {
    return null;
  }

  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const getProductNumericPrice = (product: CatalogProduct): number | null => {
  if (product.type === 'variable') {
    const minRangePrice = toPriceNumber(product.priceRange?.min ?? null);
    if (minRangePrice !== null) {
      return minRangePrice;
    }
  }

  const preferredPrice = product.salePrice ?? product.price ?? product.regularPrice;

  return toPriceNumber(preferredPrice);
};

export const PRICE_ON_REQUEST = 'Price on request';

export const formatPriceLabel = (
  value: string | null,
  currency: string = DEFAULT_CURRENCY
): string => {
  const numericValue = toPriceNumber(value);
  if (numericValue === null) {
    return PRICE_ON_REQUEST;
  }

  const resolvedCurrency = resolveDisplayCurrencyCode(currency);

  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: resolvedCurrency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(numericValue);
  } catch {
    const fallbackCurrencyPrefix = resolvedCurrency === DEFAULT_CURRENCY ? 'Rs' : resolvedCurrency;
    return `${fallbackCurrencyPrefix} ${INR_CURRENCY_FORMATTER.format(numericValue)}`;
  }
};

export const getProductDisplayPrice = (
  product: CatalogProduct,
  currency: string = DEFAULT_CURRENCY
): string => {
  if (product.type === 'variable') {
    const rangeMin = product.priceRange?.min ?? null;
    const rangeMax = product.priceRange?.max ?? null;

    if (rangeMin && rangeMax) {
      const minNumeric = toPriceNumber(rangeMin);
      const maxNumeric = toPriceNumber(rangeMax);

      if (minNumeric !== null && maxNumeric !== null) {
        if (minNumeric === maxNumeric) {
          return formatPriceLabel(rangeMin, currency);
        }

        return `${formatPriceLabel(rangeMin, currency)} - ${formatPriceLabel(rangeMax, currency)}`;
      }
    }
  }

  const preferredPrice = product.salePrice ?? product.price ?? product.regularPrice;

  return toPriceNumber(preferredPrice)
    ? formatPriceLabel(preferredPrice, currency)
    : PRICE_ON_REQUEST;
};

export const getProductCutPrice = (
  product: CatalogProduct,
  currency: string = DEFAULT_CURRENCY
): string | undefined => {
  if (product.type === 'variable') {
    return undefined;
  }

  const displayPrice = product.salePrice ?? product.price ?? product.regularPrice;
  const cutPrice = product.regularPrice ?? product.price ?? product.salePrice;

  const displayNumeric = toPriceNumber(displayPrice);
  const cutNumeric = toPriceNumber(cutPrice);

  if (cutNumeric && displayNumeric && cutNumeric > displayNumeric) {
    return formatPriceLabel(cutPrice, currency);
  }

  return undefined;
};

export const getProductDiscountPercent = (product: CatalogProduct): number | undefined => {
  const displayPrice = product.salePrice ?? product.price ?? product.regularPrice;
  const cutPrice = product.regularPrice ?? product.price ?? product.salePrice;

  const displayNumeric = toPriceNumber(displayPrice);
  const cutNumeric = toPriceNumber(cutPrice);

  if (!cutNumeric || !displayNumeric || cutNumeric <= displayNumeric) {
    return undefined;
  }

  return Math.round(((cutNumeric - displayNumeric) / cutNumeric) * 100);
};

export const getProductRating = (product: CatalogProduct): number => {
  const parsedRating = Number.parseFloat(product.averageRating);
  if (!Number.isFinite(parsedRating)) {
    return 0;
  }

  return Math.max(0, Math.min(5, parsedRating));
};

export const getProductImageUrl = (product: CatalogProduct): string => {
  return product.primaryImage?.url ?? productPlaceholderImage;
};

export const isProductInStock = (stockStatus: string | null | undefined): boolean => {
  if (!stockStatus) {
    return true;
  }

  const normalizedStatus = stockStatus.trim().toLowerCase();
  return normalizedStatus === 'instock' || normalizedStatus === 'onbackorder';
};

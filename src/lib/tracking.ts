'use client';

// The only file that writes tracking events. Everything goes to window.dataLayer, where Tag
// Manager passes it on to Google Analytics, Google Ads and Facebook. dataLayer exists only when
// tracking is switched on (Settings > Events & Tracking in the admin), so nothing happens
// otherwise. The event and field names must match admin/public/gtm-container.json.
import { useEffect, useRef } from 'react';

import type { AddCartItemPayload, Cart, CartItem } from '@/types/cart.types';
import type {
  CatalogProduct,
  CatalogProductDetail,
  CatalogProductVariation,
} from '@/types/catalog.types';

import { rememberSale } from './waiting-sales.ts';

type TrackedItem = {
  /** The ID in the Google feed. Left out when the API gave none: a made-up one would match nothing. */
  item_id: string | undefined;
  item_name: string;
  price: number;
  quantity: number;
  item_brand?: string;
  item_category?: string;
  item_variant?: string;
  item_list_name?: string;
  index?: number;
};
type Ecommerce = { currency: string; value: number; items: TrackedItem[] } & Record<string, unknown>;

declare global {
  interface Window {
    dataLayer?: unknown[];
    google_tag_manager?: Record<string, unknown>;
  }
}

const emit = (event: string, ecommerce?: Ecommerce, extra: Record<string, unknown> = {}): void => {
  if (typeof window === 'undefined' || !window.dataLayer) return;
  // Tag Manager remembers old values, so clear them or they would leak into this event.
  window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push({
    event,
    event_id: undefined,
    user_data: undefined,
    search_term: undefined,
    method: undefined,
    ...(ecommerce ? { ecommerce } : {}),
    ...extra,
  });
};

const toNumber = (value: string | null | undefined): number => Number.parseFloat(value ?? '') || 0;

/** What the buyer pays, by the checkout's own rule: a sale price counts only while the sale is on. */
const payPrice = (p: {
  onSale: boolean;
  price: string | null;
  salePrice: string | null;
  regularPrice: string | null;
}): number => toNumber((p.onSale ? p.salePrice : null) ?? p.price ?? p.regularPrice);

const withValue = (
  items: TrackedItem[],
  currency: string,
  extra: Record<string, unknown> = {}
): Ecommerce => ({
  currency,
  value: Number(items.reduce((sum, item) => sum + item.price * item.quantity, 0).toFixed(2)),
  // Google Analytics reads item_id, Google Ads reads the last two.
  items: items.map((item) => ({ ...item, id: item.item_id, google_business_vertical: 'retail' })),
  ...extra,
});

const optionLabel = (attributes: { attributeName: string; value: string }[] | undefined) =>
  attributes?.map((attribute) => attribute.value).join(' / ') || undefined;

// ── Products ──────────────────────────────────────────────────────────────────────────────

/** Products seen in any reply, so a card or button only has to name its product id. */
const seen = new Map<number, { item: TrackedItem; currency: string }>();

const rememberProducts = (products: CatalogProduct[], currency: string): void => {
  for (const product of products) {
    seen.set(product.id, {
      currency,
      item: {
        item_id: product.feedId,
        item_name: product.name,
        price: toNumber(product.priceRange?.min) || payPrice(product),
        quantity: 1,
        item_category: product.categories[0]?.name,
      },
    });
  }
};

const productItem = (
  product: CatalogProductDetail,
  option: CatalogProductVariation | null | undefined
): TrackedItem => {
  return {
    item_id: (option ?? product).feedId,
    item_name: product.name,
    price: payPrice(option ?? product),
    quantity: 1,
    item_brand: product.brand?.name,
    item_category: product.categories[0]?.name,
    item_variant: optionLabel(option?.attributes),
  };
};

/** Once each time a product page opens, not again when the buyer looks through its options. */
export const useTrackProductView = (
  product: CatalogProductDetail | undefined,
  option: CatalogProductVariation | null | undefined
): void => {
  const sentFor = useRef<number | null>(null);
  useEffect(() => {
    if (!product || sentFor.current === product.id) return;
    sentFor.current = product.id;
    if (!seen.has(product.id)) {
      seen.set(product.id, { item: productItem(product, null), currency: product.currency });
    }
    emit('view_item', withValue([productItem(product, option)], product.currency));
  }, [product, option]);
};

/** Each product once per list, so loading more while scrolling reports only the new ones. */
export const useTrackProductList = (
  listName: string,
  productIds: (number | null | undefined)[]
): void => {
  const sent = useRef({ listName, ids: new Set<number>() });
  useEffect(() => {
    if (sent.current.listName !== listName) sent.current = { listName, ids: new Set() };
    const { ids } = sent.current;
    const items: TrackedItem[] = [];
    let currency = 'INR';
    productIds.forEach((id, index) => {
      const known = id ? seen.get(id) : undefined;
      if (!id || !known || ids.has(id)) return;
      ids.add(id);
      currency = known.currency;
      items.push({ ...known.item, item_list_name: listName, index });
    });
    if (items.length) {
      emit('view_item_list', withValue(items, currency, { item_list_name: listName }));
    }
  }, [listName, productIds]);
};

// ── Cart and checkout ─────────────────────────────────────────────────────────────────────

let lastCart: Cart | null = null;

const cartItem = (line: CartItem, quantity = line.quantity): TrackedItem => ({
  item_id: (line.variation ?? line.product).feedId,
  item_name: line.product.name,
  price: toNumber(line.price),
  quantity,
  item_variant: optionLabel(line.variation?.attributes),
});

export const trackCart = (
  event: 'view_cart' | 'begin_checkout' | 'add_shipping_info' | 'add_payment_info',
  lines: CartItem[],
  currency: string,
  extra?: { shipping_tier?: string; payment_type?: string }
): void => emit(event, withValue(lines.map((line) => cartItem(line)), currency, extra));

const trackCartChange = (added: TrackedItem[], removed: TrackedItem[], currency: string): void => {
  if (added.length) emit('add_to_cart', withValue(added, currency));
  if (removed.length) emit('remove_from_cart', withValue(removed, currency));
};

// ── Sales ─────────────────────────────────────────────────────────────────────────────────

/** Tells the shell that an order was placed or paid. The backend decides whether it is a sale. */
export const SALE_EVENT = 'etasi:sale';

const orderMayCount = (orderId: number): void => {
  if (!window.dataLayer) return;
  rememberSale(orderId);
  window.dispatchEvent(new Event(SALE_EVENT));
};

/** One sale, as POST /orders/:id/sale returns it. */
export type Sale = {
  ecommerce: Ecommerce;
  eventId: string;
  buyer: Record<string, string | undefined>;
  /** Our server told these already, so only the others may hear it from here. */
  alreadySent: { ga4: boolean; meta: boolean };
};

type ReadyEntry = { event?: string; tracking?: { ga4Id: string | null; metaPixelId: string | null } };

/**
 * `onSent` runs only when Tag Manager has really loaded and finished its tags, so it never runs for
 * a buyer who blocks it.
 * ponytail: a blocker that lets Tag Manager in but stops Analytics itself goes unnoticed; compare
 * the health box in the admin with Analytics if the numbers drift apart.
 */
export const trackPurchase = (sale: Sale, onSent: () => void): void => {
  const ids = (window.dataLayer as ReadyEntry[] | undefined)?.find(
    (entry) => entry.event === 'tracking_ready'
  )?.tracking;
  if (!window.dataLayer || !ids) return;
  const { ga4, meta } = sale.alreadySent;
  // A tag without its ID does not run, so take away the IDs of the services that know already.
  window.dataLayer.push({
    tracking: { ga4Id: ga4 ? null : ids.ga4Id, metaPixelId: meta ? null : ids.metaPixelId },
  });
  let isReported = false;
  emit('purchase', sale.ecommerce, {
    event_id: sale.eventId,
    user_data: sale.buyer,
    eventTimeout: 5000,
    eventCallback: () => {
      if (isReported || !window.google_tag_manager) return;
      isReported = true;
      onSent();
    },
  });
  window.dataLayer.push({ tracking: { ga4Id: ids.ga4Id, metaPixelId: ids.metaPixelId } });
};

// ── Everything the shop does through its API ──────────────────────────────────────────────

type ApiAction = {
  type?: unknown;
  payload?: unknown;
  meta?: { arg?: { endpointName?: string; originalArgs?: unknown } };
};

/** Called for every finished API call, so a new button that uses one needs no tracking code. */
export const trackApiAction = (action: unknown): void => {
  if (typeof window === 'undefined') return;
  const { type, payload, meta } = action as ApiAction;
  const endpoint = meta?.arg?.endpointName;
  if (typeof type !== 'string' || !endpoint) return;
  const args = meta?.arg?.originalArgs;

  if (type.endsWith('/rejected')) {
    if (endpoint === 'verifyPayment' || endpoint === 'initiatePayment') {
      emit('payment_failed', undefined, { method: (args as { gateway?: string }).gateway });
    }
    return;
  }
  if (!type.endsWith('/fulfilled')) return;

  const previous = lastCart;
  switch (endpoint) {
    case 'getProducts':
    case 'getBrandProducts': {
      const list = payload as { results: CatalogProduct[]; currency: string };
      rememberProducts(list.results, list.currency);
      return;
    }
    case 'getCategoryPage': {
      const { products } = payload as { products: { results: CatalogProduct[]; currency: string } };
      rememberProducts(products.results, products.currency);
      return;
    }
    case 'getCart':
    case 'removeCartCoupon':
      lastCart = payload as Cart;
      return;
    case 'addCartItem': {
      const cart = payload as Cart;
      lastCart = cart;
      const added = args as AddCartItemPayload;
      const line = cart.items.find(
        (item) =>
          item.productId === added.productId && item.variationId === (added.variationId ?? null)
      );
      if (line) trackCartChange([cartItem(line, added.quantity ?? 1)], [], cart.currency);
      return;
    }
    case 'updateCartItem': {
      const cart = payload as Cart;
      lastCart = cart;
      const { itemId } = args as { itemId: number };
      const before = previous?.items.find((item) => item.id === itemId);
      const after = cart.items.find((item) => item.id === itemId);
      const change = before && after ? after.quantity - before.quantity : 0;
      if (after && change > 0) trackCartChange([cartItem(after, change)], [], cart.currency);
      if (after && change < 0) trackCartChange([], [cartItem(after, -change)], cart.currency);
      return;
    }
    case 'removeCartItem': {
      lastCart = payload as Cart;
      const { itemId } = args as { itemId: number };
      const line = previous?.items.find((item) => item.id === itemId);
      if (previous && line) trackCartChange([], [cartItem(line)], previous.currency);
      return;
    }
    case 'clearCart':
      lastCart = payload as Cart;
      if (previous) {
        trackCartChange([], previous.items.map((line) => cartItem(line)), previous.currency);
      }
      return;
    case 'applyCartCoupon': {
      const cart = payload as Cart;
      lastCart = cart;
      const items = cart.items.map((line) => cartItem(line));
      emit('apply_coupon', withValue(items, cart.currency, { coupon: cart.coupon?.code }));
      return;
    }
    case 'toggleWishlist': {
      const known = seen.get((args as { productId: number }).productId);
      if ((payload as { wishlisted: boolean }).wishlisted && known) {
        emit('add_to_wishlist', withValue([known.item], known.currency));
      }
      return;
    }
    case 'verifyPayment':
      if (!(payload as { success: boolean }).success) {
        emit('payment_failed', undefined, { method: (args as { gateway: string }).gateway });
        return;
      }
      orderMayCount((payload as { orderId: number }).orderId);
      return;
    case 'placeOrder':
      orderMayCount((payload as { id: number }).id);
      return;
    case 'login':
      emit('login', undefined, { method: (args as { loginMode?: string }).loginMode });
      return;
    case 'register':
      emit('sign_up', undefined, { method: 'form' });
      return;
    case 'createSupportTicket':
    case 'createGuestSupportTicket':
      emit('generate_lead', undefined, { method: 'support' });
      return;
    case 'subscribeNewsletter':
      emit('newsletter_signup');
      return;
  }
};

// ── Clicks and search ─────────────────────────────────────────────────────────────────────

/** Product cards and contact links, from one listener for the whole page. */
export const trackClick = (event: MouseEvent): void => {
  const target = event.target instanceof Element ? event.target : null;
  const link = target?.closest('a[href], [data-open-product]');
  if (!link) return;
  const href = link.getAttribute('href') ?? '';

  if (/^tel:/i.test(href)) return emit('contact', undefined, { method: 'phone' });
  // Only links to a number; without one it is a share button.
  if (/wa\.me\/\d|whatsapp\.com\/send\/?\?phone=/i.test(href)) {
    return emit('contact', undefined, { method: 'whatsapp' });
  }
  // "mailto:?subject=" is the share button, not a message to us.
  if (/^mailto:[^?]/i.test(href)) return emit('contact', undefined, { method: 'email' });

  const card = link.closest<HTMLElement>('[data-product-id]');
  const known = card && seen.get(Number(card.dataset.productId));
  if (!known) return;
  const listName = card.closest<HTMLElement>('[data-product-list]')?.dataset.productList;
  const item = { ...known.item, ...(listName ? { item_list_name: listName } : {}) };
  emit(
    'select_item',
    withValue([item], known.currency, listName ? { item_list_name: listName } : {})
  );
};

export const trackSearch = (words: string): void =>
  emit('search', undefined, { search_term: words.toLowerCase() });

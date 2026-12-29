// Checks which events the shop sends for what a buyer does. Run: node src/lib/tracking.check.mjs
import assert from 'node:assert/strict';

import { trackApiAction, trackCart, trackPurchase } from './tracking.ts';
import { readVisitSource, rememberVisit } from './visit-source.ts';
import { forgetSale, readWaitingSales } from './waiting-sales.ts';

const stored = new Map();
globalThis.localStorage = {
  getItem: (key) => stored.get(key) ?? null,
  setItem: (key, value) => stored.set(key, value),
};
globalThis.window = { dataLayer: [], dispatchEvent: () => true };
const did = (endpointName, originalArgs, payload, result = 'fulfilled') => {
  window.dataLayer.length = 0;
  trackApiAction({ type: `api/x/${result}`, payload, meta: { arg: { endpointName, originalArgs } } });
  return window.dataLayer.filter((entry) => entry.event);
};

const line = (id, quantity, extra = {}) => ({
  id, productId: id * 10, variationId: null, quantity, price: '100.50',
  product: { id: id * 10, feedId: `woocommerce_gpf_${id}`, name: `Product ${id}` }, variation: null, ...extra,
});
const cart = (...items) => ({ items, currency: 'INR', coupon: null });
const option = line(2, 1, {
  variationId: 7,
  variation: { id: 7, feedId: 'pp_v7', attributes: [{ attributeName: 'Colour', value: 'Black' }] },
});

// Opening the cart is not a cart change.
assert.deepEqual(did('getCart', undefined, cart(line(1, 1))), []);

// Adding 2 to the 1 already there reports 2, not the 3 now in the cart.
let [sent, ...rest] = did('addCartItem', { productId: 10, quantity: 2 }, cart(line(1, 3)));
assert.equal(rest.length, 0);
assert.equal(sent.event, 'add_to_cart');
assert.equal(sent.ecommerce.value, 201);
assert.equal(sent.ecommerce.items[0].quantity, 2);
assert.equal(sent.ecommerce.items[0].item_id, 'woocommerce_gpf_1');
assert.equal(sent.ecommerce.items[0].id, 'woocommerce_gpf_1');

// An option is sent with the option's own ID.
[sent] = did('addCartItem', { productId: 20, variationId: 7 }, cart(line(1, 3), option));
assert.equal(sent.ecommerce.items[0].item_id, 'pp_v7');
assert.equal(sent.ecommerce.items[0].item_variant, 'Black');

// Quantity up, down and unchanged.
[sent] = did('updateCartItem', { itemId: 1, quantity: 5 }, cart(line(1, 5), option));
assert.deepEqual([sent.event, sent.ecommerce.items[0].quantity], ['add_to_cart', 2]);
[sent] = did('updateCartItem', { itemId: 1, quantity: 4 }, cart(line(1, 4), option));
assert.deepEqual([sent.event, sent.ecommerce.items[0].quantity], ['remove_from_cart', 1]);
assert.deepEqual(did('updateCartItem', { itemId: 1, quantity: 4 }, cart(line(1, 4), option)), []);

// Removing one line, then emptying the cart.
[sent] = did('removeCartItem', { itemId: 1 }, cart(option));
assert.deepEqual([sent.event, sent.ecommerce.value], ['remove_from_cart', 402]);
[sent] = did('clearCart', undefined, cart());
assert.equal(sent.ecommerce.items[0].item_id, 'pp_v7');

// A failed request changes nothing, but a failed payment is reported.
assert.deepEqual(did('addCartItem', { productId: 10 }, undefined, 'rejected'), []);
assert.deepEqual(did('addCartItem', { productId: 10 }, undefined, 'pending'), []);
assert.equal(did('verifyPayment', { gateway: 'razorpay' }, undefined, 'rejected')[0].method, 'razorpay');
assert.equal(did('verifyPayment', { gateway: 'phonepe' }, { success: false })[0].event, 'payment_failed');
assert.deepEqual(did('verifyPayment', { gateway: 'phonepe' }, { success: true }), []);

// Wishlist: adding is reported, removing is not. The price is what the checkout charges.
const product = {
  id: 10, feedId: 'woocommerce_gpf_1', name: 'P', categories: [{ name: 'Toner' }], priceRange: null,
  onSale: false, price: '11899.00', salePrice: '13899.00', regularPrice: '16190.00',
};
did('getProducts', {}, { results: [product], currency: 'INR' });
[sent] = did('toggleWishlist', { productId: 10 }, { wishlisted: true });
assert.deepEqual([sent.event, sent.ecommerce.value], ['add_to_wishlist', 11899]);
assert.deepEqual(did('toggleWishlist', { productId: 10 }, { wishlisted: false }), []);

[sent] = did('applyCartCoupon', { code: 'save' }, { ...cart(line(1, 1)), coupon: { code: 'SAVE' } });
assert.deepEqual([sent.event, sent.ecommerce.coupon], ['apply_coupon', 'SAVE']);
assert.deepEqual(did('login', { loginMode: 'google' }, {})[0].method, 'google');

// An order that was placed, or paid later, is remembered until the backend says it is done.
forgetSale(1);
stored.clear();
assert.deepEqual(did('placeOrder', {}, { id: 41 }), []);
assert.deepEqual(did('placeOrder', {}, undefined, 'rejected'), []);
did('verifyPayment', { gateway: 'razorpay' }, { success: true, orderId: 42 });
did('verifyPayment', { gateway: 'razorpay' }, { success: false, orderId: 43 });
assert.deepEqual(readWaitingSales(), [41, 42]);
forgetSale(41);
assert.deepEqual(readWaitingSales(), [42]);

// A sale: one event, confirmed once, and only when Tag Manager is there.
const ids = { ga4Id: 'G-1', adsId: '2', metaPixelId: '3' };
const sale = {
  ecommerce: { transaction_id: 'PP-1', value: 118, currency: 'INR', items: [] },
  eventId: 'purchase-PP-1', buyer: { meta_phone: 'x' }, alreadySent: { ga4: false, meta: false },
};
const report = (alreadySent) => {
  window.dataLayer = [{ event: 'tracking_ready', tracking: ids }];
  let confirmed = 0;
  trackPurchase({ ...sale, alreadySent }, () => (confirmed += 1));
  const entries = window.dataLayer.slice(1);
  const purchase = entries.find((entry) => entry.event === 'purchase');
  return { before: entries[0].tracking, after: entries.at(-1).tracking, purchase, confirmed: () => confirmed };
};
let sent1 = report({ ga4: false, meta: false });
assert.deepEqual(sent1.before, { ga4Id: 'G-1', metaPixelId: '3' });
assert.deepEqual([sent1.purchase.event_id, sent1.purchase.ecommerce.value], ['purchase-PP-1', 118]);
sent1.purchase.eventCallback();
assert.equal(sent1.confirmed(), 0, 'Tag Manager was blocked');
window.google_tag_manager = {};
sent1.purchase.eventCallback();
sent1.purchase.eventCallback();
assert.equal(sent1.confirmed(), 1);
// Our server told Analytics and Facebook already: only Google Ads may hear it, then all is as before.
sent1 = report({ ga4: true, meta: true });
assert.deepEqual(sent1.before, { ga4Id: null, metaPixelId: null });
assert.deepEqual(sent1.after, { ga4Id: 'G-1', metaPixelId: '3' });
// No tracking script on the page: nothing is sent and nothing confirmed.
window.dataLayer = [];
trackPurchase(sale, () => assert.fail());
assert.equal(window.dataLayer.length, 0);

// Where the buyer came from.
const visit = (href, referrer = '', cookies = '') => {
  window.location = new URL(href);
  globalThis.document = { referrer, cookie: cookies };
  rememberVisit();
  return readVisitSource();
};
const SHOP = 'https://printerpoint.co.in';
stored.clear();
assert.equal(visit(`${SHOP}/shop/`).landingPage, '/shop/');
let from = visit(`${SHOP}/product/a/?gclid=G1&utm_campaign=diwali`, 'https://www.google.com/');
assert.deepEqual([from.gclid, from.utmCampaign, from.referrer, from.landingPage], ['G1', 'diwali', 'www.google.com', '/product/a/']);
// Coming back directly, from ourselves, from a payment or from Google sign-in keeps the ad.
assert.equal(visit(`${SHOP}/`).gclid, 'G1');
assert.equal(visit(`${SHOP}/`, `${SHOP}/shop/`).gclid, 'G1');
assert.equal(visit(`${SHOP}/`, 'https://admin.printerpoint.co.in/').gclid, 'G1');
assert.equal(visit(`${SHOP}/payment/callback/?order_id=1`, 'https://payments.cashfree.com/').gclid, 'G1');
assert.equal(visit(`${SHOP}/profile/`, 'https://accounts.google.com/').gclid, 'G1');
// A new source replaces the old one completely.
from = visit(`${SHOP}/?fbclid=F1`, 'https://l.facebook.com/');
assert.deepEqual([from.gclid, from.fbclid], [undefined, 'F1']);
assert.match(from.fbc, /^fb\.1\.\d+\.F1$/);
// After 90 days it is forgotten.
const old = JSON.parse(stored.get('etasi:visit-source'));
stored.set('etasi:visit-source', JSON.stringify({ ...old, at: Date.now() - 91 * 864e5 }));
assert.equal(readVisitSource().fbclid, undefined);
for (const session of ['_ga_ABC1=GS1.1.1798000000.1.0.0', '_ga_ABC1=GS2.1.s1798000000$o1$g0']) {
  from = visit(`${SHOP}/`, '', `a=b; _ga=GA1.1.111.222; ${session}; _fbp=fb.1.2.3`);
  assert.deepEqual([from.gaClientId, from.gaSessionId, from.fbp], ['111.222', '1798000000', 'fb.1.2.3']);
}
// Storage switched off must not stop an order.
globalThis.localStorage = { getItem() { throw new Error('off'); }, setItem() { throw new Error('off'); } };
rememberVisit();
assert.equal(readVisitSource(), undefined);
globalThis.window.dataLayer = [{ event: 'x' }];
did('placeOrder', {}, { id: 44 });
did('login', { loginMode: 'google' }, {});

// Old values must not leak into the next event.
assert.ok('ecommerce' in window.dataLayer[0] && window.dataLayer[0].ecommerce === null);

// Tracking off: nothing is written and nothing breaks.
delete window.dataLayer;
trackCart('view_cart', [line(1, 1)], 'INR');
assert.equal(window.dataLayer, undefined);
console.log('tracking ok');

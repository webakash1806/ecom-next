// Checks which events the shop sends for what a buyer does. Run: node src/lib/tracking.check.mjs
import assert from 'node:assert/strict';

import { trackApiAction, trackCart } from './tracking.ts';

globalThis.window = { dataLayer: [] };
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

// Old values must not leak into the next event.
assert.ok('ecommerce' in window.dataLayer[0] && window.dataLayer[0].ecommerce === null);

// Tracking off: nothing is written and nothing breaks.
delete window.dataLayer;
trackCart('view_cart', [line(1, 1)], 'INR');
assert.equal(window.dataLayer, undefined);
console.log('tracking ok');

import {
  type AddCartItemPayload,
  type ApplyCartCouponPayload,
  type RemoveCartItemPayload,
  type UpdateCartItemPayload,
  cartSchema,
} from '@/types/cart.types';
import {
  type CartQuotePayload,
  cartQuotePayloadSchema,
  cartQuoteSchema,
} from '@/types/quote.types';

import type { BaseQueryConfig } from './base.query';

const CART_BASE_PATH = '/cart';

export const buildGetCartRequest = (paymentMethod?: string): BaseQueryConfig => {
  return {
    url: CART_BASE_PATH,
    method: 'GET',
    ...(paymentMethod ? { params: { paymentMethod } } : {}),
    responseLabel: 'cart response',
  };
};

export const buildAddCartItemRequest = (payload: AddCartItemPayload): BaseQueryConfig => {
  return {
    url: `${CART_BASE_PATH}/items`,
    method: 'POST',
    data: {
      productId: payload.productId,
      quantity: payload.quantity ?? 1,
      ...(payload.variationId ? { variationId: payload.variationId } : {}),
    },
    schema: cartSchema,
    responseLabel: 'add cart item response',
  };
};

export const buildUpdateCartItemRequest = (payload: UpdateCartItemPayload): BaseQueryConfig => {
  return {
    url: `${CART_BASE_PATH}/items/${payload.itemId}`,
    method: 'PUT',
    data: {
      quantity: payload.quantity,
    },
    schema: cartSchema,
    responseLabel: 'update cart item response',
  };
};

export const buildRemoveCartItemRequest = (payload: RemoveCartItemPayload): BaseQueryConfig => {
  return {
    url: `${CART_BASE_PATH}/items/${payload.itemId}`,
    method: 'DELETE',
    schema: cartSchema,
    responseLabel: 'remove cart item response',
  };
};

export const buildClearCartRequest = (): BaseQueryConfig => {
  return {
    url: CART_BASE_PATH,
    method: 'DELETE',
    schema: cartSchema,
    responseLabel: 'clear cart response',
  };
};

export const buildApplyCartCouponRequest = (payload: ApplyCartCouponPayload): BaseQueryConfig => {
  return {
    url: `${CART_BASE_PATH}/coupon`,
    method: 'POST',
    data: {
      code: payload.code,
    },
    responseLabel: 'apply cart coupon response',
  };
};

export const buildRemoveCartCouponRequest = (): BaseQueryConfig => {
  return {
    url: `${CART_BASE_PATH}/coupon`,
    method: 'DELETE',
    responseLabel: 'remove cart coupon response',
  };
};

/**
 * Authoritative price quote for a checkout in progress. Called whenever anything that
 * can move the price changes: item selection, address, shipping option, payment method
 * or coupon. Its response is rendered verbatim - the client computes no totals itself.
 */
export const buildQuoteCartRequest = (payload: CartQuotePayload): BaseQueryConfig => {
  return {
    url: `${CART_BASE_PATH}/quote`,
    method: 'POST',
    data: cartQuotePayloadSchema.parse(payload),
    schema: cartQuoteSchema,
    responseLabel: 'cart quote response',
  };
};

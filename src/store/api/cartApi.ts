import {
  buildAddCartItemRequest,
  buildApplyCartCouponRequest,
  buildClearCartRequest,
  buildGetCartRequest,
  buildQuoteCartRequest,
  buildRemoveCartCouponRequest,
  buildRemoveCartItemRequest,
  buildUpdateCartItemRequest,
} from '@/api/cart.api';
import type {
  AddCartItemPayload,
  ApplyCartCouponPayload,
  Cart,
  RemoveCartItemPayload,
  UpdateCartItemPayload,
} from '@/types/cart.types';
import type { CartQuote, CartQuotePayload } from '@/types/quote.types';

import { appApi } from './appApi';

type GetCartQueryArg =
  | {
      currencyKey: string;
      paymentMethod?: string;
    }
  | string
  | void;

export const cartApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getCart: builder.query<Cart, GetCartQueryArg>({
      query: (arg) => {
        const paymentMethod =
          arg && typeof arg === 'object' && 'paymentMethod' in arg ? arg.paymentMethod : undefined;
        return buildGetCartRequest(paymentMethod);
      },
      providesTags: ['Cart'],
    }),
    // A mutation rather than a query: it is inherently request/response against
    // volatile inputs and must never be served from cache.
    quoteCart: builder.mutation<CartQuote, CartQuotePayload>({
      query: buildQuoteCartRequest,
    }),
    addCartItem: builder.mutation<Cart, AddCartItemPayload>({
      query: buildAddCartItemRequest,
      invalidatesTags: ['Cart'],
    }),
    updateCartItem: builder.mutation<Cart, UpdateCartItemPayload>({
      query: buildUpdateCartItemRequest,
      invalidatesTags: ['Cart'],
    }),
    removeCartItem: builder.mutation<Cart, RemoveCartItemPayload>({
      query: buildRemoveCartItemRequest,
      invalidatesTags: ['Cart'],
    }),
    clearCart: builder.mutation<Cart, void>({
      query: () => buildClearCartRequest(),
      invalidatesTags: ['Cart'],
    }),
    applyCartCoupon: builder.mutation<Cart, ApplyCartCouponPayload>({
      query: buildApplyCartCouponRequest,
      invalidatesTags: ['Cart'],
    }),
    removeCartCoupon: builder.mutation<Cart, void>({
      query: () => buildRemoveCartCouponRequest(),
      invalidatesTags: ['Cart'],
    }),
  }),
});

export const {
  useAddCartItemMutation,
  useApplyCartCouponMutation,
  useClearCartMutation,
  useGetCartQuery,
  useQuoteCartMutation,
  useRemoveCartCouponMutation,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} = cartApi;

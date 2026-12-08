import { buildGetWishlistRequest, buildToggleWishlistRequest } from '@/api/wishlist.api';
import type {
  ToggleWishlistPayload,
  WishlistQueryParams,
  WishlistResponse,
  WishlistToggleResult,
} from '@/types/wishlist.types';

import { appApi } from './appApi';

export const wishlistApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getWishlist: builder.query<WishlistResponse, WishlistQueryParams | void>({
      query: (params) => buildGetWishlistRequest(params ?? {}),
      providesTags: (result) =>
        result
          ? [
              'Wishlist',
              ...result.results.map((item) => ({
                type: 'Wishlist' as const,
                id: `product-${item.productId}`,
              })),
            ]
          : ['Wishlist'],
    }),
    toggleWishlist: builder.mutation<WishlistToggleResult, ToggleWishlistPayload>({
      query: buildToggleWishlistRequest,
      invalidatesTags: (_result, _error, payload) => [
        'Wishlist',
        { type: 'Wishlist', id: `product-${payload.productId}` },
      ],
    }),
  }),
});

export const { useGetWishlistQuery, useToggleWishlistMutation } = wishlistApi;

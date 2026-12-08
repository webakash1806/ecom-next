import { buildQueryParams } from '@/helpers/api.helpers';
import type { ToggleWishlistPayload, WishlistQueryParams } from '@/types/wishlist.types';
import { wishlistResponseSchema, wishlistToggleResultSchema } from '@/types/wishlist.types';

import type { BaseQueryConfig } from './base.query';

const WISHLIST_BASE_PATH = '/wishlist';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

export const buildGetWishlistRequest = (params: WishlistQueryParams = {}): BaseQueryConfig => {
  const { page = DEFAULT_PAGE, limit = DEFAULT_LIMIT } = params;

  return {
    url: WISHLIST_BASE_PATH,
    method: 'GET',
    params: buildQueryParams({
      page,
      limit,
    }),
    schema: wishlistResponseSchema,
    responseLabel: 'wishlist response',
  };
};

export const buildToggleWishlistRequest = (payload: ToggleWishlistPayload): BaseQueryConfig => {
  return {
    url: `${WISHLIST_BASE_PATH}/toggle`,
    method: 'POST',
    data: {
      productId: payload.productId,
    },
    schema: wishlistToggleResultSchema,
    responseLabel: 'toggle wishlist response',
  };
};

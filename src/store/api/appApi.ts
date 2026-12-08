import { createApi } from '@reduxjs/toolkit/query/react';

import { baseQuery } from '@/api/base.query';

export const appApi = createApi({
  reducerPath: 'api',
  baseQuery,
  tagTypes: [
    'Auth',
    'Address',
    'Catalog',
    'Cart',
    'Orders',
    'Payments',
    'Settings',
    'Support',
    'ProductQuestions',
    'Wishlist',
    'Newsletter',
  ],
  endpoints: () => ({}),
});

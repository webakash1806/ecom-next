import {
  type UpdateMyAddressRequestArg,
  buildCreateMyAddressRequest,
  buildDeleteMyAddressRequest,
  buildGetMyAddressesRequest,
  buildUpdateMyAddressRequest,
} from '@/api/address.api';
import type { AddressPayload, BackendUserAddress, UserAddress } from '@/types/address.types';
import { toUserAddress } from '@/types/address.types';

import { appApi } from './appApi';

export const addressApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getMyAddresses: builder.query<UserAddress[], void>({
      query: () => buildGetMyAddressesRequest(),
      transformResponse: (response: BackendUserAddress[]) => response.map(toUserAddress),
      providesTags: (result) =>
        result
          ? [
              ...result.map((address) => ({ type: 'Address' as const, id: address.id })),
              { type: 'Address' as const, id: 'LIST' },
            ]
          : [{ type: 'Address' as const, id: 'LIST' }],
    }),
    createMyAddress: builder.mutation<UserAddress, AddressPayload>({
      query: buildCreateMyAddressRequest,
      transformResponse: (response: BackendUserAddress) => toUserAddress(response),
      invalidatesTags: [{ type: 'Address', id: 'LIST' }],
    }),
    updateMyAddress: builder.mutation<UserAddress, UpdateMyAddressRequestArg>({
      query: buildUpdateMyAddressRequest,
      transformResponse: (response: BackendUserAddress) => toUserAddress(response),
      invalidatesTags: (_, __, { addressId }) => [
        { type: 'Address', id: addressId },
        { type: 'Address', id: 'LIST' },
      ],
    }),
    deleteMyAddress: builder.mutation<UserAddress, number>({
      query: buildDeleteMyAddressRequest,
      transformResponse: (response: BackendUserAddress) => toUserAddress(response),
      invalidatesTags: (_, __, addressId) => [
        { type: 'Address', id: addressId },
        { type: 'Address', id: 'LIST' },
      ],
    }),
  }),
});

export const {
  useCreateMyAddressMutation,
  useDeleteMyAddressMutation,
  useGetMyAddressesQuery,
  useUpdateMyAddressMutation,
} = addressApi;

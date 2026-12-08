import {
  type UpdateMyDetailsPayload,
  buildDeleteMyDetailsRequest,
  buildUpdateMyDetailsRequest,
} from '@/api/user.api';
import { clearAuthSession, setAuthenticatedUser } from '@/helpers/auth.helpers';
import { clearUser, setUser } from '@/store/slices/authSlice';
import type { AuthUser } from '@/types/auth.types';

import { appApi } from './appApi';

export const userApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    updateMyDetails: builder.mutation<AuthUser, UpdateMyDetailsPayload>({
      query: buildUpdateMyDetailsRequest,
      invalidatesTags: ['Auth'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(({ data }) => {
            setAuthenticatedUser(data);
            dispatch(setUser(data));
          })
          .catch(() => undefined);
      },
    }),
    deleteMyDetails: builder.mutation<void, void>({
      query: () => buildDeleteMyDetailsRequest(),
      invalidatesTags: ['Auth', 'Address'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(() => {
            clearAuthSession();
            dispatch(clearUser());
          })
          .catch(() => undefined);
      },
    }),
  }),
});

export const { useDeleteMyDetailsMutation, useUpdateMyDetailsMutation } = userApi;

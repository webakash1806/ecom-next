import {
  type ChangeEmailPayload,
  type ChangePhonePayload,
  type ResetPasswordRequestArg,
  type VerifyChangeEmailPayload,
  type VerifyChangePhonePayload,
  buildCurrentUserRequest,
  buildForgotPasswordRequest,
  buildLoginRequest,
  buildLogoutRequest,
  buildRegisterRequest,
  buildResendEmailVerificationOtpRequest,
  buildResendPhoneVerificationOtpRequest,
  buildResetPasswordRequest,
  buildSendChangeEmailOtpRequest,
  buildSendChangePhoneOtpRequest,
  buildSendLoginOtpRequest,
  buildVerifyChangeEmailRequest,
  buildVerifyChangePhoneRequest,
  buildVerifyEmailOtpRequest,
  buildVerifyPhoneOtpRequest,
} from '@/api/auth.api';
import { clearAuthSession, getAuthenticatedUser, setAuthenticatedUser } from '@/helpers/auth.helpers';
import { getApiErrorStatus, getAuthVerificationRequirement } from '@/helpers/error.helpers';
import type { ApiMessageResponse } from '@/schemas/api-response.schema';
import type {
  ForgotPasswordSchema,
  LoginSchema,
  RegisterSchema,
  SendOtpSchema,
} from '@/schemas/auth.schema';
import { clearUser, setUser } from '@/store/slices/authSlice';
import type { AuthSessionResponse, AuthUser } from '@/types/auth.types';

import { appApi } from './appApi';

const applyUserSession = (dispatch: (action: unknown) => void, user: AuthUser) => {
  setAuthenticatedUser(user);
  dispatch(setUser(user));
};

const clearUserSession = (dispatch: (action: unknown) => void) => {
  clearAuthSession();
  dispatch(clearUser());
};

export const authApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getCurrentUser: builder.query<AuthUser, void>({
      query: () => buildCurrentUserRequest(),
      providesTags: ['Auth'],
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          applyUserSession(dispatch, data);
        } catch (error) {
          const status = getApiErrorStatus(error);
          const requirement = getAuthVerificationRequirement(error);

          if (requirement) {
            // The cached user may still say "verified". Correct it, or /auth trusts the stale
            // flag and bounces back to the protected page, which redirects here again forever.
            const cachedUser = getAuthenticatedUser();
            if (cachedUser) {
              applyUserSession(dispatch, {
                ...cachedUser,
                [requirement === 'email' ? 'isEmailVerified' : 'isPhoneVerified']: false,
              });
            }
            return;
          }

          if (status === 401 || status === 403) {
            clearUserSession(dispatch);
          }
        }
      },
    }),
    login: builder.mutation<AuthSessionResponse, LoginSchema>({
      query: buildLoginRequest,
      invalidatesTags: ['Auth'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(({ data }) => {
            applyUserSession(dispatch, data.user);
          })
          .catch(() => undefined);
      },
    }),
    register: builder.mutation<AuthSessionResponse, RegisterSchema>({
      query: buildRegisterRequest,
      invalidatesTags: ['Auth'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(({ data }) => {
            applyUserSession(dispatch, data.user);
          })
          .catch(() => undefined);
      },
    }),
    sendLoginOtp: builder.mutation<ApiMessageResponse, SendOtpSchema>({
      query: buildSendLoginOtpRequest,
    }),
    forgotPassword: builder.mutation<ApiMessageResponse, ForgotPasswordSchema>({
      query: buildForgotPasswordRequest,
    }),
    resetPassword: builder.mutation<ApiMessageResponse, ResetPasswordRequestArg>({
      query: buildResetPasswordRequest,
    }),
    resendEmailVerificationOtp: builder.mutation<ApiMessageResponse, void>({
      query: () => buildResendEmailVerificationOtpRequest(),
    }),
    resendPhoneVerificationOtp: builder.mutation<ApiMessageResponse, void>({
      query: () => buildResendPhoneVerificationOtpRequest(),
    }),
    verifyEmailOtp: builder.mutation<ApiMessageResponse, number>({
      query: buildVerifyEmailOtpRequest,
      invalidatesTags: ['Auth'],
    }),
    verifyPhoneOtp: builder.mutation<ApiMessageResponse, number>({
      query: buildVerifyPhoneOtpRequest,
      invalidatesTags: ['Auth'],
    }),
    sendChangeEmailOtp: builder.mutation<ApiMessageResponse, ChangeEmailPayload>({
      query: buildSendChangeEmailOtpRequest,
    }),
    verifyChangeEmail: builder.mutation<AuthSessionResponse, VerifyChangeEmailPayload>({
      query: buildVerifyChangeEmailRequest,
      invalidatesTags: ['Auth'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(({ data }) => {
            applyUserSession(dispatch, data.user);
          })
          .catch(() => undefined);
      },
    }),
    sendChangePhoneOtp: builder.mutation<ApiMessageResponse, ChangePhonePayload>({
      query: buildSendChangePhoneOtpRequest,
    }),
    verifyChangePhone: builder.mutation<AuthSessionResponse, VerifyChangePhonePayload>({
      query: buildVerifyChangePhoneRequest,
      invalidatesTags: ['Auth'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(({ data }) => {
            applyUserSession(dispatch, data.user);
          })
          .catch(() => undefined);
      },
    }),
    logout: builder.mutation<ApiMessageResponse, void>({
      query: () => buildLogoutRequest(),
      invalidatesTags: ['Auth'],
      onQueryStarted(_, { dispatch, queryFulfilled }) {
        void queryFulfilled
          .then(() => {
            clearUserSession(dispatch);
          })
          .catch(() => undefined);
      },
    }),
  }),
});

export const {
  useForgotPasswordMutation,
  useGetCurrentUserQuery,
  useLoginMutation,
  useLogoutMutation,
  useRegisterMutation,
  useResendEmailVerificationOtpMutation,
  useResendPhoneVerificationOtpMutation,
  useResetPasswordMutation,
  useSendChangeEmailOtpMutation,
  useSendChangePhoneOtpMutation,
  useSendLoginOtpMutation,
  useVerifyChangeEmailMutation,
  useVerifyChangePhoneMutation,
  useVerifyEmailOtpMutation,
  useVerifyPhoneOtpMutation,
} = authApi;

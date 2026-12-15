'use client';

// Which sign-in methods the admin has switched on, the default one, and the social
// providers' public client IDs - from GET /auth/methods, so an admin change reaches the
// storefront without a rebuild. Until that answers (or if it fails) the form behaves as it
// always did: every method shown, social IDs from the build-time env. The server refuses a
// switched-off method either way, so the fallback can only ever show too much, never too little.
import { z } from 'zod';

import { env } from '@/config/env';
import { appApi } from '@/store/api/appApi';

const METHOD_KEYS = [
  'email_password',
  'phone_password',
  'email_otp',
  'phone_otp',
  'google',
  'apple',
  'facebook',
] as const;
export type LoginMethod = (typeof METHOD_KEYS)[number];

const socialSchema = z
  .object({ clientId: z.string().optional(), redirectUri: z.string().optional() })
  .nullable();

const loginMethodsSchema = z.object({
  methods: z.object(
    Object.fromEntries(METHOD_KEYS.map((k) => [k, z.boolean()])) as Record<
      LoginMethod,
      z.ZodBoolean
    >
  ),
  defaultMethod: z.enum(['email_password', 'phone_password', 'email_otp', 'phone_otp']).nullable(),
  google: socialSchema,
  apple: socialSchema,
  facebook: socialSchema,
});

type LoginMethodsResponse = z.infer<typeof loginMethodsSchema>;

const loginMethodsApi = appApi.injectEndpoints({
  endpoints: (builder) => ({
    getLoginMethods: builder.query<LoginMethodsResponse, void>({
      query: () => ({
        url: '/auth/methods',
        method: 'GET',
        schema: loginMethodsSchema,
        responseLabel: 'sign-in methods',
      }),
      keepUnusedDataFor: 60,
    }),
  }),
});

export const useLoginMethods = () => {
  const { data } = loginMethodsApi.useGetLoginMethodsQuery();

  if (!data) {
    return {
      isLoaded: false,
      methods: Object.fromEntries(METHOD_KEYS.map((k) => [k, true])) as Record<
        LoginMethod,
        boolean
      >,
      defaultMethod: 'email_password' as const,
      google: { clientId: env.VITE_GOOGLE_CLIENT_ID },
      apple: { clientId: env.VITE_APPLE_CLIENT_ID, redirectUri: env.VITE_APPLE_REDIRECT_URI },
      facebook: { clientId: env.VITE_FACEBOOK_APP_ID, redirectUri: env.VITE_FACEBOOK_REDIRECT_URI },
    };
  }

  // A provider the admin switched off comes back null: no ID, so its button stays hidden.
  return {
    isLoaded: true,
    methods: data.methods,
    defaultMethod: data.defaultMethod ?? 'email_password',
    google: { clientId: data.google?.clientId },
    apple: { clientId: data.apple?.clientId, redirectUri: data.apple?.redirectUri },
    facebook: { clientId: data.facebook?.clientId, redirectUri: data.facebook?.redirectUri },
  };
};

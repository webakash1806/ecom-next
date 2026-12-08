import { z } from 'zod';

const envSchema = z.object({
  VITE_API_BASE_URL: z.string().url().optional(),
  VITE_API_URL: z.string().url().optional(),
  VITE_API_KEY: z.string().min(1).optional(),
  VITE_GOOGLE_CLIENT_ID: z.string().optional(),
  VITE_APPLE_CLIENT_ID: z.string().optional(),
  VITE_APPLE_REDIRECT_URI: z.string().url().optional(),
  VITE_FACEBOOK_APP_ID: z.string().optional(),
  VITE_FACEBOOK_REDIRECT_URI: z.string().url().optional(),
  VITE_APP_NAME: z.string().default('Etasi'),
  VITE_APP_ENV: z.enum(['development', 'staging', 'production']).default('development'),
  VITE_ENABLE_ANALYTICS: z
    .union([z.string(), z.boolean()])
    .optional()
    .transform((val) => val === true || val === 'true'),
});

const ensureVersionedApiBaseUrl = (url?: string): string => {
  const fallback = 'http://localhost:3000/v1';
  if (!url) return fallback;

  try {
    const parsed = new URL(url);
    const normalizedPath = parsed.pathname.replace(/\/+$/, '');

    if (!normalizedPath || normalizedPath === '/') {
      parsed.pathname = '/v1';
    }

    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return fallback;
  }
};

// Next only inlines NEXT_PUBLIC_* vars accessed by their literal name, so list them here.
// Output keys keep their VITE_ names so the rest of the app is unchanged.
const rawEnv = {
  VITE_API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL,
  VITE_API_URL: process.env.NEXT_PUBLIC_API_URL,
  VITE_API_KEY: process.env.NEXT_PUBLIC_API_KEY,
  VITE_GOOGLE_CLIENT_ID: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
  VITE_APPLE_CLIENT_ID: process.env.NEXT_PUBLIC_APPLE_CLIENT_ID,
  VITE_APPLE_REDIRECT_URI: process.env.NEXT_PUBLIC_APPLE_REDIRECT_URI,
  VITE_FACEBOOK_APP_ID: process.env.NEXT_PUBLIC_FACEBOOK_APP_ID,
  VITE_FACEBOOK_REDIRECT_URI: process.env.NEXT_PUBLIC_FACEBOOK_REDIRECT_URI,
  VITE_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  VITE_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
  VITE_ENABLE_ANALYTICS: process.env.NEXT_PUBLIC_ENABLE_ANALYTICS,
};

const parseEnv = () => {
  try {
    const parsed = envSchema.parse(rawEnv);

    return {
      ...parsed,
      API_BASE_URL: ensureVersionedApiBaseUrl(parsed.VITE_API_BASE_URL || parsed.VITE_API_URL),
    };
  } catch (error) {
    console.error('Invalid environment variables:', error);
    throw new Error('Invalid environment variables. Please check your .env file.');
  }
};

export const env = parseEnv();

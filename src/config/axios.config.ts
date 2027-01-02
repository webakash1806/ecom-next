import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios';

import { noAnswerMessage } from '@/lib/connection';
import { checkSiteStatus } from '@/lib/maintenance-watch';

import { STORAGE_KEYS } from './constants';
import { env } from './env';

const AUTH_REFRESH_ENDPOINT = '/auth/refresh-tokens';
const AUTH_REFRESH_EXCLUDED_SUFFIXES = [
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/send-login-otp',
  AUTH_REFRESH_ENDPOINT,
] as const;

type AuthRefreshRequestConfig = AxiosRequestConfig & {
  retryAfterRefresh?: boolean;
  skipAuthRefresh?: boolean;
};

type AuthRefreshInternalRequestConfig = InternalAxiosRequestConfig & {
  retryAfterRefresh?: boolean;
  skipAuthRefresh?: boolean;
};

const normalizePath = (url: string): string => {
  try {
    const parsed = new URL(url, env.API_BASE_URL);
    return parsed.pathname.replace(/\/+$/, '');
  } catch {
    return url.split('?')[0].replace(/\/+$/, '');
  }
};

const isAuthRefreshExcluded = (url: string): boolean => {
  const normalizedPath = normalizePath(url);
  return AUTH_REFRESH_EXCLUDED_SUFFIXES.some((route) => normalizedPath.endsWith(route));
};

const getSelectedCurrency = (): string | null => {
  try {
    if (typeof window === 'undefined') {
      return null;
    }

    const storedCurrency = window.localStorage.getItem(STORAGE_KEYS.CURRENCY)?.trim().toUpperCase();
    return storedCurrency ? storedCurrency : null;
  } catch {
    return null;
  }
};

const axiosInstance = axios.create({
  baseURL: env.API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

const refreshClient = axios.create({
  baseURL: env.API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

let refreshTokenPromise: Promise<boolean> | null = null;

const refreshAuthTokens = async (): Promise<boolean> => {
  try {
    const response = await refreshClient.post(AUTH_REFRESH_ENDPOINT, undefined, {
      skipAuthRefresh: true,
    } as AuthRefreshRequestConfig);
    return response.status >= 200 && response.status < 300;
  } catch {
    return false;
  }
};

const ensureRefreshedTokens = async (): Promise<boolean> => {
  if (!refreshTokenPromise) {
    refreshTokenPromise = refreshAuthTokens().finally(() => {
      refreshTokenPromise = null;
    });
  }

  return refreshTokenPromise;
};

axiosInstance.interceptors.request.use((config: AuthRefreshInternalRequestConfig) => {
  if (config.withCredentials === false) {
    config.withCredentials = false;
  } else {
    config.withCredentials = true;
  }

  const selectedCurrency = getSelectedCurrency();
  if (selectedCurrency) {
    config.headers = AxiosHeaders.from(config.headers);
    config.headers.set('X-Currency', selectedCurrency);
  }

  return config;
});

axiosInstance.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as AuthRefreshRequestConfig | undefined;
    const status = error.response?.status;
    const url = config?.url ?? '';

    // Not when the page itself stopped the request.
    if (!error.response && error.code !== 'ERR_CANCELED') {
      error.message = noAnswerMessage(config?.method);
    }

    // Refused, maybe because the shop is under maintenance. There is no timer: this is how an open tab finds out.
    if (status === 503) void checkSiteStatus();

    const shouldTryRefresh =
      status === 401 &&
      config?.withCredentials !== false &&
      !config?.retryAfterRefresh &&
      !config?.skipAuthRefresh &&
      !isAuthRefreshExcluded(url);

    if (!shouldTryRefresh || !config) {
      return Promise.reject(error);
    }

    const didRefresh = await ensureRefreshedTokens();
    if (!didRefresh) {
      return Promise.reject(error);
    }

    return axiosInstance.request({
      ...config,
      retryAfterRefresh: true,
      skipAuthRefresh: true,
    } as AuthRefreshRequestConfig);
  }
);

export default axiosInstance;

import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from '@/config/constants';
import { type AuthUser, authUserSchema } from '@/types/auth.types';

export type { AuthUser } from '@/types/auth.types';
export type AuthMethod = 'login' | 'register' | 'verify';
export type AuthFlowSource = 'register';

const getStoredAuthUserJson = (): string | null => {
  if (typeof window === 'undefined') return null; // server render: nobody is signed in
  return localStorage.getItem(STORAGE_KEYS.USER) ?? localStorage.getItem(LEGACY_STORAGE_KEYS.USER);
};

export const getAuthenticatedUser = (): AuthUser | null => {
  const userJson = getStoredAuthUserJson();
  if (!userJson) return null;

  try {
    const parsed = JSON.parse(userJson);
    const validated = authUserSchema.safeParse(parsed);
    if (validated.success) {
      if (!localStorage.getItem(STORAGE_KEYS.USER)) {
        localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(validated.data));
      }
      return validated.data;
    }
  } catch {
    return null;
  }

  return null;
};

export const getAuthenticatedFirstName = (user?: AuthUser | null): string | null => {
  const authUser = user ?? getAuthenticatedUser();
  if (!authUser) return null;

  if (typeof authUser.firstName === 'string' && authUser.firstName.trim()) {
    return authUser.firstName.trim();
  }

  if (typeof authUser.name === 'string' && authUser.name.trim()) {
    return authUser.name.trim().split(/\s+/)[0];
  }

  return null;
};

export const isAuthenticated = (): boolean => {
  return Boolean(getAuthenticatedUser());
};

export const isUserFullyVerified = (user?: AuthUser | null): boolean => {
  return Boolean(user && user.isEmailVerified === true && user.isPhoneVerified === true);
};

const isBlank = (value: unknown) => value == null || String(value).trim() === '';

export const getMissingAccountDetails = (user?: AuthUser | null) => ({
  name: isBlank(user?.firstName) || isBlank(user?.lastName),
  email: isBlank(user?.email),
  phone: isBlank(user?.countryCode) || isBlank(user?.phoneNumber),
});

/** True when the post-login step must run: unverified, or name/email/phone missing. */
export const needsAccountSetup = (user?: AuthUser | null): boolean => {
  const missing = getMissingAccountDetails(user);
  return !isUserFullyVerified(user) || missing.name || missing.email || missing.phone;
};

export const getUserFullPhoneNumber = (user?: AuthUser | null): string => {
  if (!user?.countryCode || user.phoneNumber == null) {
    return '';
  }

  return `${user.countryCode}${String(user.phoneNumber)}`;
};

export const normalizeAuthReturnTo = (
  value: string | null | undefined,
  fallback: string = '/'
): string => {
  const trimmedValue = value?.trim();

  if (!trimmedValue || !trimmedValue.startsWith('/') || trimmedValue.startsWith('//')) {
    return fallback;
  }

  return trimmedValue;
};

export const buildAuthSearch = (
  method: AuthMethod,
  options?: {
    returnTo?: string | null;
    source?: AuthFlowSource | null;
  }
): string => {
  const searchParams = new URLSearchParams();
  searchParams.set('method', method);

  const safeReturnTo = normalizeAuthReturnTo(options?.returnTo, '');
  if (safeReturnTo) {
    searchParams.set('returnTo', safeReturnTo);
  }

  if (options?.source) {
    searchParams.set('source', options.source);
  }

  return `?${searchParams.toString()}`;
};

const AUTH_FLOW_PATHS = ['/auth', '/forgot-password', '/reset-password', '/send-otp'];

/**
 * Login/register URL that brings the user back to the page they were on.
 * Pass `currentPath` (pathname + search) while rendering; event handlers can omit it
 * and the current browser URL is used. Auth pages themselves are never a return target.
 */
export const getAuthPath = (method: AuthMethod = 'login', currentPath?: string): string => {
  const path =
    currentPath ??
    (typeof window !== 'undefined' ? `${window.location.pathname}${window.location.search}` : '/');
  const isAuthFlowPage = AUTH_FLOW_PATHS.some(
    (authPath) => path === authPath || path.startsWith(`${authPath}?`) || path.startsWith(`${authPath}/`)
  );
  return `/auth${buildAuthSearch(method, { returnTo: isAuthFlowPage ? null : path })}`;
};

export const setAuthenticatedUser = (user: AuthUser): void => {
  localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  localStorage.removeItem(LEGACY_STORAGE_KEYS.USER);
};

export const clearAuthSession = (): void => {
  localStorage.removeItem(STORAGE_KEYS.USER);
  localStorage.removeItem(LEGACY_STORAGE_KEYS.USER);
};

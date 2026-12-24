'use client';

// Everything App.tsx did around the routes in the Vite client: providers, the locked
// light theme, scroll-to-top on navigation, the auth guard and the toaster.
import { type ReactNode, Suspense, useEffect, useMemo } from 'react';
import { useLocation, useNavigate, usePathname } from 'react-router-dom';

import { Toaster } from 'sonner';

import { StoreLogoContext } from '@/components/StoreLogo';
import { type ShopContact, ShopContactContext } from '@/components/shop-contact';
import { LEGACY_STORAGE_KEYS, STORAGE_KEYS } from '@/config/constants';
import { buildAuthSearch, getAuthenticatedUser } from '@/helpers/auth.helpers';
import { SHOP_PATH } from '@/helpers/catalog.helpers';
import { getApiErrorStatus, getAuthVerificationRequirement } from '@/helpers/error.helpers';
import { useCurrentUserQuery } from '@/hooks/useAuth.hooks';
import { applyGoogleTranslateDomPatch } from '@/lib/googleTranslateDomPatch';
import { checkSiteStatus } from '@/lib/maintenance-watch';
import { trackClick, trackSearch } from '@/lib/tracking';
import { AppProviders } from '@/providers/AppProviders';
import { prefetchLikelyRoutes } from '@/routing/route-modules';
import { useAppSelector } from '@/store/hooks';
import { selectUser } from '@/store/slices/authSlice';
import { selectTheme } from '@/store/slices/uiSlice';

import { PageFallback } from './RouteFallback';

if (typeof window !== 'undefined') {
  applyGoogleTranslateDomPatch();
}

const AUTH_REQUIRED_PATHS = ['/profile', '/cart', '/order-confirmation'];

const isAuthRequiredRoute = (pathname: string): boolean =>
  AUTH_REQUIRED_PATHS.some((route) => pathname === route || pathname.startsWith(`${route}/`));

const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  // Stay where the buyer is when only the product option or the scroll-loaded page changes.
  const scrollKey = pathname.startsWith('/product/')
    ? pathname
    : `${pathname}${search.replace(/[?&]page=\d+/, '')}`;

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [scrollKey]);

  return null;
};

/** Clicks and searches from anywhere in the shop; cart, sign-in and the rest come from the store. */
const TrackingEvents = () => {
  const searchWords = new URLSearchParams(useLocation().search).get('search')?.trim();

  useEffect(() => {
    // Capture: product cards stop their button clicks from travelling up the page.
    document.addEventListener('click', trackClick, true);
    return () => document.removeEventListener('click', trackClick, true);
  }, []);

  useEffect(() => {
    if (!searchWords) return;
    // The address follows the typing, so wait until the buyer stops.
    const timer = window.setTimeout(() => trackSearch(searchWords), 1500);
    return () => window.clearTimeout(timer);
  }, [searchWords]);

  return null;
};

/** Moves an open tab to the maintenance page soon after the shop is closed in the admin. */
const MaintenanceWatch = () => {
  useEffect(() => {
    const check = () => {
      if (!document.hidden) void checkSiteStatus();
    };
    // A page brought back by the Back button is an old copy.
    const checkRestored = (event: PageTransitionEvent) => {
      if (event.persisted) check();
    };
    const timer = window.setInterval(check, 15_000);
    document.addEventListener('visibilitychange', check);
    window.addEventListener('pageshow', checkRestored);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('pageshow', checkRestored);
    };
  }, []);

  return null;
};

const AuthRequiredRouteWrapper = ({ children }: { children: ReactNode }) => {
  // usePathname, not useLocation: reading search params here would force a Suspense
  // boundary around every page, which makes Next send 200 before a page can 404.
  // The query string is only needed inside the effect, so read it from window there.
  const pathname = usePathname();
  const navigate = useNavigate();
  const user = useAppSelector(selectUser);
  const shouldQueryCurrentUser = useMemo(
    () => Boolean(user ?? getAuthenticatedUser()) || isAuthRequiredRoute(pathname),
    [pathname, user]
  );
  const currentUserQuery = useCurrentUserQuery(shouldQueryCurrentUser);

  useEffect(() => {
    const status = getApiErrorStatus(currentUserQuery.error);
    const verificationRequirement = getAuthVerificationRequirement(currentUserQuery.error);

    if (!currentUserQuery.isFetched || !isAuthRequiredRoute(pathname)) {
      return;
    }

    const returnTo = `${pathname}${window.location.search}`;

    if (verificationRequirement) {
      navigate(`/auth${buildAuthSearch('verify', { returnTo })}`, { replace: true });
      return;
    }

    if (status === 401 || status === 403) {
      navigate(`/auth${buildAuthSearch('login', { returnTo })}`, { replace: true });
    }
  }, [currentUserQuery.error, currentUserQuery.isFetched, navigate, pathname]);

  if (isAuthRequiredRoute(pathname)) {
    if (!currentUserQuery.isFetched) {
      return <PageFallback fullScreen />;
    }
    const status = getApiErrorStatus(currentUserQuery.error);
    const verificationRequirement = getAuthVerificationRequirement(currentUserQuery.error);
    if (status === 401 || status === 403 || verificationRequirement) {
      // Prevent rendering the protected page while the useEffect navigates away
      return <PageFallback fullScreen />;
    }
  }

  return <>{children}</>;
};

const ThemeAndPrefetch = () => {
  const theme = useAppSelector(selectTheme);
  const user = useAppSelector(selectUser);

  useEffect(() => {
    const root = document.documentElement;
    const lockedTheme = 'light';

    root.classList.remove('light', 'dark');

    localStorage.setItem(STORAGE_KEYS.THEME, lockedTheme);
    localStorage.removeItem(LEGACY_STORAGE_KEYS.THEME);
    root.classList.add(lockedTheme);
  }, [theme]);

  useEffect(() => {
    const shouldAvoidPrefetch =
      typeof navigator !== 'undefined' &&
      'connection' in navigator &&
      Boolean(
        (
          navigator as Navigator & {
            connection?: { saveData?: boolean; effectiveType?: string };
          }
        ).connection?.saveData
      );

    if (shouldAvoidPrefetch) {
      return;
    }

    const likelyRoutes = user
      ? [SHOP_PATH, '/on-sale', '/brands', '/categories', '/cart', '/profile']
      : [SHOP_PATH, '/on-sale', '/brands', '/categories', '/auth', '/cart'];
    const typedWindow = window as Window & {
      cancelIdleCallback?: (handle: number) => void;
      requestIdleCallback?: (callback: () => void) => number;
    };

    if (typedWindow.requestIdleCallback) {
      const handle = typedWindow.requestIdleCallback(() => {
        prefetchLikelyRoutes(likelyRoutes);
      });

      return () => {
        typedWindow.cancelIdleCallback?.(handle);
      };
    }

    const timeoutId = window.setTimeout(() => {
      prefetchLikelyRoutes(likelyRoutes);
    }, 1200);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [user]);

  return null;
};

export const ClientShell = ({
  children,
  contact,
  logo,
}: {
  children: ReactNode;
  contact: ShopContact;
  logo: string | null;
}) => (
  <AppProviders>
    <ThemeAndPrefetch />
    <MaintenanceWatch />
    {/* These read search params, which needs their own Suspense boundary in Next. */}
    <Suspense fallback={null}>
      <ScrollToTop />
      <TrackingEvents />
    </Suspense>
    <StoreLogoContext.Provider value={logo}>
      <ShopContactContext.Provider value={contact}>
        <AuthRequiredRouteWrapper>{children}</AuthRequiredRouteWrapper>
      </ShopContactContext.Provider>
    </StoreLogoContext.Provider>
    <Toaster position="top-center" richColors />
  </AppProviders>
);

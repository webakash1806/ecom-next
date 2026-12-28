'use client';

// Drop-in for the parts of react-router-dom the Vite client used (Link, Navigate,
// useNavigate, useLocation, useParams, useSearchParams), built on next/navigation.
// `react-router-dom` is aliased to this file in tsconfig.json and next.config.ts,
// so page and component code is unchanged from the Vite client.
import NextLink from 'next/link';
import {
  useParams as useNextParams,
  usePathname as useNextPathname,
  useRouter,
  useSearchParams as useNextSearchParams,
} from 'next/navigation';
import { type AnchorHTMLAttributes, type ReactNode, forwardRef, useCallback, useEffect, useMemo } from 'react';

type To = string | { pathname?: string; search?: string; hash?: string };
type NavigateOptions = { replace?: boolean; state?: unknown; preventScrollReset?: boolean };

const toHref = (to: To): string => {
  if (typeof to === 'string') return to;
  const search = to.search ? (to.search.startsWith('?') ? to.search : `?${to.search}`) : '';
  const hash = to.hash ? (to.hash.startsWith('#') ? to.hash : `#${to.hash}`) : '';
  return `${to.pathname ?? window.location.pathname}${search}${hash}`;
};

// Scrolling to top on navigation is done once in the app shell (as App.tsx did),
// so every router call here passes scroll: false.
export const useNavigate = () => {
  const router = useRouter();
  return useCallback(
    (to: To | number, options: NavigateOptions = {}) => {
      if (typeof to === 'number') {
        window.history.go(to);
        return;
      }
      const href = toHref(to);
      if (options.replace) router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [router]
  );
};

// Addresses end in "/" (trailingSlash in next.config.ts). Page code compares paths such as
// '/shop', so it gets them without it; Link and the router put it back.
export const usePathname = (): string => (useNextPathname() ?? '/').replace(/(.)\/+$/, '$1');

export const useLocation = () => {
  const pathname = usePathname();
  const params = useNextSearchParams();
  const qs = params?.toString() ?? '';
  return useMemo(
    () => ({ pathname, search: qs ? `?${qs}` : '', hash: '', state: null as unknown, key: `${pathname}?${qs}` }),
    [pathname, qs]
  );
};

export const useParams = <T extends Record<string, string | undefined> = Record<string, string | undefined>>() =>
  (useNextParams() ?? {}) as unknown as T;

type SearchInit = URLSearchParams | string | Record<string, string | string[]>;
type SetSearchParams = (
  next: SearchInit | ((prev: URLSearchParams) => SearchInit),
  options?: NavigateOptions
) => void;

const toSearchParams = (init: SearchInit): URLSearchParams => {
  if (init instanceof URLSearchParams) return new URLSearchParams(init);
  if (typeof init === 'string') return new URLSearchParams(init);
  const out = new URLSearchParams();
  Object.entries(init).forEach(([key, value]) =>
    (Array.isArray(value) ? value : [value]).forEach((v) => out.append(key, v))
  );
  return out;
};

export const useSearchParams = (): [URLSearchParams, SetSearchParams] => {
  const nextParams = useNextSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const qs = nextParams?.toString() ?? '';
  const searchParams = useMemo(() => new URLSearchParams(qs), [qs]);

  const setSearchParams = useCallback<SetSearchParams>(
    (next, options = {}) => {
      const resolved = toSearchParams(typeof next === 'function' ? next(new URLSearchParams(qs)) : next);
      const query = resolved.toString();
      const href = query ? `${pathname}?${query}` : pathname;
      if (options.replace) router.replace(href, { scroll: false });
      else router.push(href, { scroll: false });
    },
    [pathname, qs, router]
  );

  return [searchParams, setSearchParams];
};

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: To;
  replace?: boolean;
  state?: unknown;
  /** false: do not load the page ahead of a click, for long lists of links. */
  prefetch?: boolean;
  children?: ReactNode;
};

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(({ to, replace, state: _state, ...rest }, ref) => (
  <NextLink ref={ref} href={typeof to === 'string' ? to : toHref(to)} replace={replace} scroll={false} {...rest} />
));
Link.displayName = 'Link';

export const Navigate = ({ to, replace }: { to: To; replace?: boolean }) => {
  const navigate = useNavigate();
  useEffect(() => {
    navigate(to, { replace });
  }, [navigate, replace, to]);
  return null;
};

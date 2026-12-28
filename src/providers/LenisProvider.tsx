import type { ReactNode } from 'react';
import { useEffect } from 'react';

import type Lenis from 'lenis';

interface LenisProviderProps {
  children: ReactNode;
}

const LENIS_PREVENT_SELECTORS = [
  '[data-lenis-prevent]',
  '[data-lenis-prevent-wheel]',
  '[data-lenis-prevent-touch]',
  '[data-radix-popper-content-wrapper]',
  '[data-radix-select-content]',
  '[role="dialog"]',
  '[role="listbox"]',
  '[role="menu"]',
  '.react-international-phone-country-selector-dropdown',
].join(', ');

const isScrollableElement = (element: HTMLElement): boolean => {
  const style = window.getComputedStyle(element);
  const overflowY = style.overflowY;
  const canScrollY = overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';

  return canScrollY && element.scrollHeight > element.clientHeight;
};

const shouldPreventLenis = (node: HTMLElement): boolean => {
  if (node.closest(LENIS_PREVENT_SELECTORS)) {
    return true;
  }

  let currentElement: HTMLElement | null = node;
  while (currentElement && currentElement !== document.body) {
    if (isScrollableElement(currentElement)) {
      return true;
    }

    currentElement = currentElement.parentElement;
  }

  return false;
};

let activeLenis: Lenis | null = null;

/** Opens a new page at its top. A glide started on the last page is stopped, or it goes on here. */
export const scrollToTop = () => {
  activeLenis?.reset();
  window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
};

export const LenisProvider = ({ children }: LenisProviderProps) => {
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // It only smooths the mouse wheel, so phones and tablets don't load it.
    if (prefersReducedMotion.matches || !window.matchMedia('(any-pointer: fine)').matches) {
      return;
    }

    let isGone = false;
    let lenis: Lenis | undefined;

    import('lenis')
      .then(({ default: LenisScroller }) => {
        if (isGone) return;
        lenis = new LenisScroller({
          autoRaf: true,
          smoothWheel: true,
          syncTouch: false,
          lerp: 0.08,
          wheelMultiplier: 0.9,
          touchMultiplier: 1,
          prevent: shouldPreventLenis,
        });
        activeLenis = lenis;
      })
      .catch(() => {
        // Without it the page scrolls the browser's own way.
      });

    return () => {
      isGone = true;
      activeLenis = null;
      lenis?.destroy();
    };
  }, []);

  return <>{children}</>;
};

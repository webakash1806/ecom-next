import type { ReactNode } from 'react';
import { useEffect } from 'react';

import Lenis from 'lenis';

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
    if (prefersReducedMotion.matches) {
      return;
    }

    const lenis = new Lenis({
      autoRaf: true,
      smoothWheel: true,
      syncTouch: false,
      lerp: 0.08,
      wheelMultiplier: 0.9,
      touchMultiplier: 1,
      prevent: shouldPreventLenis,
    });
    activeLenis = lenis;

    return () => {
      activeLenis = null;
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
};

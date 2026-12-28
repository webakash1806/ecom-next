import { Suspense, lazy, useEffect, useState } from 'react';

import type { PublicBanner } from '@/types/banner.types';

import HeroImage from './HeroImage';

const FirstPicture = ({ banners }: { banners: PublicBanner[] }) => (
  <div className="w-full overflow-hidden rounded-sm bg-white shadow-md sm:rounded-md">
    <HeroImage banner={banners[0]} index={0} />
  </div>
);

// Without a connection the picture just stays still.
const HeroSlider = lazy(() => import('./HeroSlider').catch(() => ({ default: FirstPicture })));

interface HeroCarouselProps {
  banners?: PublicBanner[];
  isLoading?: boolean;
}

/** True once the page has loaded and the browser has nothing more urgent to do. */
const useAfterPageLoad = () => {
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let timer: number | undefined;
    const start = () => {
      const run = () => setIsReady(true);
      // Safari has no requestIdleCallback.
      if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run);
      else timer = window.setTimeout(run, 200);
    };

    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });

    return () => {
      window.removeEventListener('load', start);
      window.clearTimeout(timer);
    };
  }, []);

  return isReady;
};

const HeroCarousel = ({ banners = [], isLoading = false }: HeroCarouselProps) => {
  const isReady = useAfterPageLoad();

  if (isLoading || banners.length === 0) {
    return (
      <section className="bg-muted/40 max-w-8xl relative mx-auto w-full p-1 sm:p-2 md:p-3 lg:p-3">
        <div className="aspect-[1200/300] w-full animate-pulse overflow-hidden rounded-sm bg-slate-200 shadow-md sm:rounded-md" />
      </section>
    );
  }

  return (
    <section className="bg-muted/40 max-w-8xl relative mx-auto w-full p-1 sm:p-2 md:p-3 lg:p-3">
      {isReady && banners.length > 1 ? (
        <Suspense fallback={<FirstPicture banners={banners} />}>
          <HeroSlider banners={banners} />
        </Suspense>
      ) : (
        <FirstPicture banners={banners} />
      )}
    </section>
  );
};

export default HeroCarousel;

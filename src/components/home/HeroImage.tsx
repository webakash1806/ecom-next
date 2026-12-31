import PrefetchLink from '@/components/PrefetchLink';
import { getBannerRedirectPath } from '@/helpers/catalog.helpers';
import type { PublicBanner } from '@/types/banner.types';

const HeroImage = ({ banner, index }: { banner: PublicBanner; index: number }) => (
  // Not draggable: the browser would drag the picture away instead of moving the slider.
  <PrefetchLink
    to={getBannerRedirectPath(banner)}
    draggable={false}
    className="block aspect-[1200/300] w-full overflow-hidden"
  >
    <img
      draggable={false}
      sizes="100vw"
      srcSet={banner.imageSrcSet ?? undefined}
      src={banner.imageUrl}
      alt={`Homepage banner ${index + 1}`}
      loading={index === 0 ? 'eager' : 'lazy'}
      fetchPriority={index === 0 ? 'high' : 'auto'}
      // The slider takes over the first picture; decoding it at once avoids a white flash.
      decoding={index === 0 ? 'sync' : 'async'}
      className="block h-full w-full object-cover"
    />
  </PrefetchLink>
);

export default HeroImage;

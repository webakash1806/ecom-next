import type { PublicBanner } from '@/types/banner.types';

const HeroImage = ({ banner, index }: { banner: PublicBanner; index: number }) => (
  <div className="block aspect-[1200/300] w-full overflow-hidden">
    <img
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
  </div>
);

export default HeroImage;

import { useCallback, useState } from 'react';

import { Box } from 'lucide-react';

import { cn } from '@/lib/utils';

import type { Picture } from './tile-groups';

/** The first of these pictures that loads; else the initials, else a plain box. */
const TilePicture = ({
  pictures,
  initials,
  sizes,
  className,
}: {
  pictures: Picture[];
  initials?: string;
  sizes: string;
  className?: string;
}) => {
  const [failed, setFailed] = useState(0);
  const picture = pictures.filter(({ imageUrl }) => imageUrl)[failed];
  const showNext = () => setFailed((count) => count + 1);

  // The picture is in the server's HTML, so it can fail before React listens for onError.
  const checkLoaded = useCallback((img: HTMLImageElement | null) => {
    if (img?.complete && img.naturalWidth === 0) setFailed((count) => count + 1);
  }, []);

  const look = cn('aspect-square rounded-[8px]', className);
  if (!picture?.imageUrl) {
    return (
      <span aria-hidden className={cn(look, 'flex items-center justify-center bg-primary/5')}>
        {initials ? (
          <span className="text-2xl font-semibold text-primary/70">{initials}</span>
        ) : (
          <Box className="size-1/3 text-primary/40" strokeWidth={1.5} />
        )}
      </span>
    );
  }
  return (
    <img
      key={picture.imageUrl}
      ref={checkLoaded}
      src={picture.imageUrl}
      srcSet={picture.imageSrcSet ?? undefined}
      sizes={sizes}
      alt=""
      loading="lazy"
      onError={showNext}
      className={cn(look, 'object-contain')}
    />
  );
};

export default TilePicture;

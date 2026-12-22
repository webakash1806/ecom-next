'use client';

import { createContext, useContext, useEffect, useRef, useState } from 'react';

const DEFAULT_LOGO = '/assets/logo.png';

/** Logo URL from the admin's Company Details, read on the server in the root layout. */
export const StoreLogoContext = createContext<string | null>(null);

/** The uploaded store logo, or the built-in one when none is set or it fails to load. */
const StoreLogo = ({ className }: { className?: string }) => {
  const url = useContext(StoreLogoContext);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);

  // The image is in the server's HTML, so it can fail before React listens for onError.
  useEffect(() => {
    const img = imgRef.current;
    if (url && img?.complete && img.naturalWidth === 0) setFailedUrl(url);
  }, [url]);

  return (
    <img
      ref={imgRef}
      src={url && url !== failedUrl ? url : DEFAULT_LOGO}
      alt="Printer Point"
      onError={() => setFailedUrl(url)}
      className={className}
    />
  );
};

export default StoreLogo;

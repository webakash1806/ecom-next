'use client';

import { useEffect } from 'react';

/** Runs the tracking script from the page source, before anything else on the page. */
export const TagManager = ({ code }: { code: string }) => {
  useEffect(() => {
    // "Page not found" is drawn in the browser, where React adds this script without running it.
    if (window.dataLayer) return;
    const script = document.createElement('script');
    script.text = code;
    document.head.appendChild(script);
  }, [code]);

  return <script dangerouslySetInnerHTML={{ __html: code }} />;
};

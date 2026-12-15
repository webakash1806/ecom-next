import type { MetadataRoute } from 'next';

import { SITE_URL } from '@/app/_seo/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: [
        '/cart',
        '/profile',
        '/auth',
        '/forgot-password',
        '/reset-password',
        '/send-otp',
        '/order-confirmation/',
        '/payment/',
        '/track-order/*/', // single orders; the tracking page itself stays open
      ],
    },
    sitemap: `${SITE_URL}/sitemap_index.xml`,
  };
}

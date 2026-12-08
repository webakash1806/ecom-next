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
        '/track-order/',
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}

import path from 'node:path';

import type { NextConfig } from 'next';

// The copied pages import from 'react-router-dom'. Point that at a small shim over
// next/navigation so the page code stays exactly as it is in the Vite client.
const routerShim = path.resolve(__dirname, 'src/lib/router-compat.tsx');

// Pages live at the addresses the old WordPress site used, because Google has indexed
// those. These are the few addresses that had to move. Query strings carry over.
const permanentRedirects: Record<string, string> = {
  // This site's own earlier addresses
  '/product': '/shop/',
  '/categories/:slug': '/product-category/:slug/',
  '/brands/:slug': '/shop/brand/:slug/',
  '/return-policy': '/returns-policy/',
  '/order-cancellation-policy': '/cancellation-policy/',
  // Old-site pages that have a different home here
  '/about-us': '/about/',
  '/brand/:slug': '/shop/brand/:slug/',
  '/ts-shipment-tracking': '/track-order/',
  '/parcel-panel': '/track-order/',
  '/wishlist': '/profile/?tab=wishlist',
  '/latest-offer': '/on-sale/',
  '/customer-care': '/contact/',
  '/real-vs-fake': '/anti-counterfeit/',
  '/shipping-policy/international-shipping': '/shipping-policy/',
  // Links in emails the old site already sent. The number in them is WordPress's
  // own id, not the order number, and is not saved here, so they cannot open one order.
  '/my-account/view-order/:id': '/profile/?tab=orders',
  '/checkout/:step(order-received|order-pay)/:id': '/track-order/',
  '/my-account/orders': '/profile/?tab=orders',
  '/my-account/lost-password': '/forgot-password/',
  '/my-account/:path*': '/profile/',
  '/checkout': '/cart/',
  '/contact-us': '/contact/',
  '/terms-and-conditions': '/terms-of-service/',
  '/product_brand-sitemap.xml': '/brand-sitemap.xml',
  // Old numbered list pages. The brand and category pages have no numbered pages of their own so far.
  '/:list(shop|compatible-model/[^/]+|product-code/[^/]+|compatible-brand/[^/]+)/page/:n(\\d+)':
    '/:list/?page=:n',
  '/shop/brand/:slug/page/:n(\\d+)': '/shop/brand/:slug/',
  '/product-category/:path*/page/:n(\\d+)': '/product-category/:path*/',
};

const apiBaseUrl = (
  process.env.API_BASE_URL_INTERNAL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:3000/v1'
).replace(/\/+$/, '');
const googleFeed = `${apiBaseUrl}/google-feed.xml`;

// Only the real shop may appear in Google. A test copy at any other address asks not to be
// listed. Not done in robots.txt: Google must open a page to see this. Read at build time.
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').trim();
const isLiveSite = !siteUrl || /^(https?:\/\/)?(www\.)?printerpoint\.co\.in\/*$/i.test(siteUrl);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  outputFileTracingRoot: __dirname,
  images: { unoptimized: true },
  // Title, description and canonical go in <head> for everyone. Next sends them later, in <body>, to
  // browsers and to Googlebot, and Google ignores a canonical there.
  htmlLimitedBots: /.*/,
  trailingSlash: true, // the old site's addresses all end in "/"
  redirects: async () =>
    Object.entries(permanentRedirects).map(([source, destination]) => ({ source, destination, permanent: true })),
  headers: async () =>
    isLiveSite
      ? []
      : [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }],
  // All sitemap files come from one route: src/app/sitemaps/[file]/route.ts
  rewrites: async () => [
    { source: '/sitemap.xml', destination: '/sitemaps/sitemap_index.xml' },
    { source: '/:file(sitemap_index\\.xml|[\\w-]+-sitemap\\d*\\.xml)', destination: '/sitemaps/:file' },
    { source: '/google-feed.xml', destination: googleFeed },
    // The old site's feed address. Remove once Merchant Center uses the one above.
    { source: '/woocommerce_gpf/google', destination: googleFeed },
  ],
  turbopack: {
    resolveAlias: { 'react-router-dom': './src/lib/router-compat.tsx' },
  },
  webpack: (config) => {
    config.resolve.alias['react-router-dom'] = routerShim;
    return config;
  },
};

export default nextConfig;

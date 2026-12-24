import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '@/index.css';

import { ClientShell } from './_shell/ClientShell';
import { TagManager } from './_shell/TagManager';
import { SITE_NAME, SITE_URL, getShopSettings } from './_seo/site';
import { buildTrackingScript } from './_seo/trackingScript';

const FAVICON =
  'https://printerpoint.co.in/sandeep/storage/app/public/company/2025-03-25-67e2f27eb7a12.webp';

export const generateMetadata = async (): Promise<Metadata> => {
  const { tracking } = await getShopSettings();
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
    icons: { icon: { url: FAVICON, type: 'image/webp' } },
    openGraph: { siteName: SITE_NAME, type: 'website' },
    verification: {
      ...(tracking?.googleVerification ? { google: tracking.googleVerification } : {}),
      ...(tracking?.metaVerification
        ? { other: { 'facebook-domain-verification': tracking.metaVerification } }
        : {}),
    },
  };
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// Render pages per request. The header and pages read the query string (search, filters),
// which in a pre-built static page would need a Suspense boundary around the whole page,
// and that boundary would make Next send status 200 before a missing product can 404.
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { logo, contact, tracking } = await getShopSettings();

  return (
    <html lang="en" suppressHydrationWarning>
      {tracking?.gtmId ? (
        <head>
          <TagManager code={buildTrackingScript(tracking)} />
        </head>
      ) : null}
      <body>
        <ClientShell logo={logo} contact={contact}>
          {children}
        </ClientShell>
      </body>
    </html>
  );
}

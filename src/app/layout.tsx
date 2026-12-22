import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '@/index.css';

import { ClientShell } from './_shell/ClientShell';
import { SITE_NAME, SITE_URL, getStoreLogo } from './_seo/site';

const FAVICON =
  'https://printerpoint.co.in/sandeep/storage/app/public/company/2025-03-25-67e2f27eb7a12.webp';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  icons: { icon: { url: FAVICON, type: 'image/webp' } },
  openGraph: { siteName: SITE_NAME, type: 'website' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

// Render pages per request. The header and pages read the query string (search, filters),
// which in a pre-built static page would need a Suspense boundary around the whole page,
// and that boundary would make Next send status 200 before a missing product can 404.
export const dynamic = 'force-dynamic';

export default async function RootLayout({ children }: { children: ReactNode }) {
  const logo = await getStoreLogo();

  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ClientShell logo={logo}>{children}</ClientShell>
      </body>
    </html>
  );
}

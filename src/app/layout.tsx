import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';

import '@/index.css';

import { STORAGE_KEYS } from '@/config/constants';

import { ClientShell } from './_shell/ClientShell';
import { TagManager } from './_shell/TagManager';
import { SITE_NAME, SITE_URL, getShopSettings } from './_seo/site';
import { buildTrackingScript } from './_seo/trackingScript';

const FAVICON = '/assets/favicon.webp';
const FONT =
  'https://fonts.googleapis.com/css2?family=Inter:ital,opsz,wght@0,14..32,100..900;1,14..32,100..900&display=swap';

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

// The server draws prices in rupees. Marks the page for buyers who chose another currency, before
// anything is shown, so those prices stay hidden until their own arrive.
const MARK_FOREIGN_CURRENCY = `try{var c=localStorage.getItem('${STORAGE_KEYS.CURRENCY}');if(c&&c!=='INR')document.documentElement.dataset.foreignCurrency=''}catch(e){}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  const { logo, contact, social, tracking } = await getShopSettings();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* Here and not in index.css, so the font starts loading together with that file. */}
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={FONT} />
        {tracking?.gtmId ? <TagManager code={buildTrackingScript(tracking)} /> : null}
      </head>
      <body>
        <script dangerouslySetInnerHTML={{ __html: MARK_FOREIGN_CURRENCY }} />
        <ClientShell logo={logo} contact={contact} social={social}>
          {children}
        </ClientShell>
      </body>
    </html>
  );
}

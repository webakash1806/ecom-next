import { NextResponse } from 'next/server';

import { type SiteStatus, getSiteStatus } from '@/lib/site-status';
import { maintenancePage } from '@/maintenance-page';

// Used only while the API cannot be reached, so a backend restart during maintenance does not
// open the shop. Before the first answer the shop counts as live.
let lastKnown: SiteStatus | null = null;

/** Under maintenance, every address answers with the maintenance page instead of the shop. */
export const middleware = async () => {
  lastKnown = (await getSiteStatus()) ?? lastKnown;
  if (!lastKnown?.maintenance) return NextResponse.next();

  return new NextResponse(maintenancePage(lastKnown), {
    status: 503, // tells Google to keep its pages and come back
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
      'Retry-After': '3600',
    },
  });
};

// Left alone: built files, pictures, the status check, and robots.txt, which must not answer 503
// or Google stops reading the whole site.
export const config = { matcher: ['/((?!_next/|assets/|site-status|robots\\.txt).*)'] };

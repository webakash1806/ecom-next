import { type NextRequest, NextResponse } from 'next/server';

import { getProductPath } from '@/helpers/catalog.helpers';
import { type SiteStatus, getSiteStatus, getSlugByWordPressId } from '@/lib/site-status';
import { maintenancePage } from '@/maintenance-page';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://printerpoint.co.in';

// Used only while the API cannot be reached, so a backend restart during maintenance does not
// open the shop. Before the first answer the shop counts as live.
let lastKnown: SiteStatus | null = null;

/** WordPress' short product links, "/?p=123". Anything else, and one that could not be looked up, goes on. */
const followShortLink = async ({ nextUrl }: NextRequest) => {
  const id = nextUrl.searchParams.get('p');
  if (nextUrl.pathname !== '/' || !id || !/^\d{1,10}$/.test(id)) return NextResponse.next();

  const slug = await getSlugByWordPressId(id);
  if (slug === undefined) return NextResponse.next();
  // No such page: the shop's own "not found", with a 404.
  if (slug === null) return NextResponse.rewrite(new URL('/no-such-link/', nextUrl));

  // Not from the request: behind the server's proxy that says localhost.
  const target = new URL(`${getProductPath(slug)}/`, SITE_URL);
  // The rest is kept, as an ad's click ID may be in it.
  nextUrl.searchParams.forEach((value, key) => {
    if (key !== 'p' && key !== 'post_type') target.searchParams.append(key, value);
  });
  return NextResponse.redirect(target, 301);
};

/** Under maintenance, every address answers with the maintenance page instead of the shop. */
export const middleware = async (request: NextRequest) => {
  lastKnown = (await getSiteStatus()) ?? lastKnown;
  if (!lastKnown?.maintenance) return followShortLink(request);

  return new NextResponse(maintenancePage(lastKnown), {
    status: 503, // tells Google to keep its pages and come back
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'private, no-store, max-age=0',
      'Retry-After': '3600',
    },
  });
};

// Left alone: built files, pictures, the status check, the page for no connection, and what Google
// reads by itself: robots.txt (at 503 it stops reading the whole site), the sitemaps and the product feed.
export const config = {
  matcher: [
    '/((?!_next/|assets/|site-status|connection-problem/|sw\\.js|robots\\.txt|[\\w-]*sitemap[\\w-]*\\.xml|google-feed\\.xml|woocommerce_gpf/).*)',
  ],
};

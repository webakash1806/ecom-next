import { createHash, timingSafeEqual } from 'node:crypto';

import { revalidatePath } from 'next/cache';

import { getSiteStatus } from '@/lib/site-status';

export const dynamic = 'force-dynamic';

// ponytail: remembered per server process; with several shop processes, each clears its own copy
// when one of its visitors asks.
let lastSeen: boolean | undefined;

/**
 * Asked by the backend right after a switch, by a shop tab whose API call was refused, and by a
 * maintenance page the visitor comes back to. The first to bring a new status also clears everything the shop has saved, so nothing old is left.
 * `maintenance` is null when the status could not be read: tabs then stay as they are.
 */
export const GET = async () => {
  const maintenance = (await getSiteStatus())?.maintenance ?? null;
  if (maintenance !== null && maintenance !== lastSeen) {
    lastSeen = maintenance;
    revalidatePath('/', 'layout');
  }
  return Response.json({ maintenance }, { headers: { 'Cache-Control': 'no-store' } });
};

const digest = (value: string) => createHash('sha256').update(value).digest();

/** Sent by the backend after an admin save: clears everything the shop has saved, so the change shows at once. */
export const POST = (request: Request) => {
  const secret = process.env.SHOP_REFRESH_SECRET;
  const sent = request.headers.get('x-refresh-secret');
  if (!secret || !sent || !timingSafeEqual(digest(sent), digest(secret))) return new Response(null, { status: 401 });
  revalidatePath('/', 'layout');
  return new Response(null, { status: 204 });
};

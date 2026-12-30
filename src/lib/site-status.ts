import type { TrackingIds } from '@/app/_seo/trackingScript';
import type { ShopContact } from '@/components/shop-contact';

// Server only: is the shop live or under maintenance (admin: Settings, Website Status)?

const API_BASE_URL = (
  process.env.API_BASE_URL_INTERNAL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  'http://localhost:3000/v1'
).replace(/\/+$/, '');

export type SiteStatus = {
  maintenance: boolean;
  logo: string;
  contact: ShopContact;
  /** Only sent under maintenance. */
  tracking?: TrackingIds | null;
};

/** The product WordPress knew by this number. null when there is none, undefined when it could not be read. */
export const getSlugByWordPressId = async (id: string): Promise<string | null | undefined> => {
  try {
    const res = await fetch(`${API_BASE_URL}/products/woocommerce_gpf_${id}`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(3000),
    });
    if (res.ok) return ((await res.json()) as { slug: string }).slug;
    return res.status === 404 ? null : undefined;
  } catch {
    return undefined;
  }
};

/** Asked fresh every time. null when it could not be read. */
export const getSiteStatus = async (): Promise<SiteStatus | null> => {
  try {
    const res = await fetch(`${API_BASE_URL}/settings/status`, {
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    return res.ok ? ((await res.json()) as SiteStatus) : null;
  } catch {
    return null;
  }
};

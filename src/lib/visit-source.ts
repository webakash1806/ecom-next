// Remembers where a buyer came from, so an order placed next week still counts for today's ad.
// Saved in our own database with the order; see VisitSource in the backend's sale.rules.ts.

const STORAGE_KEY = 'etasi:visit-source';
const REMEMBER_MS = 90 * 24 * 60 * 60 * 1000;

/** Pages a buyer lands on when coming back from a payment or sign-in, which is not a new visit. */
const RETURN_PAGES = /^\/(payment|auth|checkout|order-confirmation|reset-password)(\/|$)/;

const CLICK_PARAMS = {
  gclid: 'gclid',
  gbraid: 'gbraid',
  wbraid: 'wbraid',
  fbclid: 'fbclid',
  utmSource: 'utm_source',
  utmMedium: 'utm_medium',
  utmCampaign: 'utm_campaign',
} as const;

type SavedVisit = Partial<Record<keyof typeof CLICK_PARAMS, string>> & {
  referrer?: string;
  landingPage: string;
  at: number;
};
export type VisitSource = Partial<Omit<SavedVisit, 'at'>> & {
  gaClientId?: string;
  gaSessionId?: string;
  fbp?: string;
  fbc?: string;
};

const readSaved = (): SavedVisit | null => {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as SavedVisit | null;
  return saved && Date.now() - saved.at < REMEMBER_MS ? saved : null;
};

/** "shop.example.co.in" and "example.co.in" are the same site to us; sign-in pages are not a source. */
const outsideSite = (referrer: string, ownHost: string): string | undefined => {
  let host: string;
  try {
    host = new URL(referrer).hostname;
  } catch {
    return undefined;
  }
  const isOurs =
    host === ownHost || host.endsWith(`.${ownHost}`) || ownHost.endsWith(`.${host}`);
  return !host || isOurs || host === 'accounts.google.com' ? undefined : host;
};

/** Call once when the shop opens. A visit without a source never replaces a known one. */
export const rememberVisit = (): void => {
  try {
    const { hostname, pathname, search } = window.location;
    if (RETURN_PAGES.test(pathname)) return;
    const params = new URLSearchParams(search);
    const clicks = Object.fromEntries(
      Object.entries(CLICK_PARAMS)
        .map(([key, name]) => [key, params.get(name)?.trim()])
        .filter(([, value]) => value)
    );
    const referrer = outsideSite(document.referrer, hostname);
    if (!referrer && !Object.keys(clicks).length && readSaved()) return;
    const visit: SavedVisit = { ...clicks, referrer, landingPage: pathname, at: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(visit));
  } catch {
    // Storage is off or full: the order is then saved without a source.
  }
};

const cookie = (pattern: RegExp): string | undefined =>
  document.cookie.split('; ').map((entry) => pattern.exec(entry)?.[1]).find(Boolean);

/** Sent with a new order. Never throws: an order matters more than its source. */
export const readVisitSource = (): VisitSource | undefined => {
  try {
    const { at, ...visit }: Partial<SavedVisit> = readSaved() ?? {};
    return {
      ...visit,
      gaClientId: cookie(/^_ga=GA\d\.\d\.(\d+\.\d+)$/),
      // Two formats are in use: GS1.1.<session>.… and GS2.1.s<session>$…
      gaSessionId: cookie(/^_ga_[A-Z0-9]+=GS\d\.\d\.s?(\d+)/),
      fbp: cookie(/^_fbp=(.+)$/),
      fbc:
        cookie(/^_fbc=(.+)$/) ??
        (at && visit.fbclid ? `fb.1.${at}.${visit.fbclid}` : undefined),
    };
  } catch {
    return undefined;
  }
};

/** The browser only knows for sure that there is no network; "online" can still mean no internet. */
export const isOffline = () => typeof window !== 'undefined' && navigator.onLine === false;

/** An order, for one, may have been saved although its answer got lost: never say just "try again". */
const whatNext = (method?: string) =>
  /^(get|head)$/i.test(method ?? 'get')
    ? 'Please try again in a minute.'
    : 'This may still have gone through, so please check before you try again.';

/** What to tell when a request got no answer at all. */
export const noAnswerMessage = (method?: string) =>
  isOffline()
    ? 'No internet connection. Check your Wi-Fi or mobile data, then try again.'
    : `Our server isn't answering right now. ${whatNext(method)}`;

/** What to tell when the server answered with an error and no message of its own. */
export const serverErrorMessage = (status: number, method?: string) =>
  `Our website has a problem (${status}). ${whatNext(method)}`;

/** Our own server, which may answer while the API behind it does not. */
export const doesShopAnswer = async () => {
  try {
    const answer = await fetch('/site-status/', {
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    });
    return answer.ok;
  } catch {
    return false;
  }
};

/**
 * Keeps a page for when the shop cannot be reached, shown by public/sw.js instead of the browser's
 * own error. Read again on each visit, at most once a day, so the contact details stay right.
 */
export const saveConnectionPage = async () => {
  if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
  try {
    await navigator.serviceWorker.register('/sw.js');
    await (await caches.open('connection-problem')).add('/connection-problem/');
  } catch {
    // Private windows may refuse; the browser's own error page is shown then.
  }
};

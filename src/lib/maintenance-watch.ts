// Browser only: moves a tab that is already open to the maintenance page.

let openPayments = 0;

/** Keeps the tab as it is while a payment window is open, so the payment can be confirmed. */
export const whilePaying =
  <Args extends unknown[], Result>(pay: (...args: Args) => Promise<Result>) =>
  async (...args: Args): Promise<Result> => {
    openPayments += 1;
    try {
      return await pay(...args);
    } finally {
      openPayments -= 1;
    }
  };

/** Reloads into the maintenance page if the shop's own server says it is on. */
export const checkSiteStatus = async (): Promise<void> => {
  if (openPayments) return;
  try {
    const res = await fetch('/site-status/', { cache: 'no-store' });
    const { maintenance } = (await res.json()) as { maintenance: boolean | null };
    if (maintenance && !openPayments) window.location.reload();
  } catch {
    // Offline or restarting: the next check tries again.
  }
};

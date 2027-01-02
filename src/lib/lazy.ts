import { type ComponentType, lazy as reactLazy } from 'react';

import { doesShopAnswer, isOffline } from './connection';

const WAITS_MS = [500, 1500, 3000, 5000, 10_000];
const RELOADED_KEY = 'page-reloaded-at';
const RELOAD_AGAIN_AFTER_MS = 60_000;

/** Why a page could not open: no network, no answer, an error as answer, or a missing file. */
export type PageLoadProblem = 'offline' | 'silent' | 'failing' | 'missing';

export class PageLoadError extends Error {
  readonly problem: PageLoadProblem;

  constructor(problem: PageLoadProblem) {
    super(`This page could not open: ${problem}`);
    this.name = 'PageLoadError';
    this.problem = problem;
  }
}

/** A file of the page's code did not come. Anything else is a real fault. */
export const isLoadFailure = (error: unknown) =>
  error instanceof Error &&
  (error.name === 'ChunkLoadError' || /loading (css )?chunk|dynamically imported module/i.test(error.message));

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** False when it reloaded less than a minute ago, so a file that is really broken cannot loop. */
export const reloadOnce = (): boolean => {
  if (Date.now() - Number(sessionStorage.getItem(RELOADED_KEY)) < RELOAD_AGAIN_AFTER_MS) return false;
  sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
  window.location.reload();
  return true;
};

/**
 * Loads a page's code, and waits and tries again when that fails. When the shop answers but the file
 * is gone, the tab is from before a deploy, so it reloads, at most once a minute.
 */
export const loadPage = async <T>(load: () => Promise<T>): Promise<T> => {
  const attempt = async () => {
    try {
      return { page: await load() };
    } catch (error) {
      if (!isLoadFailure(error)) throw error;
      return null;
    }
  };

  let result = await attempt();
  let isSilent = true;
  for (const ms of WAITS_MS) {
    if (result) break;
    // Long enough for a phone to find its network again.
    if (isOffline() && ms > 3000) break;
    await wait(ms);
    result = await attempt();
    if (result) break;
    isSilent = !(await doesShopAnswer());
    // Keeps the loading state until the reload takes over.
    if (!isSilent && reloadOnce()) return new Promise<never>(() => {});
  }
  if (result) return result.page;
  throw new PageLoadError(isOffline() ? 'offline' : isSilent ? 'silent' : 'missing');
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the same type as React's own `lazy`
type AnyComponent = ComponentType<any>;

/** React's `lazy`, for a page that may have to wait for its code. */
export const lazy = <T extends AnyComponent>(load: () => Promise<{ default: T }>) =>
  reactLazy(() => loadPage(load));

/** For a part the page can do without: it stays away instead of taking the whole page down. */
export const lazyPart = <T extends AnyComponent>(load: () => Promise<{ default: T }>) =>
  reactLazy(() =>
    load()
      .catch(() => wait(1500).then(load))
      .catch(() => ({ default: (() => null) as unknown as T }))
  );

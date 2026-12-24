import { useSyncExternalStore } from 'react';

const subscribe = () => () => {};

/**
 * False on the server and while the browser takes over the server's page, true from then on.
 * Anything the server cannot know (saved choices, random codes) must wait for true, or React
 * throws the server's page away and draws it again (error #418).
 */
export const useHydrated = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

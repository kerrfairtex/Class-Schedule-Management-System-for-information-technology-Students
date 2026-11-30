'use client';

import { useSyncExternalStore } from 'react';

const subscribeNothing = () => () => {};

/** `false` during SSR and hydration, `true` once rendering on the client. */
export function useIsClient(): boolean {
  return useSyncExternalStore(subscribeNothing, () => true, () => false);
}

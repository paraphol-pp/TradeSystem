'use client';

import { useSyncExternalStore } from 'react';

/** Live `matchMedia`. `serverValue` is what the server render assumes (the client corrects it right after hydration). */
export function useMediaQuery(query: string, serverValue = true): boolean {
  return useSyncExternalStore(
    (notify) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', notify);
      return () => m.removeEventListener('change', notify);
    },
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

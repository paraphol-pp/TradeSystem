'use client';

import { useSyncExternalStore } from 'react';

function subscribe(notify: () => void) {
  const timer = setInterval(notify, 10_000);
  return () => clearInterval(timer);
}

const minute = () => Math.floor(Date.now() / 60_000);

/** เวลาปัจจุบันระดับนาที; ฝั่ง server คืน null เพื่อไม่ให้ hydration ต่างกัน */
export function useNow(): Date | null {
  const value = useSyncExternalStore<number | null>(subscribe, minute, () => null);
  return value === null ? null : new Date(value * 60_000);
}

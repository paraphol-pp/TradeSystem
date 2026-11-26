'use client';

/** ค่าที่เก็บใน localStorage ของเบราว์เซอร์นี้ อ่านฝั่ง client เท่านั้น (กัน hydration ต่างกัน) */
import { useSyncExternalStore } from 'react';

export function createLocalStore<T>(key: string, initial: T, parse: (value: unknown) => T) {
  const listeners = new Set<() => void>();
  let memory: string | null = null; // ใช้เมื่อเบราว์เซอร์ปิด storage
  let cacheRaw: string | null = null;
  let cache: T = initial;

  const readRaw = (): string | null => {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return memory;
    }
  };

  const get = (): T => {
    const raw = readRaw();
    if (raw !== cacheRaw) {
      cacheRaw = raw;
      try {
        cache = raw ? parse(JSON.parse(raw)) : initial;
      } catch {
        cache = initial;
      }
    }
    return cache;
  };

  const subscribe = (notify: () => void) => {
    listeners.add(notify);
    window.addEventListener('storage', notify);
    return () => {
      listeners.delete(notify);
      window.removeEventListener('storage', notify);
    };
  };

  const set = (next: T) => {
    const raw = JSON.stringify(next);
    memory = raw;
    try {
      window.localStorage.setItem(key, raw);
    } catch {
      // storage ถูกปิด: ใช้ค่าในหน่วยความจำจนกว่าจะปิดแท็บ
    }
    listeners.forEach((notify) => notify());
  };

  return { get, set, use: (): T => useSyncExternalStore(subscribe, get, () => initial) };
}

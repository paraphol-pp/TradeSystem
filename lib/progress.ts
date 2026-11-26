'use client';

/** ความคืบหน้าที่ผู้ใช้ติ๊กเอง: บทที่อ่านแล้ว และขั้นของ roadmap ที่ผ่าน */
import { createLocalStore } from './local-store';

export interface Progress {
  lessons: string[];
  steps: number[];
}

const store = createLocalStore<Progress>('ts.v1.progress', { lessons: [], steps: [] }, (value) => {
  const v = value as Partial<Progress>;
  return {
    lessons: Array.isArray(v?.lessons) ? v.lessons.filter((x): x is string => typeof x === 'string') : [],
    steps: Array.isArray(v?.steps) ? v.steps.filter((x): x is number => typeof x === 'number') : [],
  };
});

const toggle = <T>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);

export const toggleLesson = (id: string) => store.set({ ...store.get(), lessons: toggle(store.get().lessons, id) });
export const toggleStep = (index: number) => store.set({ ...store.get(), steps: toggle(store.get().steps, index) });
export const useProgress = (): Progress => store.use();

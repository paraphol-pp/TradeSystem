'use client';

/** ค่าที่ผู้ใช้เลือก */
import { createLocalStore } from './local-store';
import { STYLE_ORDER, type Style } from './styles';

export interface Settings {
  style: Style;
}

const DEFAULT: Settings = { style: 'day' };

const store = createLocalStore<Settings>('ts.v1.settings', DEFAULT, (value) => {
  const style = (value as Partial<Settings>)?.style as Style;
  return { style: STYLE_ORDER.includes(style) ? style : DEFAULT.style };
});

export const updateSettings = (patch: Partial<Settings>) => store.set({ ...store.get(), ...patch });
export const useSettings = (): Settings => store.use();

import type { TF } from './chart/types';

export type Style = 'scalp' | 'day' | 'swing';

export interface StyleInfo {
  label: string;
  /** TF ที่ใช้ดูทิศ */
  bias: TF;
  /** TF ใหญ่ที่เช็กประกอบ (ถ้ามี) */
  check?: TF;
  /** TF ที่ใช้หาโซน */
  zone: TF;
  /** TF ที่ใช้หาจุดเข้า = TF พื้นฐานของข้อมูลเคส */
  entry: TF;
  /** จำนวนแท่ง entry TF ต่อ 1 แท่งของแต่ละ TF */
  factors: Partial<Record<TF, number>>;
  hold: string;
}

export const STYLES: Record<Style, StyleInfo> = {
  scalp: { label: 'Scalp', bias: 'H1', zone: 'M15', entry: 'M5', factors: { M5: 1, M15: 3, H1: 12 }, hold: 'นาที–ชั่วโมง' },
  day: { label: 'Day', bias: 'H4', check: 'D1', zone: 'H1', entry: 'M15', factors: { M15: 1, H1: 4, H4: 16 }, hold: 'จบในวัน' },
  swing: { label: 'Swing', bias: 'D1', check: 'W1', zone: 'H4', entry: 'H1', factors: { H1: 1, H4: 4, D1: 24 }, hold: 'หลายวัน' },
};

export const STYLE_ORDER: Style[] = ['scalp', 'day', 'swing'];

export function factorFor(style: Style, tf: TF): number {
  const factor = STYLES[style].factors[tf];
  if (!factor) throw new Error(`TF ${tf} is not part of style ${style}`);
  return factor;
}

/** แทน {bias} {zone} {entry} ในข้อความด้วยชื่อ TF ของสไตล์ที่เลือก */
export function fillTf(text: string, style: Style): string {
  const s = STYLES[style];
  return text.replace(/\{(bias|zone|entry)\}/g, (_, key: 'bias' | 'zone' | 'entry') => s[key]);
}

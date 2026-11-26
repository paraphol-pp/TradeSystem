import type { Candle } from './types';

/**
 * รวมแท่ง base เป็น TF ใหญ่ กลุ่มสุดท้ายที่ยังไม่ครบจะเป็น "แท่งที่กำลังก่อตัว"
 * จึงใช้กับข้อมูลที่ตัดถึง revealTo ได้โดยไม่เห็นอนาคต
 */
export function aggregate(base: Candle[], factor: number): Candle[] {
  if (factor === 1) return base;
  const out: Candle[] = [];
  for (let i = 0; i < base.length; i += factor) {
    const group = base.slice(i, i + factor);
    out.push({
      o: group[0].o,
      h: Math.max(...group.map((c) => c.h)),
      l: Math.min(...group.map((c) => c.l)),
      c: group[group.length - 1].c,
    });
  }
  return out;
}

/** แท่ง base ลำดับที่ bar อยู่ในแท่งลำดับไหนของ TF ใหญ่ */
export const toView = (bar: number, factor: number) => Math.floor(bar / factor);

/** แท่ง base สุดท้ายที่ปิดแท่ง TF ใหญ่ลำดับ viewIndex */
export const closeBarOf = (viewIndex: number, factor: number) => (viewIndex + 1) * factor - 1;

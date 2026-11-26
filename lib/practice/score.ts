/** เกณฑ์ตรวจสนามฝึก (PLAN.md หัวข้อ 10) */
export interface ZoneShape {
  top: number;
  bottom: number;
}

export type Grade = 'pass' | 'near' | 'fail';

export interface Score {
  grade: Grade;
  messages: string[];
}

const EPS = 1e-9;

/**
 * ผ่าน: จุดกลางต่างจากเฉลย <= 0.5×ATR และความสูง <= 2×max(ความสูงเฉลย, 0.5×ATR)
 * เกือบถูก: จุดกลางต่าง <= 1×ATR (ความสูงยังต้องไม่เกินเกณฑ์)
 */
export function scoreZone(user: ZoneShape, answer: ZoneShape, atr: number): Score {
  const mid = (z: ZoneShape) => (z.top + z.bottom) / 2;
  const height = (z: ZoneShape) => z.top - z.bottom;
  const offset = mid(user) - mid(answer);
  const maxHeight = 2 * Math.max(height(answer), 0.5 * atr);

  const tooWide = height(user) > maxHeight + EPS;
  const distance = Math.abs(offset);
  const grade: Grade = tooWide || distance > atr + EPS ? 'fail' : distance > 0.5 * atr + EPS ? 'near' : 'pass';

  const messages: string[] = [];
  if (tooWide) messages.push('โซนกว้างเกินไป — ใช้แค่จากปลายไส้ถึงขอบเนื้อของจุดที่กลับตัว');
  if (distance > 0.5 * atr + EPS) {
    messages.push(offset > 0 ? 'โซนอยู่สูงกว่าจุดที่ราคากลับตัวจริง' : 'โซนอยู่ต่ำกว่าจุดที่ราคากลับตัวจริง');
  }
  if (!messages.length) messages.push('ตำแหน่งและความกว้างใช้ได้');
  return { grade, messages };
}

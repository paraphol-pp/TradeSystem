/**
 * ช่วงแท่งที่มองเห็น (ซูม/เลื่อนแบบ TradingView)
 * offset = จำนวนแท่งล่าสุดที่เลื่อนออกไปทางขวา; 0 = ชิดแท่งล่าสุด
 * ไม่มีทางเลื่อนไปเห็นอนาคต เพราะข้อมูลที่ส่งเข้ากราฟถูกตัดไว้แล้ว
 */
export interface Viewport {
  count: number;
  offset: number;
}

export const MIN_COUNT = 12;

export function clampViewport(v: Viewport, total: number, maxCount: number): Viewport {
  const upper = Math.max(1, Math.min(total, maxCount));
  const lower = Math.min(MIN_COUNT, upper);
  const count = Math.round(Math.max(lower, Math.min(upper, v.count)));
  const offset = Math.round(Math.max(0, Math.min(total - count, v.offset)));
  return { count, offset };
}

/** ซูมโดยให้แท่งที่อยู่ใต้จุด anchor (0 = ซ้ายสุด, 1 = ขวาสุด) อยู่ที่เดิม; factor > 1 = ซูมออก */
export function zoomViewport(v: Viewport, factor: number, anchor: number, total: number, maxCount: number): Viewport {
  const count = clampViewport({ count: v.count * factor, offset: 0 }, total, maxCount).count;
  const barAtAnchor = total - v.offset - v.count + anchor * v.count;
  const start = barAtAnchor - anchor * count;
  return clampViewport({ count, offset: total - count - start }, total, maxCount);
}

/** bars > 0 = เลื่อนย้อนไปดูอดีต */
export function panViewport(v: Viewport, bars: number, total: number, maxCount: number): Viewport {
  return clampViewport({ count: v.count, offset: v.offset + bars }, total, maxCount);
}

export const firstVisible = (v: Viewport, total: number) => total - v.offset - v.count;

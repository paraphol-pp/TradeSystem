import type { Candle } from './types';

export const ATR_PERIOD = 14;

/** ATR แบบ Wilder; ช่วงต้นที่ข้อมูลยังไม่ครบใช้ค่าเฉลี่ยเท่าที่มี */
export function atr(candles: Candle[], period = ATR_PERIOD): number[] {
  const out: number[] = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    const prev = i > 0 ? candles[i - 1].c : c.o;
    const tr = Math.max(c.h - c.l, Math.abs(c.h - prev), Math.abs(c.l - prev));
    if (i < period) {
      sum += tr;
      out.push(sum / (i + 1));
    } else {
      out.push((out[i - 1] * (period - 1) + tr) / period);
    }
  }
  return out;
}

export function lastAtr(candles: Candle[], period = ATR_PERIOD): number {
  const values = atr(candles, period);
  return values[values.length - 1] ?? 0;
}

/** EMA ของราคาปิด เริ่มด้วย SMA; ยังไม่ครบ period คืน null */
export function ema(candles: Candle[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  const k = 2 / (period + 1);
  let sum = 0;
  let prev = 0;
  for (let i = 0; i < candles.length; i++) {
    const close = candles[i].c;
    if (i < period - 1) {
      sum += close;
      out.push(null);
    } else if (i === period - 1) {
      prev = (sum + close) / period;
      out.push(prev);
    } else {
      prev = close * k + prev * (1 - k);
      out.push(prev);
    }
  }
  return out;
}

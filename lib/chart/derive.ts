/**
 * คำนวณตัวเลขของ annotation จากข้อมูลแท่งเทียนจริง
 * เนื้อหาใช้ฟังก์ชันเหล่านี้ จึงไม่มีตัวเลขที่พิมพ์มือแล้วไม่ตรงกราฟ
 */
import { aggregate, toView } from './aggregate';
import { isSwingHigh, isSwingLow, swingPoints } from './detect';
import { round2 } from './generate';
import { lastAtr } from './indicators';
import type { Candle, PositionAnnotation, Side, SwingLabel, TF } from './types';

/** buffer หลัง invalidation เป็นสัดส่วนของ ATR */
export const SL_BUFFER_ATR = 0.2;

export type SrRole = 'support' | 'resistance';

/**
 * ขอบโซนจากแท่งที่แตะ
 * แนวรับ: ล่าง = ไส้ต่ำสุด, บน = ขอบเนื้อต่ำสุด
 * แนวต้าน: บน = ไส้สูงสุด, ล่าง = ขอบเนื้อสูงสุด
 */
export function srEdges(touchCandles: Candle[], role: SrRole): { top: number; bottom: number } {
  if (role === 'support') {
    return {
      bottom: Math.min(...touchCandles.map((c) => c.l)),
      top: Math.min(...touchCandles.map((c) => Math.min(c.o, c.c))),
    };
  }
  return {
    top: Math.max(...touchCandles.map((c) => c.h)),
    bottom: Math.max(...touchCandles.map((c) => Math.max(c.o, c.c))),
  };
}

export function srZoneFromTouches(base: Candle[], factor: number, touches: number[], role: SrRole) {
  const view = aggregate(base, factor);
  return srEdges(touches.map((t) => view[toView(t, factor)]), role);
}

/**
 * ขอบโซน demand/supply (ทุก index เป็นแท่งของ TF โซน)
 * ขอบใกล้ = ขอบเนื้อสุดของ base; ขอบไกล = ไส้สุดของ base+ขาออก
 * และรวมขาเข้าด้วยเมื่อขาเข้าสวนทางกับขาออก (drop-base-rally / rally-base-drop)
 */
export function demandSupplyEdges(view: Candle[], legIn: number, start: number, end: number, legOutEnd: number, role: 'demand' | 'supply') {
  const up = role === 'demand';
  const baseCandles = view.slice(start, end + 1);
  const legInDown = view[start].o < view[legIn].o;
  const reversal = up ? legInDown : !legInDown;
  const far = [...(reversal ? view.slice(legIn, start) : []), ...baseCandles, ...view.slice(end + 1, legOutEnd + 1)];
  const proximal = up ? Math.max(...baseCandles.map((c) => Math.max(c.o, c.c))) : Math.min(...baseCandles.map((c) => Math.min(c.o, c.c)));
  const distal = up ? Math.min(...far.map((c) => c.l)) : Math.max(...far.map((c) => c.h));
  return up ? { top: proximal, bottom: distal } : { top: distal, bottom: proximal };
}

/** label ของ swing ที่แท่ง bar เทียบกับ swing ชนิดเดียวกันก่อนหน้าบน TF นั้น */
export function swingLabelAt(base: Candle[], factor: number, bar: number, side: 'high' | 'low'): SwingLabel {
  const view = aggregate(base, factor);
  const i = toView(bar, factor);
  const isPivot = side === 'high' ? isSwingHigh : isSwingLow;
  if (!isPivot(view, i)) throw new Error(`bar ${bar} is not a swing ${side} at factor ${factor}`);
  let j = i - 1;
  while (j >= 0 && !isPivot(view, j)) j--;
  if (j < 0) throw new Error(`bar ${bar}: no earlier swing ${side} to compare with`);
  if (side === 'high') return view[i].h > view[j].h ? 'HH' : 'LH';
  return view[i].l > view[j].l ? 'HL' : 'LL';
}

/** swing high/low ที่ยืนยันแล้วล่าสุดซึ่งอยู่เลยราคาเข้า = เป้า TP */
export function targetSwing(base: Candle[], factor: number, upToBar: number, entry: number, side: Side): number | null {
  const view = aggregate(base.slice(0, upToBar + 1), factor);
  // แท่งสุดท้ายอาจยังไม่ปิด จึงนับเฉพาะแท่งที่ปิดครบ
  const closed = Math.floor((upToBar + 1) / factor);
  const { highs, lows } = swingPoints(view, closed - 1);
  const list = side === 'long' ? highs : lows;
  for (let k = list.length - 1; k >= 0; k--) {
    const price = side === 'long' ? view[list[k]].h : view[list[k]].l;
    if (side === 'long' ? price > entry : price < entry) return price;
  }
  return null;
}

/** ตำแหน่งตามกฎร่วม: เข้าที่ราคาปิดแท่งยืนยัน, SL เลยจุดยกเลิก + buffer */
export function buildPosition(args: {
  id: string;
  tf: TF;
  base: Candle[];
  triggerBar: number;
  side: Side;
  invalidation: number;
  tp: number;
}): PositionAnnotation {
  const { id, tf, base, triggerBar, side, invalidation, tp } = args;
  const atr = lastAtr(base.slice(0, triggerBar + 1));
  const buffer = atr * SL_BUFFER_ATR;
  return {
    id,
    tf,
    kind: 'position',
    side,
    triggerBar,
    entry: base[triggerBar].c,
    sl: round2(side === 'long' ? invalidation - buffer : invalidation + buffer),
    tp: round2(tp),
    invalidation,
  };
}

export function riskReward(p: Pick<PositionAnnotation, 'entry' | 'sl' | 'tp'>): number {
  const risk = Math.abs(p.entry - p.sl);
  return risk === 0 ? 0 : Math.abs(p.tp - p.entry) / risk;
}

export type Outcome = 'win' | 'loss' | 'open' | 'ambiguous';

/** เดินแท่งหลังเข้าไม้ว่าโดน TP หรือ SL ก่อน */
export function outcomeOf(base: Candle[], p: PositionAnnotation): { outcome: Outcome; bar: number } {
  for (let i = p.triggerBar + 1; i < base.length; i++) {
    const c = base[i];
    const hitSl = p.side === 'long' ? c.l <= p.sl : c.h >= p.sl;
    const hitTp = p.side === 'long' ? c.h >= p.tp : c.l <= p.tp;
    if (hitSl && hitTp) return { outcome: 'ambiguous', bar: i };
    if (hitSl) return { outcome: 'loss', bar: i };
    if (hitTp) return { outcome: 'win', bar: i };
  }
  return { outcome: 'open', bar: base.length - 1 };
}

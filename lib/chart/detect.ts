/**
 * ตัวตรวจจับรูปแบบตาม "นิยามกลาง" ของเว็บ (PLAN.md หัวข้อ 6)
 * ใช้ทั้งตรวจเนื้อหาและตรวจคำตอบของผู้ฝึก
 */
import type { Candle, CandlePattern, Dir, Side } from './types';

/** จำนวนแท่งซ้าย/ขวาที่ต้องต่ำกว่า (หรือสูงกว่า) จึงเป็น swing */
export const PIVOT_N = 2;

export function isSwingHigh(cs: Candle[], i: number, n = PIVOT_N): boolean {
  if (i - n < 0 || i + n >= cs.length) return false;
  for (let d = 1; d <= n; d++) {
    if (!(cs[i - d].h < cs[i].h && cs[i + d].h < cs[i].h)) return false;
  }
  return true;
}

export function isSwingLow(cs: Candle[], i: number, n = PIVOT_N): boolean {
  if (i - n < 0 || i + n >= cs.length) return false;
  for (let d = 1; d <= n; d++) {
    if (!(cs[i - d].l > cs[i].l && cs[i + d].l > cs[i].l)) return false;
  }
  return true;
}

/** swing ที่ยืนยันแล้ว ณ แท่ง upTo (ต้องมีแท่งทางขวาครบ) */
export function swingPoints(cs: Candle[], upTo = cs.length - 1): { highs: number[]; lows: number[] } {
  const seen = cs.slice(0, upTo + 1);
  const highs: number[] = [];
  const lows: number[] = [];
  for (let i = 0; i < seen.length; i++) {
    if (isSwingHigh(seen, i)) highs.push(i);
    if (isSwingLow(seen, i)) lows.push(i);
  }
  return { highs, lows };
}

export type Trend = 'up' | 'down' | 'range' | 'unknown';

/** ขาขึ้น = swing high และ low ล่าสุดยกขึ้น; ขาลง = ลดลงทั้งคู่ */
export function trendAt(cs: Candle[], upTo = cs.length - 1): Trend {
  const { highs, lows } = swingPoints(cs, upTo);
  if (highs.length < 2 || lows.length < 2) return 'unknown';
  const [h1, h2] = highs.slice(-2).map((i) => cs[i].h);
  const [l1, l2] = lows.slice(-2).map((i) => cs[i].l);
  if (h2 > h1 && l2 > l1) return 'up';
  if (h2 < h1 && l2 < l1) return 'down';
  return 'range';
}

export interface Fvg {
  mid: number;
  dir: Dir;
  top: number;
  bottom: number;
}

export function fvgAt(cs: Candle[], mid: number): Fvg | null {
  const first = cs[mid - 1];
  const third = cs[mid + 1];
  if (!first || !third) return null;
  if (first.h < third.l) return { mid, dir: 'up', top: third.l, bottom: first.h };
  if (first.l > third.h) return { mid, dir: 'down', top: first.l, bottom: third.h };
  return null;
}

export function fvgs(cs: Candle[]): Fvg[] {
  const out: Fvg[] = [];
  for (let i = 1; i < cs.length - 1; i++) {
    const gap = fvgAt(cs, i);
    if (gap) out.push(gap);
  }
  return out;
}

/** แท่งแรกตั้งแต่ start ที่ "ปิด" เลยระดับ; ไม่มีคืน -1 */
export function firstCloseBeyond(cs: Candle[], level: number, start: number, dir: Dir): number {
  for (let i = Math.max(0, start); i < cs.length; i++) {
    if (dir === 'up' ? cs[i].c > level : cs[i].c < level) return i;
  }
  return -1;
}

const isBull = (c: Candle) => c.c > c.o;
const isBear = (c: Candle) => c.c < c.o;

/** แท่งสีสวนแท่งสุดท้ายก่อนขาที่ปิดเบรกที่ breakBar; ไม่พบคืน -1 */
export function orderBlockIndex(cs: Candle[], breakBar: number, dir: Dir): number {
  for (let i = breakBar - 1; i >= 0; i--) {
    if (dir === 'up' ? isBear(cs[i]) : isBull(cs[i])) return i;
  }
  return -1;
}

/** ไส้ด้านปฏิเสธ >= 2 เท่าของเนื้อ และ >= 60% ของทั้งแท่ง */
export function isPinBar(c: Candle, side: Side): boolean {
  const range = c.h - c.l;
  if (range <= 0) return false;
  const body = Math.abs(c.c - c.o);
  const wick = side === 'long' ? Math.min(c.o, c.c) - c.l : c.h - Math.max(c.o, c.c);
  return wick >= 2 * body - 1e-9 && wick >= 0.6 * range - 1e-9;
}

/** เนื้อแท่งใหม่สีตรงข้าม กลืนเนื้อแท่งก่อนทั้งหมด */
export function isEngulfing(prev: Candle, cur: Candle, side: Side): boolean {
  if (side === 'long') return isBear(prev) && isBull(cur) && cur.o <= prev.c && cur.c >= prev.o;
  return isBull(prev) && isBear(cur) && cur.o >= prev.c && cur.c <= prev.o;
}

export function isInsideBar(prev: Candle, cur: Candle): boolean {
  return cur.h <= prev.h && cur.l >= prev.l;
}

export function matchesPattern(cs: Candle[], i: number, pattern: CandlePattern, side: Side): boolean {
  const cur = cs[i];
  if (!cur) return false;
  if (pattern === 'pin') return isPinBar(cur, side);
  const prev = cs[i - 1];
  if (!prev) return false;
  return pattern === 'engulfing' ? isEngulfing(prev, cur, side) : isInsideBar(prev, cur);
}

/** แท่ง i ปิดเลย swing ที่ยืนยันแล้วล่าสุดเป็นครั้งแรก (CHoCH บน TF เข้า) */
export function breaksLastSwing(cs: Candle[], i: number, side: Side): boolean {
  const { highs, lows } = swingPoints(cs, i - 1);
  const list = side === 'long' ? highs : lows;
  const j = list[list.length - 1];
  if (j === undefined) return false;
  const level = side === 'long' ? cs[j].h : cs[j].l;
  return firstCloseBeyond(cs, level, j + 1, side === 'long' ? 'up' : 'down') === i;
}

export type Confirmation = 'pin' | 'engulfing' | 'choch';

/** แท่งยืนยันของเว็บ: pin bar / engulfing / CHoCH */
export function confirmationAt(cs: Candle[], i: number, side: Side): Confirmation | null {
  if (matchesPattern(cs, i, 'pin', side)) return 'pin';
  if (matchesPattern(cs, i, 'engulfing', side)) return 'engulfing';
  if (breaksLastSwing(cs, i, side)) return 'choch';
  return null;
}

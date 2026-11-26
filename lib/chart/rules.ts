/**
 * เงื่อนไขของแต่ละท่า (PLAN.md หัวข้อ 7): เคสที่บอกว่า "เข้า" ต้องครบจริง
 * เคสที่บอกว่า "ไม่ควรเข้า" ต้องขาดข้อที่ระบุจริง
 * ข้อความ error เขียนฝั่ง buy; ฝั่ง sell กลับด้านเอง
 */
import type { CaseStudy, Decision, SetupId } from '../content-types';
import { STYLES } from '../styles';
import { aggregate, toView } from './aggregate';
import { outcomeOf, riskReward, targetSwing } from './derive';
import { confirmationAt, firstCloseBeyond, swingPoints, trendAt } from './detect';
import { generate } from './generate';
import { ema, lastAtr } from './indicators';
import { factorBetween } from './timeframe';
import type { Annotation, Candle, PositionAnnotation, Side, ZoneAnnotation } from './types';
import { validateAnnotation, validateShown, type ScenarioContext } from './validate';

/** นับว่า "เพิ่งแตะโซน" ถ้าแตะภายในกี่แท่งเข้าก่อนแท่งยืนยัน */
export const TOUCH_LOOKBACK = 3;

type Zone = Pick<ZoneAnnotation, 'top' | 'bottom' | 'touches' | 'tf'>;

const EPS = 0.011;
const same = (a: number, b: number) => Math.abs(a - b) <= EPS;

const touchesZone = (c: Candle, zone: Zone, side: Side) => (side === 'long' ? c.l <= zone.top : c.h >= zone.bottom);

/** โซนถูกเบรก (TF โซนปิดทะลุ) ตั้งแต่หลังจุดสัมผัสสุดท้ายจนถึงแท่ง upTo หรือไม่ */
export function zoneBroken(base: Candle[], factor: number, zone: Zone, side: Side, upTo: number, from?: number): boolean {
  const view = aggregate(base.slice(0, upTo + 1), factor);
  const closed = view.slice(0, Math.floor((upTo + 1) / factor));
  const start = from ?? toView(Math.max(...(zone.touches ?? [0])), factor) + 1;
  return firstCloseBeyond(closed, side === 'long' ? zone.bottom : zone.top, start, side === 'long' ? 'down' : 'up') >= 0;
}

/** แท่ง base แรกที่ราคากลับมาแตะโซน หลังโซนถูกยืนยันและราคาเคยออกห่างแล้ว */
export function firstReturnTouch(base: Candle[], zone: Zone, side: Side, from: number, upTo: number): number {
  let left = false;
  for (let i = from; i <= upTo; i++) {
    const touching = touchesZone(base[i], zone, side);
    if (!touching) left = true;
    else if (left) return i;
  }
  return -1;
}

/**
 * ตัดสินใจ ณ แท่ง upTo ตามกฎของเว็บ
 * เข้า = แตะโซน + มีแท่งยืนยัน / รอ = ยังไม่ครบแต่โซนยังดี / ไม่เข้า = โซนพังแล้ว
 */
export function decide(base: Candle[], factor: number, zone: Zone, side: Side, upTo: number): Decision {
  if (zoneBroken(base, factor, zone, side, upTo)) return 'skip';
  const recent = base.slice(Math.max(0, upTo - TOUCH_LOOKBACK), upTo + 1);
  const touched = recent.some((c) => touchesZone(c, zone, side));
  return touched && confirmationAt(base, upTo, side) ? 'enter' : 'wait';
}

// ---------------------------------------------------------------- ส่วนที่ทุกท่าใช้ร่วมกัน

function setupContext(c: CaseStudy, base: Candle[]) {
  const info = STYLES[c.style];
  const zf = factorBetween(c.spec.baseTF, info.zone);
  const bf = factorBetween(c.spec.baseTF, info.bias);
  const t = c.decisionBar;
  const long = c.side === 'long';
  const zoneView = aggregate(base.slice(0, t + 1), zf);
  /** จำนวนแท่ง TF โซนที่ปิดครบ ณ ตอนตัดสินใจ */
  const closed = Math.floor((t + 1) / zf);
  const atr = lastAtr(zoneView);
  const find = <K extends Annotation['kind']>(kind: K, id?: string) =>
    c.annotations.find((a) => a.kind === kind && (!id || a.id === id)) as Extract<Annotation, { kind: K }> | undefined;
  /** ราคาด้านที่สวนไม้: low ของแท่งสำหรับ buy */
  const against = (x: Candle) => (long ? x.l : x.h);
  const worst = (from: number, to: number) => {
    const part = base.slice(from, to + 1);
    return long ? Math.min(...part.map((x) => x.l)) : Math.max(...part.map((x) => x.h));
  };
  /** ราคาแตะระดับ (หรือเลยไปอีกฝั่ง) */
  const reaches = (x: Candle, level: number) => (long ? x.l <= level : x.h >= level);
  return { c, base, info, zf, bf, t, long, zoneView, closed, atr, find, against, worst, reaches };
}

type Ctx = ReturnType<typeof setupContext>;

function firstBar(from: number, to: number, hit: (bar: number) => boolean): number {
  for (let i = Math.max(0, from); i <= to; i++) if (hit(i)) return i;
  return -1;
}

/** ก่อนแท่งตัดสินใจ (หรือรวมแท่งนั้นในเคสไม่เข้า) ต้องยังไม่มีแท่งยืนยันตั้งแต่แตะ */
function quiet(x: Ctx, from: number, to: number): string[] {
  const errors: string[] = [];
  if (from < 0) return errors;
  for (let i = from; i <= to; i++) {
    const found = confirmationAt(x.base, i, x.c.side);
    if (found) errors.push(`bar ${i} is already a ${found} confirmation, before the case says there is one`);
  }
  return errors;
}

function biasNotAgainst(x: Ctx): string[] {
  const view = aggregate(x.base.slice(0, x.t + 1), x.bf).slice(0, Math.floor((x.t + 1) / x.bf));
  const trend = trendAt(view);
  return trend === (x.long ? 'down' : 'up') ? [`entry is against the ${x.info.bias} trend (${trend})`] : [];
}

/** ข้อร่วมของเคสที่เข้าไม้: แท่งยืนยัน, จุดยกเลิก, TP */
function entryChecks(x: Ctx, invalidation: number, target: number | null | (number | null)[]): string[] {
  const errors: string[] = [];
  const position = x.find('position');
  if (!position) return ['missing position'];
  if (!confirmationAt(x.base, x.t, x.c.side)) errors.push('trigger candle is not a confirmation candle');
  if (!same(position.invalidation, invalidation)) errors.push(`invalidation should be ${invalidation}`);
  const targets = (Array.isArray(target) ? target : [target]).filter((v): v is number => v !== null);
  if (!targets.some((v) => same(v, position.tp))) errors.push(`TP should be one of [${targets.join(', ')}], got ${position.tp}`);
  return errors;
}

/** เคสไม่เข้าต้องระบุข้อที่ขาดตรงกับที่ท่านี้ตรวจได้ */
function missingIs(x: Ctx, id: string): string[] {
  return x.c.missing?.join() === id ? [] : [`this setup only has rules for missing ["${id}"]`];
}

const previousSwing = (x: Ctx) => targetSwing(x.base, x.zf, x.t, x.base[x.t].c, x.c.side);

/** swing high (buy) บน TF โซนที่ยืนยันแล้วทั้งหมด */
function oppositeSwings(x: Ctx): number[] {
  const { highs, lows } = swingPoints(x.zoneView, x.closed - 1);
  return (x.long ? highs : lows).map((i) => (x.long ? x.zoneView[i].h : x.zoneView[i].l));
}

const confirmedBar = (x: Ctx, bar: number) => x.zf * (toView(bar, x.zf) + 3) - 1;

// ---------------------------------------------------------------- รายท่า

function srBounce(x: Ctx): string[] {
  const role = x.long ? 'support' : 'resistance';
  const zone = x.c.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone' && a.role === role && a.tf === x.info.zone);
  if (!zone) return [`sr-bounce needs a ${role} zone on ${x.info.zone}`];
  const errors: string[] = [];
  const touch = firstReturnTouch(x.base, zone, x.c.side, confirmedBar(x, Math.max(...zone.touches!)), x.t);
  if (touch < 0) errors.push('price never returns to the zone before the decision');
  if (zoneBroken(x.base, x.zf, zone, x.c.side, x.t)) errors.push('zone is already broken at the decision');
  errors.push(...quiet(x, touch, x.c.verdict === 'no-trade' ? x.t : x.t - 1));
  if (x.c.verdict === 'no-trade') return [...errors, ...missingIs(x, 'confirm')];

  if (!x.base.slice(x.t - TOUCH_LOOKBACK, x.t + 1).some((c) => touchesZone(c, zone, x.c.side))) errors.push('price is not touching the zone at the trigger');
  const invalidation = x.long ? Math.min(zone.bottom, x.base[x.t].l) : Math.max(zone.top, x.base[x.t].h);
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, invalidation, previousSwing(x))];
}

function breakRetest(x: Ctx): string[] {
  const zone = x.find('zone');
  if (!zone?.touches) return ['break-retest needs an S/R zone with touches'];
  const dir = x.long ? 'up' : 'down';
  const edge = x.long ? zone.top : zone.bottom;
  const afterTouches = toView(Math.max(...zone.touches), x.zf) + 1;
  const broke = firstCloseBeyond(x.zoneView.slice(0, x.closed), edge, afterTouches, dir);

  if (x.c.verdict === 'no-trade') {
    const errors = missingIs(x, 'break-retest:close');
    if (broke >= 0) errors.push(`candle ${broke} closes beyond the zone, so it did break`);
    const wicked = x.zoneView.slice(afterTouches).some((c) => (x.long ? c.h > edge : c.l < edge));
    if (!wicked) errors.push('price never even wicks through the zone');
    return errors;
  }

  const errors: string[] = [];
  if (!zone.flipped) errors.push('the broken level must be drawn with its new role (flipped)');
  if (broke < 0) return [...errors, 'no candle closes beyond the zone before the decision'];
  const touch = firstReturnTouch(x.base, zone, x.c.side, (broke + 1) * x.zf, x.t);
  if (touch < 0) errors.push('price never retests the zone');
  if (zoneBroken(x.base, x.zf, zone, x.c.side, x.t, broke + 1)) errors.push('price closed back through the zone (failed break)');
  errors.push(...quiet(x, touch, x.t - 1));
  const far = x.long ? zone.bottom : zone.top;
  if (x.long ? x.base[x.t].l < far : x.base[x.t].h > far) errors.push('trigger candle pierces the far side of the zone');
  // TP: swing ก่อนหน้า หรือความสูงกรอบเดิมฉายออกไป
  const range = x.zoneView.slice(toView(Math.min(...zone.touches), x.zf), broke);
  const height = x.long ? edge - Math.min(...range.map((c) => c.l)) : Math.max(...range.map((c) => c.h)) - edge;
  const projected = x.long ? edge + height : edge - height;
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, far, [previousSwing(x), Math.round(projected * 100) / 100])];
}

function trendlinePullback(x: Ctx): string[] {
  const line = x.find('trendline');
  if (!line) return ['trendline-pullback needs a trendline'];
  const ia = toView(line.a.bar, x.zf);
  const ib = toView(line.b.bar, x.zf);
  const slope = (line.b.price - line.a.price) / (ib - ia);
  const lineAt = (bar: number) => line.a.price + slope * (toView(bar, x.zf) - ia);
  const tolerance = 0.2 * x.atr;

  if (x.c.verdict === 'no-trade') {
    const errors = missingIs(x, 'trendline-pullback:third-touch');
    if (confirmedBar(x, line.b.bar) <= x.t) errors.push('the second point is already confirmed, so this is not a 2-point situation');
    if (Math.abs(x.t - line.b.bar) > TOUCH_LOOKBACK) errors.push('the decision must be at the second point itself');
    return errors;
  }

  const hits = (bar: number) => x.reaches(x.base[bar], lineAt(bar) + (x.long ? tolerance : -tolerance));
  const errors: string[] = [];
  if (confirmedBar(x, line.b.bar) > x.t) errors.push('the line is not drawn yet at the decision');
  const touch = firstBar(confirmedBar(x, line.b.bar) + 1, x.t, hits);
  if (touch < 0 || !Array.from({ length: TOUCH_LOOKBACK + 1 }, (_, k) => x.t - k).some(hits)) errors.push('price is not touching the line at the trigger');
  errors.push(...quiet(x, touch, x.t - 1));
  const { highs, lows } = swingPoints(x.zoneView, x.closed - 1);
  const last = (x.long ? highs : lows).at(-1) ?? 0;
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, x.worst(last * x.zf, x.t), previousSwing(x))];
}

function range(x: Ctx): string[] {
  const support = x.c.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone' && a.role === 'support');
  const resistance = x.c.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone' && a.role === 'resistance');
  if (!support || !resistance) return ['range needs both a support and a resistance zone'];
  const recent = x.base.slice(x.t - TOUCH_LOOKBACK, x.t + 1);

  if (x.c.verdict === 'no-trade') {
    const errors = missingIs(x, 'range:edge');
    if (recent.some((c) => c.l <= support.top || c.h >= resistance.bottom)) errors.push('price is at an edge, not in the middle');
    return errors;
  }

  const edge = x.long ? support : resistance;
  const opposite = x.long ? resistance : support;
  const errors: string[] = [];
  const ready = confirmedBar(x, Math.max(...support.touches!, ...resistance.touches!));
  const touch = firstReturnTouch(x.base, edge, x.c.side, ready, x.t);
  if (!recent.some((c) => touchesZone(c, edge, x.c.side))) errors.push('price is not at the range edge');
  if (zoneBroken(x.base, x.zf, edge, x.c.side, x.t)) errors.push('the range is already broken');
  errors.push(...quiet(x, touch, x.t - 1));
  const invalidation = x.long ? Math.min(edge.bottom, x.base[x.t].l) : Math.max(edge.top, x.base[x.t].h);
  return [...errors, ...entryChecks(x, invalidation, x.long ? opposite.bottom : opposite.top)];
}

function supplyDemand(x: Ctx): string[] {
  const zone = x.find('zone');
  if (!zone || zone.legOutEnd === undefined) return ['supply-demand needs a demand/supply zone'];
  if (zone.role !== (x.long ? 'demand' : 'supply')) return ['zone role does not match the trade side'];
  const from = (toView(zone.legOutEnd, x.zf) + 1) * x.zf;
  const away = x.long ? zone.top + x.atr : zone.bottom - x.atr;
  // นับจำนวนครั้งที่ราคาเข้าโซน; ต้องออกห่างเกิน 1×ATR จึงนับครั้งใหม่
  let visits = 0;
  let outside = true;
  for (let i = from; i <= x.t; i++) {
    if (outside && touchesZone(x.base[i], zone, x.c.side)) {
      visits++;
      outside = false;
    } else if (!outside && (x.long ? x.base[i].l > away : x.base[i].h < away)) outside = true;
  }

  if (x.c.verdict === 'no-trade') {
    return [...missingIs(x, 'supply-demand:fresh'), ...(visits >= 2 ? [] : [`zone visited ${visits} time(s), still fresh`])];
  }

  const errors: string[] = [];
  if (visits !== 1) errors.push(`zone must be on its first visit, found ${visits}`);
  const touch = firstBar(from, x.t, (i) => touchesZone(x.base[i], zone, x.c.side));
  errors.push(...quiet(x, touch, x.t - 1));
  if (zoneBroken(x.base, x.zf, zone, x.c.side, x.t, from / x.zf)) errors.push('price closed through the far edge');
  const far = x.long ? zone.bottom : zone.top;
  if (x.long ? x.base[x.t].l < far : x.base[x.t].h > far) errors.push('trigger candle pierces the far edge');
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, far, [previousSwing(x), ...oppositeSwings(x)])];
}

function fibGoldenZone(x: Ctx): string[] {
  const fib = x.find('fib');
  if (!fib) return ['fib-golden-zone needs a fib'];
  const at = (level: number) => fib.end.price - (fib.end.price - fib.start.price) * level;
  const golden = [at(0.5), at(0.618)].sort((a, b) => a - b);
  const from = confirmedBar(x, fib.end.bar) + 1;
  const pullback = x.worst(from, x.t);
  const errors: string[] = [];
  if (x.long ? pullback > golden[1] : pullback < golden[0]) errors.push('price never reaches the 50% level');

  if (x.c.verdict === 'no-trade') {
    errors.push(...missingIs(x, 'fib-golden-zone:confluence'));
    const before = x.zoneView.slice(0, toView(fib.end.bar, x.zf) + 1);
    const { highs, lows } = swingPoints(before);
    const inside = [...highs.map((i) => before[i].h), ...lows.map((i) => before[i].l)].filter((p) => p >= golden[0] && p <= golden[1]);
    if (inside.length >= 2) errors.push(`${inside.length} earlier swings sit in the golden zone, so there is confluence`);
    return errors;
  }

  const zone = x.find('zone');
  if (!zone || zone.bottom > golden[1] || zone.top < golden[0]) errors.push('no S/R zone overlaps the golden zone');
  const limit = at(0.786);
  const closedView = x.zoneView.slice(0, x.closed);
  if (firstCloseBeyond(closedView, limit, toView(fib.end.bar, x.zf) + 1, x.long ? 'down' : 'up') >= 0) errors.push('price closed beyond 78.6%');
  const touch = firstBar(from, x.t, (i) => x.reaches(x.base[i], x.long ? golden[1] : golden[0]));
  errors.push(...quiet(x, touch, x.t - 1));
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, pullback, fib.end.price)];
}

function emaPullback(x: Ctx): string[] {
  const [e20, e50, e200] = [20, 50, 200].map((p) => ema(x.zoneView, p));
  const last = (line: (number | null)[]) => line[line.length - 1];
  const [a, b, c] = [last(e20), last(e50), last(e200)];
  if (a === null || b === null || c === null || x.zoneView.length < 250) return ['needs at least 250 zone candles for EMA200'];
  const stacked = x.long ? a > b && b > c : a < b && b < c;

  if (x.c.verdict === 'no-trade') {
    return [...missingIs(x, 'ema-pullback:stack'), ...(stacked ? ['EMAs are stacked, so there is a trend'] : [])];
  }

  const errors: string[] = [];
  const price = x.base[x.t].c;
  if (!stacked) errors.push('EMA 20/50/200 are not stacked in trend order');
  if (x.long ? price <= c : price >= c) errors.push('price is on the wrong side of EMA200');
  if (x.long ? price <= a : price >= a) errors.push('trigger candle does not close back beyond EMA20');
  const { highs, lows } = swingPoints(x.zoneView, x.closed - 1);
  const peak = (x.long ? highs : lows).at(-1) ?? 0;
  const touch = firstBar((peak + 1) * x.zf, x.t, (i) => x.reaches(x.base[i], e20[toView(i, x.zf)]!));
  if (touch < 0) errors.push('price never pulls back to EMA20');
  for (let i = peak + 1; i < x.closed; i++) {
    if (x.long ? x.zoneView[i].c < e50[i]! : x.zoneView[i].c > e50[i]!) errors.push(`candle ${i} closes beyond EMA50`);
  }
  errors.push(...quiet(x, touch, x.t - 1));
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, x.worst((peak + 1) * x.zf, x.t), previousSwing(x))];
}

function reversalPatterns(x: Ctx): string[] {
  const neck = x.c.annotations.find((a) => a.kind === 'hline' && a.role === 'neckline');
  if (!neck || neck.kind !== 'hline') return ['needs a neckline'];
  const points = x.c.annotations.flatMap((a) => (a.kind === 'pivot' && a.side === (x.long ? 'low' : 'high') ? [a] : []));
  if (points.length !== 2 && points.length !== 3) return ['needs two bottoms (double) or shoulder-head-shoulder'];
  const price = (bar: number) => x.against(x.zoneView[toView(bar, x.zf)]);
  const errors: string[] = [];

  if (points.length === 2) {
    if (Math.abs(price(points[0].bar) - price(points[1].bar)) > 0.5 * x.atr) errors.push('the two tops/bottoms differ by more than 0.5×ATR');
  } else {
    const [left, head, rightShoulder] = points.map((p) => price(p.bar));
    if (x.long ? !(head < left && head < rightShoulder) : !(head > left && head > rightShoulder)) errors.push('the head must be the extreme point');
  }
  if (neck.from < points[0].bar || neck.from > points[points.length - 1].bar) errors.push('neckline must come from a swing between the pattern points');

  const first = toView(points[0].bar, x.zf);
  const biasBars = (first + 1) * x.zf;
  const priorTrend = trendAt(aggregate(x.base.slice(0, biasBars), x.bf));
  if (priorTrend !== (x.long ? 'down' : 'up')) errors.push(`needs a prior trend to reverse, found ${priorTrend}`);

  const dir = x.long ? 'up' : 'down';
  const lastPoint = toView(points[points.length - 1].bar, x.zf);
  const broke = firstCloseBeyond(x.zoneView.slice(0, x.closed), neck.price, lastPoint + 1, dir);

  if (x.c.verdict === 'no-trade') {
    return [...errors, ...missingIs(x, 'reversal-patterns:neckline'), ...(broke >= 0 ? ['the neckline is already broken'] : [])];
  }

  if (broke < 0) return [...errors, 'neckline is not broken before the decision'];
  const tolerance = 0.25 * x.atr;
  const level = x.long ? neck.price + tolerance : neck.price - tolerance;
  const touch = firstBar((broke + 1) * x.zf, x.t, (i) => x.reaches(x.base[i], level));
  if (touch < 0) errors.push('price never retests the neckline');
  if (firstCloseBeyond(x.zoneView.slice(0, x.closed), neck.price, broke + 1, x.long ? 'down' : 'up') >= 0) errors.push('price closed back across the neckline');
  errors.push(...quiet(x, touch, x.t - 1));
  const extremes = points.map((p) => price(p.bar));
  const deepest = x.long ? Math.min(...extremes) : Math.max(...extremes);
  const target = Math.round((2 * neck.price - deepest) * 100) / 100;
  return [...errors, ...entryChecks(x, x.worst(Math.max(0, touch), x.t), target)];
}

function smcBos(x: Ctx): string[] {
  const bos = x.find('break');
  const ob = x.c.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone' && a.role === 'ob');
  const mid = x.c.annotations.find((a) => a.kind === 'hline' && a.role === 'equilibrium');
  if (!bos || bos.type !== 'BOS' || !ob || !mid || mid.kind !== 'hline') return ['needs a BOS, an order block and the 50% line'];
  const errors: string[] = [];
  if (bos.dir !== (x.long ? 'up' : 'down')) errors.push('BOS direction does not match the trade');
  const discount = x.long ? ob.top <= mid.price : ob.bottom >= mid.price;

  if (x.c.verdict === 'no-trade') {
    const premium = x.long ? ob.bottom > mid.price : ob.top < mid.price;
    return [...errors, ...missingIs(x, 'smc-bos-continuation:discount'), ...(premium ? [] : ['the order block is not fully in premium'])];
  }

  if (!discount) errors.push('the order block is not in the discount half');
  const from = (toView(bos.atBar, x.zf) + 1) * x.zf;
  const touch = firstReturnTouch(x.base, ob, x.c.side, from, x.t);
  if (touch < 0) errors.push('price never returns to the order block');
  errors.push(...quiet(x, touch, x.t - 1));
  if (zoneBroken(x.base, x.zf, ob, x.c.side, x.t, toView(bos.atBar, x.zf) + 1)) errors.push('price closed through the order block');
  const far = x.long ? ob.bottom : ob.top;
  if (x.long ? x.base[x.t].l < far : x.base[x.t].h > far) errors.push('trigger candle pierces the order block');
  return [...errors, ...biasNotAgainst(x), ...entryChecks(x, far, previousSwing(x))];
}

function smcSweep(x: Ctx): string[] {
  const sweep = x.find('sweep');
  if (!sweep) return ['needs a liquidity sweep'];
  if (sweep.dir !== (x.long ? 'down' : 'up')) return ['sweep direction does not match the trade'];
  const sweepStart = toView(sweep.atBar, x.zf) * x.zf;
  const extreme = x.worst(sweepStart, x.t);
  const sweepBar = firstBar(sweepStart, x.t, (i) => same(x.against(x.base[i]), extreme));
  const errors: string[] = [];
  if (sweepBar < 0 || sweepBar >= sweepStart + x.zf) errors.push('price went beyond the sweep extreme afterwards');

  // ยอดล่าสุดบน TF เข้าก่อน sweep = ระดับที่ต้องปิดเลยจึงเป็น CHoCH
  const { highs, lows } = swingPoints(x.base.slice(0, sweepBar + 1));
  const lastSwing = (x.long ? highs : lows).at(-1);

  if (x.c.verdict === 'no-trade') {
    errors.push(...missingIs(x, 'smc-sweep-choch:choch'));
    if (lastSwing === undefined) return [...errors, 'no entry-timeframe swing before the sweep'];
    const level = x.long ? x.base[lastSwing].h : x.base[lastSwing].l;
    const broke = firstCloseBeyond(x.base.slice(0, x.t + 1), level, sweepBar + 1, x.long ? 'up' : 'down');
    if (broke >= 0) errors.push(`bar ${broke} closes beyond ${level}: that is a CHoCH`);
    return errors;
  }

  const choch = x.find('break');
  const gap = x.c.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone' && a.role === 'fvg');
  if (!choch || choch.type !== 'CHoCH' || !gap) return [...errors, 'needs a CHoCH and the fair value gap it leaves'];
  if (choch.atBar <= sweepBar) errors.push('CHoCH must come after the sweep');
  if (Math.abs(gap.from - choch.atBar) > 1) errors.push('the gap must be left by the candle that breaks structure');
  const from = gap.from + 2;
  const touch = firstBar(from, x.t, (i) => touchesZone(x.base[i], gap, x.c.side));
  if (touch < 0) errors.push('price never returns to the gap');
  errors.push(...quiet(x, touch, x.t - 1));
  return [...errors, ...entryChecks(x, extreme, oppositeSwings(x))];
}

const SETUP_RULES: Record<SetupId, (x: Ctx) => string[]> = {
  'sr-bounce': srBounce,
  'break-retest': breakRetest,
  'trendline-pullback': trendlinePullback,
  range,
  'supply-demand': supplyDemand,
  'fib-golden-zone': fibGoldenZone,
  'ema-pullback': emaPullback,
  'reversal-patterns': reversalPatterns,
  'smc-bos-continuation': smcBos,
  'smc-sweep-choch': smcSweep,
};

/** ตรวจเคสทั้งเคส: ข้อมูล, annotation, ลำดับขั้น, ผลลัพธ์ และเงื่อนไขของท่า */
export function validateCase(c: CaseStudy): string[] {
  const base = generate(c.spec);
  const info = STYLES[c.style];
  const ctx: ScenarioContext = { base, baseTF: c.spec.baseTF, decisionBar: c.decisionBar };
  const errors: string[] = [];

  if (c.spec.baseTF !== info.entry) errors.push(`base TF of a ${c.style} case must be ${info.entry}`);
  if (base.length !== c.spec.bars) errors.push('bar count differs from spec');
  base.forEach((x, i) => {
    if (x.h < Math.max(x.o, x.c) - EPS || x.l > Math.min(x.o, x.c) + EPS) errors.push(`candle ${i} is impossible`);
    if (i > 0 && !same(x.o, base[i - 1].c)) errors.push(`gap before candle ${i}`);
  });
  const biasCandles = Math.floor((c.decisionBar + 1) / factorBetween(c.spec.baseTF, info.bias));
  if (biasCandles < 40) errors.push(`bias view has only ${biasCandles} candles (needs 40)`);

  const ids = c.annotations.map((a) => a.id);
  if (new Set(ids).size !== ids.length) errors.push('duplicate annotation id');
  for (const a of c.annotations) errors.push(...validateAnnotation(ctx, a));

  c.steps.forEach((step, n) => {
    errors.push(...validateShown(ctx, c.annotations, step.show, step.view, step.revealTo).map((e) => `step ${n + 1}: ${e}`));
    if (n > 0 && step.revealTo < c.steps[n - 1].revealTo) errors.push(`step ${n + 1} goes back in time`);
  });

  const positions = c.annotations.filter((a): a is PositionAnnotation => a.kind === 'position');
  if (c.verdict === 'no-trade') {
    if (positions.length) errors.push('a no-trade case must not have a position');
    if (!c.missing?.length) errors.push('a no-trade case must say what is missing');
  } else {
    const [p] = positions;
    if (positions.length !== 1) errors.push('a win/loss case needs exactly one position');
    if (p) {
      if (p.triggerBar !== c.decisionBar) errors.push('triggerBar must be the decision bar');
      if (riskReward(p) < 2 - 1e-9) errors.push(`R:R ${riskReward(p).toFixed(2)} is below 2`);
      const { outcome, bar } = outcomeOf(base, p);
      if (outcome !== c.verdict) errors.push(`data says "${outcome}" at bar ${bar}, case says "${c.verdict}"`);
    }
  }

  errors.push(...SETUP_RULES[c.setupId](setupContext(c, base)));
  return errors;
}

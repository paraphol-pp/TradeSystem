/**
 * ตัวตรวจ: ทุกอย่างที่กราฟ "บอก" ต้องจริงตามข้อมูลแท่งเทียน (PLAN.md หัวข้อ 5.3)
 * คืนรายการข้อผิดพลาด; ว่าง = ผ่าน
 */
import { aggregate, closeBarOf, toView } from './aggregate';
import { demandSupplyEdges, riskReward, srEdges, swingLabelAt, type SrRole } from './derive';
import { PIVOT_N, firstCloseBeyond, fvgAt, fvgs, isSwingHigh, isSwingLow, matchesPattern, orderBlockIndex, swingPoints, trendAt } from './detect';
import { lastAtr } from './indicators';
import { factorBetween, visibleOn } from './timeframe';
import type { Annotation, Candle, TF, ZoneAnnotation } from './types';

export interface ScenarioContext {
  base: Candle[];
  baseTF: TF;
  /** แท่ง base ณ ตอนตัดสินใจ */
  decisionBar: number;
}

const EPS = 0.011;
const same = (a: number, b: number) => Math.abs(a - b) <= EPS;

function viewOf(ctx: ScenarioContext, tf: TF) {
  const factor = factorBetween(ctx.baseTF, tf);
  return { factor, view: aggregate(ctx.base, factor) };
}

/** แท่งที่ปิดครบแล้ว ณ แท่ง base bar */
const closedUpTo = (bar: number, factor: number) => Math.floor((bar + 1) / factor) - 1;

/** แท่ง base แรกที่รู้ข้อมูลของ annotation ครบ (ใช้กันการเห็นอนาคต) */
export function knownAt(ctx: Pick<ScenarioContext, 'base' | 'baseTF'>, a: Annotation): number {
  const factor = factorBetween(ctx.baseTF, a.tf);
  const closeOf = (bar: number) => closeBarOf(toView(bar, factor), factor);
  const pivotOf = (bar: number) => closeBarOf(toView(bar, factor) + PIVOT_N, factor);
  switch (a.kind) {
    case 'swing':
    case 'pivot':
      return pivotOf(a.bar);
    case 'zone': {
      if (a.role === 'fvg') return closeBarOf(toView(a.from, factor) + 1, factor);
      if (a.role === 'ob') return closeOf(a.breakBar ?? a.from);
      if (a.role === 'demand' || a.role === 'supply') return closeOf(a.legOutEnd ?? a.from);
      const lastTouch = Math.max(...(a.touches ?? [a.from]));
      let known = pivotOf(lastTouch);
      if (a.flipped) {
        const view = aggregate(ctx.base, factor);
        const dir = a.role === 'support' ? 'up' : 'down';
        const broke = firstCloseBeyond(view, dir === 'up' ? a.top : a.bottom, toView(lastTouch, factor) + 1, dir);
        known = broke < 0 ? Infinity : Math.max(known, closeBarOf(broke, factor));
      }
      return known;
    }
    case 'hline':
      return pivotOf(a.role === 'equilibrium' && a.range ? Math.max(...a.range) : a.from);
    case 'trendline':
      return pivotOf(a.b.bar);
    case 'channel':
      return pivotOf(Math.max(a.b.bar, a.c.bar));
    case 'break':
    case 'sweep':
      return closeOf(a.atBar);
    case 'fib':
      return pivotOf(a.end.bar);
    case 'ema':
      return 0;
    case 'candle':
      return closeOf(a.bar);
    case 'position':
      return closeOf(a.triggerBar);
  }
}

function checkSrZone(ctx: ScenarioContext, a: ZoneAnnotation): string[] {
  const { factor, view } = viewOf(ctx, a.tf);
  const errors: string[] = [];
  const touches = a.touches ?? [];
  if (touches.length < 2) return [`${a.id}: S/R zone needs at least 2 touches`];

  const role = a.role as SrRole;
  const original: SrRole = a.flipped ? (role === 'support' ? 'resistance' : 'support') : role;
  const indexes = touches.map((t) => toView(t, factor));
  if (new Set(indexes).size !== indexes.length) errors.push(`${a.id}: two touches fall in the same candle`);

  for (const i of indexes) {
    const pivot = original === 'support' ? isSwingLow(view, i) : isSwingHigh(view, i);
    if (!pivot) errors.push(`${a.id}: touch candle ${i} (${a.tf}) is not a swing ${original === 'support' ? 'low' : 'high'}`);
    const price = original === 'support' ? view[i]?.l : view[i]?.h;
    if (price === undefined || price < a.bottom - EPS || price > a.top + EPS) errors.push(`${a.id}: swing at ${i} (${price}) is outside the zone ${a.bottom}-${a.top}`);
  }
  const edges = srEdges(indexes.map((i) => view[i]), original);
  if (!same(edges.top, a.top) || !same(edges.bottom, a.bottom)) {
    errors.push(`${a.id}: edges ${a.bottom}-${a.top} differ from definition ${edges.bottom}-${edges.top}`);
  }
  if (!(a.top > a.bottom)) errors.push(`${a.id}: zone has no height`);

  const decisionClosed = closedUpTo(ctx.decisionBar, factor);
  const height = a.top - a.bottom;
  const zoneAtr = lastAtr(view.slice(0, decisionClosed + 1));
  if (height > zoneAtr + EPS) errors.push(`${a.id}: height ${height.toFixed(2)} exceeds 1×ATR ${zoneAtr.toFixed(2)}`);
  if (knownAt(ctx, a) > ctx.decisionBar) errors.push(`${a.id}: zone is not confirmed before the decision bar`);
  return errors;
}

function checkDemandSupply(ctx: ScenarioContext, a: ZoneAnnotation): string[] {
  const { factor, view } = viewOf(ctx, a.tf);
  if (!a.baseRange || a.legIn === undefined || a.legOutEnd === undefined) return [`${a.id}: demand/supply needs baseRange, legIn and legOutEnd`];
  const [s, e] = a.baseRange.map((b) => toView(b, factor));
  const legIn = toView(a.legIn, factor);
  const out = toView(a.legOutEnd, factor);
  const errors: string[] = [];
  const baseCandles = view.slice(s, e + 1);
  if (baseCandles.length < 1 || baseCandles.length > 6) errors.push(`${a.id}: base must be 1-6 candles`);
  if (baseCandles.some((c) => Math.abs(c.c - c.o) > 0.5 * (c.h - c.l) + EPS)) errors.push(`${a.id}: a base candle has a body larger than 50% of its range`);

  const up = a.role === 'demand';
  const legOut = view.slice(e + 1, out + 1);
  const atrBefore = lastAtr(view.slice(0, e + 1));
  const move = up ? Math.max(...legOut.map((c) => c.h)) - Math.max(...baseCandles.map((c) => c.h)) : Math.min(...baseCandles.map((c) => c.l)) - Math.min(...legOut.map((c) => c.l));
  if (!(move >= 2 * atrBefore)) errors.push(`${a.id}: leg out ${move.toFixed(2)} is smaller than 2×ATR ${(2 * atrBefore).toFixed(2)}`);

  const { top, bottom } = demandSupplyEdges(view, legIn, s, e, out, up ? 'demand' : 'supply');
  if (!same(top, a.top) || !same(bottom, a.bottom)) errors.push(`${a.id}: edges ${a.bottom}-${a.top} differ from definition ${bottom}-${top}`);
  return errors;
}

export function validateAnnotation(ctx: ScenarioContext, a: Annotation): string[] {
  const { factor, view } = viewOf(ctx, a.tf);
  const fail = (message: string) => [`${a.id}: ${message}`];

  switch (a.kind) {
    case 'swing': {
      const side = a.label === 'HH' || a.label === 'LH' ? 'high' : 'low';
      try {
        const actual = swingLabelAt(ctx.base, factor, a.bar, side);
        return actual === a.label ? [] : fail(`label is ${a.label} but data says ${actual}`);
      } catch (error) {
        return fail((error as Error).message);
      }
    }
    case 'pivot': {
      const i = toView(a.bar, factor);
      return (a.side === 'high' ? isSwingHigh(view, i) : isSwingLow(view, i)) ? [] : fail(`candle is not a swing ${a.side}`);
    }
    case 'zone': {
      if (a.role === 'support' || a.role === 'resistance') return checkSrZone(ctx, a);
      if (a.role === 'demand' || a.role === 'supply') return checkDemandSupply(ctx, a);
      const i = toView(a.from, factor);
      if (a.role === 'fvg') {
        const gap = fvgAt(view, i);
        if (!gap) return fail('no fair value gap at this candle');
        if (gap.dir !== a.dir) return fail(`gap direction is ${gap.dir}`);
        return same(gap.top, a.top) && same(gap.bottom, a.bottom) ? [] : fail(`gap is ${gap.bottom}-${gap.top}`);
      }
      if (a.breakBar === undefined || !a.dir) return fail('order block needs breakBar and dir');
      const k = toView(a.breakBar, factor);
      const errors: string[] = [];
      if (orderBlockIndex(view, k, a.dir) !== i) errors.push(`${a.id}: not the last opposite candle before the break`);
      if (!same(view[i].h, a.top) || !same(view[i].l, a.bottom)) errors.push(`${a.id}: zone must be the candle's high-low`);
      const { highs, lows } = swingPoints(view, k - 1);
      const breaks = (a.dir === 'up' ? highs : lows).some((j) => firstCloseBeyond(view, a.dir === 'up' ? view[j].h : view[j].l, j + 1, a.dir!) === k);
      if (!breaks) errors.push(`${a.id}: breakBar does not close beyond any swing`);
      if (!fvgs(view).some((g) => g.dir === a.dir && g.mid > i && g.mid <= k)) errors.push(`${a.id}: the impulse leaves no fair value gap`);
      return errors;
    }
    case 'hline': {
      const tolerance = 0.1 * lastAtr(view.slice(0, toView(ctx.decisionBar, factor) + 1));
      if (a.role === 'equilibrium') {
        if (!a.range) return fail('equilibrium needs range');
        const [x, y] = a.range.map((b) => view[toView(b, factor)]);
        const mid = (Math.max(x.h, y.h) + Math.min(x.l, y.l)) / 2;
        return Math.abs(mid - a.price) <= tolerance + EPS ? [] : fail(`50% of the range is ${mid.toFixed(2)}`);
      }
      const i = toView(a.from, factor);
      const onHigh = isSwingHigh(view, i) && Math.abs(view[i].h - a.price) <= tolerance + EPS;
      const onLow = isSwingLow(view, i) && Math.abs(view[i].l - a.price) <= tolerance + EPS;
      return onHigh || onLow ? [] : fail('price is not a swing level at "from"');
    }
    case 'trendline': {
      const pick = (c: Candle) => (a.side === 'low' ? c.l : c.h);
      const ia = toView(a.a.bar, factor);
      const ib = toView(a.b.bar, factor);
      const slope = (a.b.price - a.a.price) / (ib - ia);
      const lineAt = (i: number) => a.a.price + slope * (i - ia);
      const isPivot = a.side === 'low' ? isSwingLow : isSwingHigh;
      const errors: string[] = [];
      for (const [i, price] of [[ia, a.a.price], [ib, a.b.price]] as const) {
        if (!isPivot(view, i) || !same(pick(view[i]), price)) errors.push(`${a.id}: anchor ${i} is not a swing ${a.side} at that price`);
      }
      if (a.side === 'low' ? !(a.b.price > a.a.price) : !(a.b.price < a.a.price)) errors.push(`${a.id}: an up line needs rising lows, a down line falling highs`);
      const last = closedUpTo(ctx.decisionBar, factor);
      const tolerance = 0.2 * lastAtr(view.slice(0, last + 1));
      for (const touch of a.touches ?? []) {
        const i = toView(touch, factor);
        if (Math.abs(pick(view[i]) - lineAt(i)) > tolerance + EPS) errors.push(`${a.id}: touch ${i} is too far from the line`);
      }
      for (let i = ia; i <= last; i++) {
        if (a.side === 'low' ? view[i].c < lineAt(i) - EPS : view[i].c > lineAt(i) + EPS) {
          errors.push(`${a.id}: candle ${i} closes through the line`);
          break;
        }
      }
      return errors;
    }
    case 'channel': {
      const errors = validateAnnotation(ctx, { id: a.id, tf: a.tf, kind: 'trendline', side: a.side, a: a.a, b: a.b });
      const ia = toView(a.a.bar, factor);
      const ic = toView(a.c.bar, factor);
      const slope = (a.b.price - a.a.price) / (toView(a.b.bar, factor) - ia);
      const lineAt = (i: number) => a.a.price + slope * (i - ia);
      const low = a.side === 'low';
      const opposite = low ? isSwingHigh(view, ic) : isSwingLow(view, ic);
      if (!opposite || !same(low ? view[ic].h : view[ic].l, a.c.price)) errors.push(`${a.id}: third point is not a swing on the opposite side`);
      const offset = a.c.price - lineAt(ic);
      if (low ? !(offset > 0) : !(offset < 0)) errors.push(`${a.id}: the parallel line is on the wrong side`);
      const last = closedUpTo(ctx.decisionBar, factor);
      const tolerance = 0.2 * lastAtr(view.slice(0, last + 1));
      for (let i = ia; i <= last; i++) {
        const edge = lineAt(i) + offset;
        if (low ? view[i].c > edge + tolerance : view[i].c < edge - tolerance) {
          errors.push(`${a.id}: candle ${i} closes outside the channel`);
          break;
        }
      }
      return errors;
    }
    case 'break': {
      const i = toView(a.atBar, factor);
      const j = toView(a.fromBar, factor);
      const level = a.dir === 'up' ? view[j].h : view[j].l;
      const errors: string[] = [];
      if (!(a.dir === 'up' ? isSwingHigh(view, j) : isSwingLow(view, j))) errors.push(`${a.id}: fromBar is not a swing`);
      if (!same(level, a.level)) errors.push(`${a.id}: level should be ${level}`);
      if (firstCloseBeyond(view, a.level, j + 1, a.dir) !== i) errors.push(`${a.id}: atBar is not the first close beyond the level`);
      const trend = trendAt(view, i - 1);
      const wanted = a.type === 'BOS' ? a.dir : a.dir === 'up' ? 'down' : 'up';
      if (trend !== wanted) errors.push(`${a.id}: ${a.type} ${a.dir} needs a prior ${wanted} trend, found ${trend}`);
      return errors;
    }
    case 'sweep': {
      const i = toView(a.atBar, factor);
      const j = toView(a.fromBar, factor);
      const level = a.dir === 'up' ? view[j].h : view[j].l;
      if (!(a.dir === 'up' ? isSwingHigh(view, j) : isSwingLow(view, j)) || !same(level, a.level)) return fail('level is not the swing at fromBar');
      const swept = a.dir === 'up' ? view[i].h > a.level && view[i].c < a.level : view[i].l < a.level && view[i].c > a.level;
      return swept ? [] : fail('the candle does not wick through and close back');
    }
    case 'fib': {
      const s = toView(a.start.bar, factor);
      const e = toView(a.end.bar, factor);
      const leg = view.slice(s, e + 1);
      const up = a.end.price > a.start.price;
      const lowest = Math.min(...leg.map((c) => c.l));
      const highest = Math.max(...leg.map((c) => c.h));
      const ok = up
        ? same(view[s].l, a.start.price) && same(view[e].h, a.end.price) && same(lowest, a.start.price) && same(highest, a.end.price)
        : same(view[s].h, a.start.price) && same(view[e].l, a.end.price) && same(highest, a.start.price) && same(lowest, a.end.price);
      return ok ? [] : fail('fib ends are not the extremes of the leg');
    }
    case 'ema':
      return [];
    case 'candle':
      return matchesPattern(view, toView(a.bar, factor), a.pattern, a.side) ? [] : fail(`candle is not a ${a.side} ${a.pattern}`);
    case 'position': {
      if (factor !== 1) return fail('a position is placed on the entry (base) timeframe');
      const errors: string[] = [];
      if (!same(a.entry, ctx.base[a.triggerBar].c)) errors.push(`${a.id}: entry must be the close of the trigger candle`);
      const atr = lastAtr(ctx.base.slice(0, a.triggerBar + 1));
      const buffer = a.side === 'long' ? a.invalidation - a.sl : a.sl - a.invalidation;
      if (buffer < 0.1 * atr - EPS || buffer > 0.5 * atr + EPS) errors.push(`${a.id}: SL buffer ${buffer.toFixed(2)} is outside 0.1-0.5×ATR (${atr.toFixed(2)})`);
      const right = a.side === 'long' ? a.sl < a.entry && a.tp > a.entry : a.sl > a.entry && a.tp < a.entry;
      if (!right) errors.push(`${a.id}: SL/TP are on the wrong side`);
      if (riskReward(a) <= 0) errors.push(`${a.id}: no risk`);
      return errors;
    }
  }
}

/** ตรวจชุด annotation + ภาพที่จะแสดง (ใช้กับบทเรียน quiz และด่านฝึก) */
export function validateShown(ctx: ScenarioContext, annotations: Annotation[], show: string[], view: TF, revealTo: number): string[] {
  const errors: string[] = [];
  if (revealTo < 0 || revealTo >= ctx.base.length) errors.push(`revealTo ${revealTo} is outside the data`);
  for (const id of show) {
    const a = annotations.find((x) => x.id === id);
    if (!a) {
      errors.push(`unknown annotation "${id}"`);
      continue;
    }
    if (!visibleOn(a, view)) errors.push(`"${id}" (${a.tf}) cannot be shown on ${view}`);
    if (knownAt(ctx, a) > revealTo) errors.push(`"${id}" shows the future: known at ${knownAt(ctx, a)}, revealed to ${revealTo}`);
  }
  return errors;
}

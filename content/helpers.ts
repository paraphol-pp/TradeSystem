import { aggregate, toView } from '@/lib/chart/aggregate';
import { demandSupplyEdges, srZoneFromTouches, swingLabelAt, type SrRole } from '@/lib/chart/derive';
import { fvgAt } from '@/lib/chart/detect';
import { factorBetween } from '@/lib/chart/timeframe';
import type {
  BreakAnnotation, Candle, Dir, FibAnnotation, HLineAnnotation, PivotAnnotation, SweepAnnotation, SwingAnnotation, TF, TrendlineAnnotation, ZoneAnnotation,
} from '@/lib/chart/types';

export const price = (v: number) => v.toFixed(2);

/** โซนแนวรับ/ต้านจากแท่งที่แตะ ขอบคำนวณจากข้อมูล */
export function srZone(args: {
  id: string;
  tf: TF;
  base: Candle[];
  baseTF: TF;
  touches: number[];
  role: SrRole;
  flipped?: boolean;
  caption?: string;
}): ZoneAnnotation {
  const { id, tf, base, baseTF, touches, role, flipped, caption } = args;
  // โซนที่สลับบทบาทยังใช้ขอบตามบทบาทเดิม
  const original: SrRole = flipped ? (role === 'support' ? 'resistance' : 'support') : role;
  const edges = srZoneFromTouches(base, factorBetween(baseTF, tf), touches, original);
  return { id, tf, kind: 'zone', role, from: Math.min(...touches), touches, flipped, caption, ...edges };
}

export function swing(id: string, tf: TF, base: Candle[], baseTF: TF, bar: number, side: 'high' | 'low'): SwingAnnotation {
  return { id, tf, kind: 'swing', bar, label: swingLabelAt(base, factorBetween(baseTF, tf), bar, side) };
}

/** แท่งของ TF ที่ระบุ ที่มีแท่ง base bar อยู่ */
function candleAt(base: Candle[], baseTF: TF, tf: TF, bar: number): Candle {
  const factor = factorBetween(baseTF, tf);
  return aggregate(base, factor)[toView(bar, factor)];
}

const extreme = (c: Candle, side: 'high' | 'low') => (side === 'high' ? c.h : c.l);

export function pivot(id: string, tf: TF, bar: number, side: 'high' | 'low', caption: string): PivotAnnotation {
  return { id, tf, kind: 'pivot', bar, side, caption };
}

/** เส้นระดับที่ปลายไส้ของ swing */
export function level(id: string, tf: TF, base: Candle[], baseTF: TF, bar: number, side: 'high' | 'low', role: 'liquidity' | 'neckline'): HLineAnnotation {
  return { id, tf, kind: 'hline', role, from: bar, price: extreme(candleAt(base, baseTF, tf, bar), side) };
}

/** เส้น 50% ของขาระหว่างสองแท่ง */
export function equilibrium(id: string, tf: TF, base: Candle[], baseTF: TF, from: number, to: number): HLineAnnotation {
  const a = candleAt(base, baseTF, tf, from);
  const b = candleAt(base, baseTF, tf, to);
  return { id, tf, kind: 'hline', role: 'equilibrium', from, range: [from, to], price: (Math.max(a.h, b.h) + Math.min(a.l, b.l)) / 2 };
}

export function trendline(id: string, tf: TF, base: Candle[], baseTF: TF, a: number, b: number, side: 'high' | 'low', touches?: number[]): TrendlineAnnotation {
  const point = (bar: number) => ({ bar, price: extreme(candleAt(base, baseTF, tf, bar), side) });
  return { id, tf, kind: 'trendline', side, a: point(a), b: point(b), touches };
}

/** Fib จากต้นขา (start) ถึงปลายขา (end); up = ขาขึ้น */
export function fib(id: string, tf: TF, base: Candle[], baseTF: TF, start: number, end: number, up: boolean): FibAnnotation {
  return {
    id,
    tf,
    kind: 'fib',
    start: { bar: start, price: extreme(candleAt(base, baseTF, tf, start), up ? 'low' : 'high') },
    end: { bar: end, price: extreme(candleAt(base, baseTF, tf, end), up ? 'high' : 'low') },
  };
}

export function demandZone(args: {
  id: string;
  tf: TF;
  base: Candle[];
  baseTF: TF;
  role: 'demand' | 'supply';
  legIn: number;
  baseRange: [number, number];
  legOutEnd: number;
}): ZoneAnnotation {
  const { id, tf, base, baseTF, role, legIn, baseRange, legOutEnd } = args;
  const factor = factorBetween(baseTF, tf);
  const view = aggregate(base, factor);
  const edges = demandSupplyEdges(view, toView(legIn, factor), toView(baseRange[0], factor), toView(baseRange[1], factor), toView(legOutEnd, factor), role);
  return { id, tf, kind: 'zone', role, from: baseRange[0], legIn, baseRange, legOutEnd, dir: role === 'demand' ? 'up' : 'down', ...edges };
}

export function orderBlock(id: string, tf: TF, base: Candle[], baseTF: TF, bar: number, breakBar: number, dir: Dir): ZoneAnnotation {
  const c = candleAt(base, baseTF, tf, bar);
  return { id, tf, kind: 'zone', role: 'ob', from: bar, breakBar, dir, top: c.h, bottom: c.l };
}

/** FVG ที่แท่งกลางคือแท่งที่มี bar */
export function gap(id: string, tf: TF, base: Candle[], baseTF: TF, bar: number): ZoneAnnotation {
  const factor = factorBetween(baseTF, tf);
  const found = fvgAt(aggregate(base, factor), toView(bar, factor));
  if (!found) throw new Error(`no fair value gap at bar ${bar} (${tf})`);
  return { id, tf, kind: 'zone', role: 'fvg', from: bar, dir: found.dir, top: found.top, bottom: found.bottom };
}

export function structureBreak(args: { id: string; tf: TF; base: Candle[]; baseTF: TF; type: 'BOS' | 'CHoCH'; dir: Dir; fromBar: number; atBar: number }): BreakAnnotation {
  const { id, tf, base, baseTF, type, dir, fromBar, atBar } = args;
  return { id, tf, kind: 'break', type, dir, fromBar, atBar, level: extreme(candleAt(base, baseTF, tf, fromBar), dir === 'up' ? 'high' : 'low') };
}

export function sweep(id: string, tf: TF, base: Candle[], baseTF: TF, fromBar: number, atBar: number, dir: Dir): SweepAnnotation {
  return { id, tf, kind: 'sweep', dir, fromBar, atBar, level: extreme(candleAt(base, baseTF, tf, fromBar), dir === 'up' ? 'high' : 'low') };
}

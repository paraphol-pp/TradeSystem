/**
 * เครื่องมือสร้างฉากกราฟของเคส
 * เขียนทุกฉากเป็นฝั่ง buy แล้วใช้ spec.mirror กลับกราฟเป็นฝั่ง sell
 * ช่วง "prefix" คือเทรนด์บน TF ใหญ่; ช่วง "tape" คือโครงสร้างที่กำหนดแท่งเองบน TF โซน/เข้า
 */
import { aggregate, toView } from '@/lib/chart/aggregate';
import { buildPosition, riskReward } from '@/lib/chart/derive';
import { generate, mulberry32, round2 } from '@/lib/chart/generate';
import { factorBetween } from '@/lib/chart/timeframe';
import type { Anchor, Annotation, Candle, Dir, PositionAnnotation, ScenarioSpec, Side, TF } from '@/lib/chart/types';
import { knownAt } from '@/lib/chart/validate';
import type { CaseStudy, ChecklistItemId, SetupId, Step, Verdict } from '@/lib/content-types';
import { STYLES, factorFor, type Style } from '@/lib/styles';
import { swing } from './helpers';

export const MIRROR = 8000;

// ---------------------------------------------------------------- เทรนด์ TF ใหญ่

const SHAPE: [number, number][] = [[0, 0], [0.13, 0.32], [0.22, 0.2], [0.37, 0.55], [0.47, 0.42], [0.63, 0.78], [0.73, 0.65], [0.9, 1.08], [1, 1]];

export interface Prefix {
  anchors: Anchor[];
  /** แท่งของ swing สองคู่สุดท้าย (เก่า, ใหม่) ในมุมฝั่ง buy */
  highs: [number, number];
  lows: [number, number];
}

/** เทรนด์จาก from ไป to (to < from = ขาลง) จบที่แท่ง bars - 1 */
export function trendPrefix(from: number, to: number, bars: number): Prefix {
  const anchors = SHAPE.map(([t, v]) => ({ at: Math.round(t * (bars - 1)), price: round2(from + (to - from) * v) }));
  const at = (i: number) => anchors[i].at;
  const up = to > from;
  return {
    anchors,
    highs: up ? [at(5), at(7)] : [at(4), at(6)],
    lows: up ? [at(4), at(6)] : [at(5), at(7)],
  };
}

// ---------------------------------------------------------------- tape

/** เขียนแท่งต่อจาก prefix ทีละช่วง ทุกเมธอดต่อราคาจากแท่งก่อนหน้าเสมอ (ไม่มี gap) */
export class Tape {
  private readonly bars: Record<number, Candle> = {};
  private readonly rand: () => number;
  /** index ของแท่งถัดไป */
  next: number;
  price: number;

  constructor(
    private readonly start: number,
    private readonly startPrice: number,
    private readonly zf: number,
    seed: number,
  ) {
    this.next = start;
    this.price = startPrice;
    this.rand = mulberry32(seed + 1000);
  }

  /** แท่ง base หนึ่งแท่ง: open = close ก่อนหน้า */
  bar(h: number, l: number, c: number): number {
    const o = this.price;
    const candle = { o: round2(o), h: round2(Math.max(h, o, c)), l: round2(Math.min(l, o, c)), c: round2(c) };
    const index = this.next;
    this.bars[index] = candle;
    this.price = candle.c;
    this.next++;
    return index;
  }

  /** แท่งบน TF โซนหนึ่งแท่ง [high, low, close]; คืน index แท่ง base แรกของมัน */
  zone(h: number, l: number, c: number): number {
    const first = this.next;
    const o = this.price;
    const up = c >= o;
    // ความแกว่งระหว่างทาง: ทำให้แท่ง TF เข้าดูเป็นธรรมชาติ โดย OHLC ของแท่ง TF โซนไม่เปลี่ยน
    const swing = Math.min(1.8, (h - l) * 0.45);
    for (let k = 1; k <= this.zf; k++) {
      const path = o + ((c - o) * k) / this.zf + (this.rand() - 0.5) * swing;
      const close = k === this.zf ? c : Math.min(h, Math.max(l, path));
      const wick = 0.1 + this.rand() * 0.5;
      let high = Math.min(h, Math.max(this.price, close) + wick);
      let low = Math.max(l, Math.min(this.price, close) - wick);
      // ไส้สุดของแท่งใหญ่: ฝั่งสวนทางอยู่แท่งแรก ฝั่งตามทางอยู่แท่งสุดท้าย
      if (k === (up ? this.zf : 1)) high = h;
      if (k === (up ? 1 : this.zf)) low = l;
      this.bar(high, low, close);
    }
    return first;
  }

  /**
   * ขาของราคาบน TF โซน n แท่ง จบด้วยจุดกลับตัวที่ to พอดี
   * tail = ระยะจากปลายไส้ถึงราคาปิดของแท่งกลับตัว (กำหนดความหนาของโซน)
   */
  leg(to: number, n: number, tail = 2.5): number {
    const from = this.price;
    const dir = Math.sign(to - from);
    const last = to - dir * tail;
    if (Math.sign(last - from) !== dir) throw new Error(`leg ${from} → ${to} is shorter than its tail`);
    let index = this.next;
    for (let k = 1; k <= n; k++) {
      const close = from + ((last - from) * k) / n;
      let high = Math.max(this.price, close) + 0.5;
      let low = Math.min(this.price, close) - 0.5;
      if (k === n && dir > 0) high = to;
      if (k === n && dir < 0) low = to;
      index = this.zone(high, low, close);
    }
    return index;
  }

  /** จุดหักเหบน TF เข้า: [ราคา, จำนวนแท่ง]; คืน index ของแท่งกลับตัวแต่ละจุด */
  zig(points: [number, number][], tail = 0.8): number[] {
    return points.map(([to, n]) => {
      const from = this.price;
      const dir = Math.sign(to - from);
      const last = to - dir * tail;
      let index = this.next;
      for (let k = 1; k <= n; k++) {
        const close = from + ((last - from) * k) / n;
        let high = Math.max(this.price, close) + 0.15;
        let low = Math.min(this.price, close) - 0.15;
        if (k === n && dir > 0) high = to;
        if (k === n && dir < 0) low = to;
        index = this.bar(high, low, close);
      }
      return index;
    });
  }

  /** ไหลลงแบบเรียบ: ไม่มี pin bar, engulfing หรือการเบรกโครงสร้าง */
  quiet(to: number, n: number): void {
    const from = this.price;
    if (to >= from - 0.1 * n) throw new Error(`quiet approach must move down: ${from} → ${to}`);
    // ขนาดก้าวไม่เท่ากันแต่ลงทางเดียว; ไส้ล่างสั้นกว่าเนื้อเสมอจึงไม่กลายเป็น pin bar
    const weights = Array.from({ length: n }, () => 0.45 + this.rand() * 1.1);
    const total = weights.reduce((sum, w) => sum + w, 0);
    let done = 0;
    for (let k = 0; k < n; k++) {
      done += weights[k];
      const close = k === n - 1 ? to : from + ((to - from) * done) / total;
      const body = this.price - close;
      this.bar(this.price + 0.05 + this.rand() * 0.35, close - Math.min(0.1, body * 0.8), close);
    }
  }

  /** เดินราคาแบบธรรมชาติบน TF เข้า (ใช้ช่วงผลลัพธ์) */
  walk(to: number, n: number): void {
    const from = this.price;
    for (let k = 1; k <= n; k++) {
      const close = k === n ? to : from + ((to - from) * k) / n + (this.rand() - 0.5) * 0.8;
      this.bar(Math.max(this.price, close) + 0.2 + this.rand() * 0.4, Math.min(this.price, close) - 0.2 - this.rand() * 0.4, close);
    }
  }

  /** bullish pin bar ที่ไส้ลงถึง low */
  pin(low: number): number {
    const o = this.price;
    if (o - low < 0.95) throw new Error(`pin bar needs a longer wick: open ${o}, low ${low}`);
    return this.bar(o + 0.6, low, o + 0.4);
  }

  spec(args: { id: string; seed: number; baseTF: TF; anchors: Anchor[]; noise?: number; mirror?: number }): ScenarioSpec {
    const { id, seed, baseTF, anchors, noise = 1, mirror } = args;
    return {
      id,
      seed,
      baseTF,
      noise,
      mirror,
      bars: this.next,
      anchors: [...anchors, { at: this.next - 1, price: this.price }],
      overrides: { [this.start - 1]: { c: this.startPrice }, ...this.bars },
    };
  }
}

// ---------------------------------------------------------------- มุมมองสองฝั่ง

export function sided(side: Side) {
  const long = side === 'long';
  const pick = <T>(a: T, b: T) => (long ? a : b);
  return {
    long,
    side,
    mirror: long ? undefined : MIRROR,
    high: pick<'high' | 'low'>('high', 'low'),
    low: pick<'high' | 'low'>('low', 'high'),
    up: pick<Dir>('up', 'down'),
    down: pick<Dir>('down', 'up'),
    support: pick<'support' | 'resistance'>('support', 'resistance'),
    resistance: pick<'support' | 'resistance'>('resistance', 'support'),
    demand: pick<'demand' | 'supply'>('demand', 'supply'),
    /** ปลายไส้ฝั่งที่ระบุ (มุม buy) ของแท่งจริง */
    lowOf: (c: Candle) => (long ? c.l : c.h),
    highOf: (c: Candle) => (long ? c.h : c.l),
    word: {
      order: pick('buy', 'sell'),
      trend: pick('ขาขึ้น', 'ขาลง'),
      marks: pick('ยอดและก้นยกขึ้น (HH, HL)', 'ยอดและก้นต่ำลง (LH, LL)'),
      support: pick('แนวรับ', 'แนวต้าน'),
      resistance: pick('แนวต้าน', 'แนวรับ'),
      top: pick('ยอด', 'ก้น'),
      bottom: pick('ก้น', 'ยอด'),
      up: pick('ขึ้น', 'ลง'),
      down: pick('ลง', 'ขึ้น'),
      above: pick('เหนือ', 'ใต้'),
      below: pick('ใต้', 'เหนือ'),
      zone: pick('Demand', 'Supply'),
      pin: pick('bullish pin bar', 'bearish pin bar'),
      discount: pick('discount (ครึ่งล่าง)', 'premium (ครึ่งบน)'),
      premium: pick('premium (ครึ่งบน)', 'discount (ครึ่งล่าง)'),
      upper: pick('บน', 'ล่าง'),
      lower: pick('ล่าง', 'บน'),
    },
  };
}

export type Sided = ReturnType<typeof sided>;

// ---------------------------------------------------------------- ประกอบเคส

export function kit(style: Style, side: Side) {
  const info = STYLES[style];
  const zf = factorFor(style, info.zone);
  const bf = factorFor(style, info.bias);
  return { style, info, zf, bf, s: sided(side) };
}

export type Kit = ReturnType<typeof kit>;

/** จำนวนแท่ง prefix: ให้ TF ใหญ่มีอย่างน้อย 40 แท่ง และ TF โซนมีตามที่ขอ */
export function prefixBars(k: Kit, zoneCandles = 0): number {
  return Math.ceil(Math.max(40 * k.bf, zoneCandles * k.zf) / k.bf) * k.bf;
}

/** ป้าย HH/HL (หรือ LH/LL) สองคู่สุดท้ายของเทรนด์บน TF ใหญ่ */
export function biasMarks(k: Kit, base: Candle[], prefix: Prefix): Annotation[] {
  const { info, s } = k;
  return [
    swing('h1', info.bias, base, info.entry, prefix.highs[0], s.high),
    swing('l1', info.bias, base, info.entry, prefix.lows[0], s.low),
    swing('h2', info.bias, base, info.entry, prefix.highs[1], s.high),
    swing('l2', info.bias, base, info.entry, prefix.lows[1], s.low),
  ];
}

export const BIAS_IDS = ['h1', 'l1', 'h2', 'l2'];

export function candlesFor(spec: ScenarioSpec, factor = 1): Candle[] {
  return aggregate(generate(spec), factor);
}

/** แท่งบน TF โซนที่มีแท่ง base bar อยู่ */
export function zoneCandle(k: Kit, base: Candle[], bar: number): Candle {
  return aggregate(base, k.zf)[toView(bar, k.zf)];
}

export function confirmMark(k: Kit, trigger: number): Annotation {
  return { id: 'confirm', tf: k.info.entry, kind: 'candle', pattern: 'pin', side: k.s.side, bar: trigger };
}

export function plan(k: Kit, base: Candle[], trigger: number, invalidation: number, tp: number): PositionAnnotation {
  return buildPosition({ id: 'position', tf: k.info.entry, base, triggerBar: trigger, side: k.s.side, invalidation, tp });
}

export const planText = (p: PositionAnnotation) =>
  `Entry ${p.entry.toFixed(2)} · SL ${p.sl.toFixed(2)} · TP ${p.tp.toFixed(2)} · R:R 1:${riskReward(p).toFixed(1)}`;

/** แท่ง base แรกที่ annotation ทุกตัวในรายการรู้ครบแล้ว (ใช้กันการเห็นอนาคต) */
export function readyAt(base: Candle[], baseTF: TF, annotations: Annotation[], ids: string[], atLeast: number): number {
  const known = annotations.filter((a) => ids.includes(a.id)).map((a) => knownAt({ base, baseTF }, a));
  return Math.min(base.length - 1, Math.max(atLeast, ...known));
}

interface StepText {
  title?: string;
  text: string;
  show: string[];
  view?: TF;
  window?: number;
}

/** ลำดับมาตรฐาน: ภาพใหญ่ → ตี → รอ → ตัดสินใจ → ผลลัพธ์ */
export function standardSteps(args: {
  k: Kit;
  verdict: Verdict;
  ready: number;
  wait: number;
  trigger: number;
  end: number;
  context: StepText;
  draw: StepText;
  waiting: StepText;
  decision: StepText;
  result: StepText;
}): Step[] {
  const { k, verdict, ready, wait, trigger, end } = args;
  const step = (source: StepText, fallback: { title: string; view: TF; revealTo: number; window?: number }): Step => ({
    title: source.title ?? fallback.title,
    view: source.view ?? fallback.view,
    revealTo: fallback.revealTo,
    window: source.window ?? fallback.window,
    show: source.show,
    text: source.text,
  });
  return [
    step(args.context, { title: `ดูภาพใหญ่บน ${k.info.bias}`, view: k.info.bias, revealTo: ready }),
    step(args.draw, { title: `ตีบน ${k.info.zone}`, view: k.info.zone, revealTo: ready }),
    step(args.waiting, { title: 'รอที่จุดสำคัญ', view: k.info.entry, revealTo: Math.max(ready, wait), window: 40 }),
    step(args.decision, { title: verdict === 'no-trade' ? 'ตัดสินใจ: ไม่เข้า' : 'แท่งยืนยันปิด → เข้า', view: k.info.entry, revealTo: trigger, window: 40 }),
    step(args.result, { title: verdict === 'win' ? 'ผลลัพธ์: ถึง TP' : verdict === 'loss' ? 'ผลลัพธ์: โดน SL' : 'ผลลัพธ์', view: k.info.entry, revealTo: end }),
  ];
}

export function makeCase(args: {
  k: Kit;
  id: string;
  setupId: SetupId;
  verdict: Verdict;
  title: string;
  summary: string;
  takeaway: string;
  spec: ScenarioSpec;
  annotations: Annotation[];
  steps: Step[];
  decisionBar: number;
  missing?: ChecklistItemId[];
}): CaseStudy {
  const { k, ...rest } = args;
  return { ...rest, style: k.style, side: k.s.side };
}

export const factorOf = (spec: ScenarioSpec, tf: TF) => factorBetween(spec.baseTF, tf);

import type { Candle, ScenarioSpec } from './types';

/** ระยะขั้นต่ำที่แท่งอื่นต้องห่างจากราคาของจุดหักเห */
export const TICK = 0.1;

export const round2 = (v: number) => Math.round(v * 100) / 100;

/** PRNG แบบมี seed: seed เดิมได้ข้อมูลเดิมทั้งบน server และ browser */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Turn = 'high' | 'low' | null;

function turningPoints(prices: number[]): Turn[] {
  return prices.map((p, k) => {
    if (k === 0 || k === prices.length - 1) return null;
    if (p > prices[k - 1] && p > prices[k + 1]) return 'high';
    if (p < prices[k - 1] && p < prices[k + 1]) return 'low';
    return null;
  });
}

function assertSpec(spec: ScenarioSpec) {
  const { anchors, bars, id } = spec;
  if (anchors.length < 2) throw new Error(`${id}: need at least 2 anchors`);
  if (anchors[0].at !== 0) throw new Error(`${id}: first anchor must be at bar 0`);
  if (anchors[anchors.length - 1].at !== bars - 1) throw new Error(`${id}: last anchor must be at bar ${bars - 1}`);
  for (let k = 1; k < anchors.length; k++) {
    if (anchors[k].at - anchors[k - 1].at < 3) throw new Error(`${id}: anchors ${k - 1} and ${k} are closer than 3 bars`);
  }
}

/**
 * สร้างแท่งเทียนจากจุดหักเห
 * - แท่งที่จุดยอด: high = ราคา anchor พอดี, จุดก้น: low = ราคา anchor พอดี
 * - แท่งระหว่างจุดหักเหสองจุดจะไม่แตะราคาของจุดหักเหนั้น
 */
export function generate(spec: ScenarioSpec): Candle[] {
  assertSpec(spec);
  const { anchors, bars, noise, overrides = {} } = spec;
  const rand = mulberry32(spec.seed);
  const prices = anchors.map((a) => a.price);
  const turns = turningPoints(prices);
  const out: Candle[] = [];
  let k = 0;

  for (let i = 0; i < bars; i++) {
    // สุ่มครบ 3 ค่าทุกแท่งเสมอ เพื่อให้การแก้แท่งหนึ่งไม่เลื่อนค่าของแท่งอื่น
    const r1 = rand();
    const r2 = rand();
    const r3 = rand();

    while (k < anchors.length - 2 && i >= anchors[k + 1].at) k++;
    const a = anchors[k];
    const b = anchors[k + 1];
    const here = i === a.at ? k : i === b.at ? k + 1 : -1;
    const turn: Turn = here >= 0 ? turns[here] : null;

    // เพดาน/พื้นที่แท่งนี้ห้ามแตะ
    let ceil = Infinity;
    let floor = -Infinity;
    const bounding = turn ? [here - 1, here + 1] : [k, k + 1];
    for (const j of bounding) {
      if (j < 0 || j >= anchors.length || j === here) continue;
      if (turns[j] === 'high') ceil = Math.min(ceil, prices[j] - TICK);
      if (turns[j] === 'low') floor = Math.max(floor, prices[j] + TICK);
    }

    let c: number;
    if (turn) {
      const price = prices[here];
      const gap = Math.min(Math.abs(price - prices[here - 1]), Math.abs(price - prices[here + 1]));
      const d = Math.max(TICK * 3, Math.min(noise * (0.6 + r1), gap * 0.4));
      c = turn === 'high' ? price - d : price + d;
    } else if (here >= 0 && here > 0) {
      c = prices[here];
    } else {
      const path = a.price + ((b.price - a.price) * (i - a.at)) / (b.at - a.at);
      const lo = Math.min(a.price, b.price);
      const hi = Math.max(a.price, b.price);
      const margin = Math.min(TICK * 3, (hi - lo) * 0.1);
      c = Math.min(hi - margin, Math.max(lo + margin, path + (r1 - 0.5) * 2 * noise));
    }
    c = round2(c);

    const o = i === 0 ? prices[0] : out[i - 1].c;
    const bodyTop = Math.max(o, c);
    const bodyBottom = Math.min(o, c);
    let h = Math.max(bodyTop, Math.min(ceil, bodyTop + r2 * noise * 0.8));
    let l = Math.min(bodyBottom, Math.max(floor, bodyBottom - r3 * noise * 0.8));
    if (turn === 'high') h = Math.max(bodyTop, prices[here]);
    if (turn === 'low') l = Math.min(bodyBottom, prices[here]);

    const candle: Candle = { o: round2(o), h: round2(h), l: round2(l), c };

    const ov = overrides[i];
    if (ov) {
      candle.o = ov.o ?? candle.o;
      candle.c = ov.c ?? candle.c;
      candle.h = ov.h ?? Math.max(turn === 'high' ? prices[here] : candle.h, candle.o, candle.c);
      candle.l = ov.l ?? Math.min(turn === 'low' ? prices[here] : candle.l, candle.o, candle.c);
      if (candle.h < Math.max(candle.o, candle.c) || candle.l > Math.min(candle.o, candle.c)) {
        throw new Error(`${spec.id}: override at bar ${i} makes an impossible candle ${JSON.stringify(candle)}`);
      }
    }
    out.push(candle);
  }
  return spec.mirror === undefined ? out : mirrorCandles(out, spec.mirror);
}

/** กลับกราฟแนวตั้งแบบสมมาตรเป๊ะ: high กับ low สลับกัน โครงสร้างและ ATR เท่าเดิม */
export function mirrorCandles(candles: Candle[], mirror: number): Candle[] {
  return candles.map((c) => ({ o: round2(mirror - c.o), h: round2(mirror - c.l), l: round2(mirror - c.h), c: round2(mirror - c.c) }));
}

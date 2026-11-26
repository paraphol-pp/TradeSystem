import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aggregate } from './aggregate';
import { fvgs, isEngulfing, isInsideBar, isPinBar, isSwingHigh, isSwingLow, orderBlockIndex, firstCloseBeyond, swingPoints, trendAt } from './detect';
import { generate } from './generate';
import { atr, ema } from './indicators';
import type { Candle, ScenarioSpec } from './types';

/** PLAN.md หัวข้อ 5.4 — ตรวจมือแล้ว [o,h,l,c] */
const FIXTURE: Candle[] = (
  [
    [100, 102, 99, 101], [101, 104, 100, 103], [103, 106, 102, 105], [105, 105.5, 102, 102.5], [102.5, 103, 100.5, 101],
    [101, 101.5, 98, 99], [99, 101, 98.5, 100.5], [100.5, 101, 99, 99.5], [99.5, 104, 99.4, 103.8], [103.8, 108, 103, 107.5],
    [107.5, 109, 106.5, 108], [108, 108.5, 104, 104.5], [104.5, 105, 100.5, 102.5], [102.5, 107, 102, 106.5], [106.5, 112, 106, 111.5],
  ] as const
).map(([o, h, l, c]) => ({ o, h, l, c }));

test('fixture: swing points', () => {
  assert.deepEqual(swingPoints(FIXTURE), { highs: [2, 10], lows: [5, 12] });
});

test('fixture: a swing is only confirmed after two candles to its right', () => {
  assert.deepEqual(swingPoints(FIXTURE, 3).highs, []);
  assert.deepEqual(swingPoints(FIXTURE, 4).highs, [2]);
});

test('fixture: break of 106 happens on the candle that closes above it', () => {
  assert.equal(firstCloseBeyond(FIXTURE, 106, 3, 'up'), 9);
});

test('fixture: fair value gaps and order block', () => {
  const gaps = fvgs(FIXTURE);
  assert.deepEqual(gaps.filter((g) => g.dir === 'up').map((g) => g.mid), [8, 9, 13]);
  assert.deepEqual(gaps.filter((g) => g.dir === 'down').map((g) => g.mid), [4, 11]);
  const ob = orderBlockIndex(FIXTURE, 9, 'up');
  assert.equal(ob, 7);
  assert.deepEqual([FIXTURE[ob].l, FIXTURE[ob].h], [99, 101]);
});

test('candle patterns', () => {
  assert.equal(isPinBar({ o: 10, h: 10.5, l: 7, c: 10.4 }, 'long'), true);
  assert.equal(isPinBar({ o: 10, h: 13, l: 9, c: 10.2 }, 'long'), false);
  assert.equal(isPinBar({ o: 10, h: 13, l: 9.8, c: 9.9 }, 'short'), true);
  assert.equal(isEngulfing({ o: 10, h: 10.2, l: 8.8, c: 9 }, { o: 9, h: 10.6, l: 8.9, c: 10.5 }, 'long'), true);
  assert.equal(isEngulfing({ o: 10, h: 10.2, l: 8.8, c: 9 }, { o: 9, h: 10, l: 8.9, c: 9.8 }, 'long'), false);
  assert.equal(isInsideBar({ o: 10, h: 12, l: 8, c: 11 }, { o: 11, h: 11.5, l: 9, c: 10 }), true);
});

test('trend: rising swings are up', () => {
  const spec: ScenarioSpec = {
    id: 't', seed: 1, baseTF: 'M15', bars: 61, noise: 0.2,
    anchors: [{ at: 0, price: 100 }, { at: 10, price: 120 }, { at: 20, price: 110 }, { at: 30, price: 130 }, { at: 40, price: 120 }, { at: 50, price: 140 }, { at: 60, price: 135 }],
  };
  assert.equal(trendAt(generate(spec)), 'up');
});

const SPEC: ScenarioSpec = {
  id: 'g', seed: 7, baseTF: 'M15', bars: 120, noise: 3,
  anchors: [{ at: 0, price: 2000 }, { at: 30, price: 2040 }, { at: 60, price: 2010 }, { at: 90, price: 2060 }, { at: 119, price: 2030 }],
};

test('generate: same seed gives the same candles', () => {
  assert.deepEqual(generate(SPEC), generate(SPEC));
  assert.notDeepEqual(generate(SPEC), generate({ ...SPEC, seed: 8 }));
});

test('generate: turning anchors are exact, unique pivots', () => {
  const cs = generate(SPEC);
  assert.equal(cs[30].h, 2040);
  assert.equal(cs[60].l, 2010);
  assert.equal(cs[90].h, 2060);
  assert.equal(isSwingHigh(cs, 30), true);
  assert.equal(isSwingLow(cs, 60), true);
  assert.equal(isSwingHigh(cs, 90), true);
  assert.ok(cs.slice(1, 60).every((c, i) => i + 1 === 30 || c.h < 2040));
});

test('generate: candles are valid and continuous', () => {
  const cs = generate(SPEC);
  cs.forEach((c, i) => {
    assert.ok(c.h >= Math.max(c.o, c.c) && c.l <= Math.min(c.o, c.c), `candle ${i}`);
    if (i > 0) assert.equal(c.o, cs[i - 1].c, `gap before ${i}`);
  });
});

test('generate: an override changes only that candle and the next open', () => {
  const plain = generate(SPEC);
  const changed = generate({ ...SPEC, overrides: { 45: { c: 2025 } } });
  assert.equal(changed[45].c, 2025);
  assert.equal(changed[46].o, 2025);
  assert.deepEqual(changed.slice(0, 45), plain.slice(0, 45));
  assert.deepEqual(changed.slice(47), plain.slice(47));
});

test('generate: an impossible override is rejected', () => {
  assert.throws(() => generate({ ...SPEC, overrides: { 45: { c: 2025, h: 2000 } } }), /impossible/);
});

test('aggregate: groups candles and keeps a forming one', () => {
  const out = aggregate(FIXTURE.slice(0, 5), 4);
  assert.deepEqual(out, [{ o: 100, h: 106, l: 99, c: 102.5 }, { o: 102.5, h: 103, l: 100.5, c: 101 }]);
});

test('atr and ema', () => {
  const flat: Candle[] = Array.from({ length: 30 }, () => ({ o: 10, h: 11, l: 9, c: 10 }));
  assert.equal(atr(flat)[29], 2);
  assert.deepEqual(ema(flat, 20).slice(18, 21), [null, 10, 10]);
});

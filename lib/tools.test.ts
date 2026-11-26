import assert from 'node:assert/strict';
import { test } from 'node:test';
import { makeScale, niceTicks } from './chart/scale';
import { scoreZone } from './practice/score';
import { activeWindows, isMarketClosed, nyToThai } from './session';
import { fillTf } from './styles';

const summer = new Date('2026-07-15T12:00:00Z');
const winter = new Date('2026-12-15T12:00:00Z');

test('session: New York 07:00 in Thai time follows US daylight saving', () => {
  assert.equal(nyToThai(summer, 7, 0), '18:00');
  assert.equal(nyToThai(winter, 7, 0), '19:00');
  assert.equal(nyToThai(summer, 8, 30), '19:30');
  assert.equal(nyToThai(winter, 14, 0), '02:00');
});

test('session: weekend is closed', () => {
  assert.equal(isMarketClosed(new Date('2026-07-18T12:00:00Z')), true); // เสาร์
  assert.equal(isMarketClosed(new Date('2026-07-17T21:30:00Z')), true); // ศุกร์ 17:30 NY
  assert.equal(isMarketClosed(new Date('2026-07-19T20:00:00Z')), true); // อาทิตย์ 16:00 NY
  assert.equal(isMarketClosed(new Date('2026-07-19T22:00:00Z')), false); // อาทิตย์ 18:00 NY
  assert.equal(isMarketClosed(summer), false);
});

test('session: active window', () => {
  assert.deepEqual(activeWindows(new Date('2026-07-15T12:00:00Z')).map((w) => w.id), ['newyork']);
  assert.deepEqual(activeWindows(new Date('2026-07-15T18:00:00Z')).map((w) => w.id), []);
});

test('zone scoring', () => {
  const answer = { bottom: 100, top: 102 };
  const atr = 4;
  assert.equal(scoreZone({ bottom: 101, top: 103 }, answer, atr).grade, 'pass');
  assert.equal(scoreZone({ bottom: 103, top: 105 }, answer, atr).grade, 'near');
  assert.equal(scoreZone({ bottom: 106, top: 108 }, answer, atr).grade, 'fail');
  const wide = scoreZone({ bottom: 95, top: 107 }, answer, atr);
  assert.equal(wide.grade, 'fail');
  assert.match(wide.messages[0], /กว้างเกินไป/);
});

test('timeframe names follow the chosen style', () => {
  assert.equal(fillTf('ดู {bias} แล้ว {zone} เข้า {entry}', 'swing'), 'ดู D1 แล้ว H4 เข้า H1');
});

test('chart scale converts back and forth', () => {
  const s = makeScale({ min: 3900, max: 4100, top: 10, height: 300, left: 8, width: 600, start: 40, slots: 100 });
  for (const price of [3900, 3987.65, 4100]) assert.ok(Math.abs(s.yToPrice(s.priceToY(price)) - price) < 1e-6);
  for (const bar of [40, 77, 139]) assert.equal(s.xToBar(s.barToX(bar)), bar);
  assert.deepEqual(niceTicks(3987, 4041), [4000, 4020, 4040]);
});

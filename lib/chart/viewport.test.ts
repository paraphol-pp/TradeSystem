import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clampViewport, firstVisible, panViewport, zoomViewport } from './viewport';

test('viewport stays inside the data', () => {
  assert.deepEqual(clampViewport({ count: 500, offset: -4 }, 200, 300), { count: 200, offset: 0 });
  assert.deepEqual(clampViewport({ count: 3, offset: 999 }, 200, 300), { count: 12, offset: 188 });
  assert.deepEqual(clampViewport({ count: 90, offset: 0 }, 8, 300), { count: 8, offset: 0 });
});

test('zoom keeps the bar under the pointer in place', () => {
  const before = { count: 100, offset: 50 };
  for (const anchor of [0, 0.5, 1]) {
    const after = zoomViewport(before, 0.5, anchor, 400, 400);
    assert.equal(after.count, 50);
    const was = firstVisible(before, 400) + anchor * before.count;
    const now = firstVisible(after, 400) + anchor * after.count;
    assert.ok(Math.abs(was - now) <= 1, `anchor ${anchor}: ${was} vs ${now}`);
  }
});

test('zooming out stops at the limit and panning stops at both ends', () => {
  assert.equal(zoomViewport({ count: 100, offset: 0 }, 10, 1, 400, 250).count, 250);
  assert.deepEqual(panViewport({ count: 100, offset: 0 }, -20, 400, 400), { count: 100, offset: 0 });
  assert.deepEqual(panViewport({ count: 100, offset: 0 }, 1000, 400, 400), { count: 100, offset: 300 });
});

/** ตัวอย่างคลิกในหน้าเครื่องมือต้องตรงกับแท่งเทียน และไม่เห็นอนาคต */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findTerm } from '../content/glossary';
import { LESSONS, SETUPS } from '../content/meta';
import { TOOLS, WORKFLOW, findTool } from '../content/tools';
import { aggregate, toView } from './chart/aggregate';
import { generate } from './chart/generate';
import { factorBetween } from './chart/timeframe';
import type { Annotation, ChannelAnnotation, FibAnnotation, PositionAnnotation, TrendlineAnnotation, ZoneAnnotation } from './chart/types';
import { validateAnnotation, validateShown } from './chart/validate';

const EPS = 0.011;
const same = (a: number, b: number) => assert.ok(Math.abs(a - b) <= EPS, `${a} should equal ${b}`);

for (const tool of TOOLS.filter((t) => t.demo)) {
  test(`tool demo ${tool.id} tells the truth`, () => {
    const demo = tool.demo!;
    const base = generate(demo.spec);
    const ctx = { base, baseTF: demo.spec.baseTF, decisionBar: demo.revealTo };
    assert.deepEqual(demo.annotations.flatMap((a) => validateAnnotation(ctx, a)), []);
    for (const show of [demo.intro.show, ...demo.clicks.map((c) => c.show)]) {
      assert.deepEqual(validateShown(ctx, demo.annotations, show, demo.view, demo.revealTo), []);
    }

    const factor = factorBetween(demo.spec.baseTF, demo.view);
    const view = aggregate(base.slice(0, demo.revealTo + 1), factor);
    for (const click of demo.clicks) {
      assert.ok(click.bar >= 0 && click.bar <= demo.revealTo, 'click is on a candle that is on screen');
      const candle = view[toView(click.bar, factor)];
      if (click.snap) same(click.price, { high: candle.h, low: candle.l, close: candle.c }[click.snap]);
    }
  });
}

const annotation = <T extends Annotation>(toolId: string, id: string) => findTool(toolId)!.demo!.annotations.find((a) => a.id === id) as T;
const clicks = (toolId: string) => findTool(toolId)!.demo!.clicks;

test('clicking where the demo says really produces the drawing it shows', () => {
  const zone = annotation<ZoneAnnotation>('rectangle', 'zone');
  same(clicks('rectangle')[0].price, zone.top);
  same(clicks('rectangle')[1].price, zone.bottom);

  const line = annotation<TrendlineAnnotation>('trend-line', 'line');
  for (const [i, end] of [line.a, line.b].entries()) {
    assert.equal(clicks('trend-line')[i].bar, end.bar);
    same(clicks('trend-line')[i].price, end.price);
  }

  const fib = annotation<FibAnnotation>('fib', 'fib');
  same(clicks('fib')[0].price, fib.start.price);
  same(clicks('fib')[1].price, fib.end.price);
  assert.ok(clicks('fib')[0].bar < clicks('fib')[1].bar, 'start of the leg is clicked first');

  const position = annotation<PositionAnnotation>('position', 'position');
  assert.deepEqual(clicks('position').map((c) => c.price), [position.entry, position.sl, position.tp]);
  assert.ok(Math.abs(position.tp - position.entry) / Math.abs(position.entry - position.sl) >= 2);
});

test('the validator rejects a channel whose third point is wrong', () => {
  const demo = findTool('parallel-channel')!.demo!;
  const base = generate(demo.spec);
  const ctx = { base, baseTF: demo.spec.baseTF, decisionBar: demo.revealTo };
  const channel = demo.annotations.find((a): a is ChannelAnnotation => a.kind === 'channel')!;
  assert.match(validateAnnotation(ctx, { ...channel, c: { ...channel.c, price: channel.c.price - 5 } }).join(';'), /third point|closes outside/);
  assert.match(validateAnnotation(ctx, { ...channel, c: channel.a }).join(';'), /third point|wrong side/);
});

test('tool pages are complete and every link points at something real', () => {
  assert.equal(new Set(TOOLS.map((t) => t.id)).size, TOOLS.length);
  for (const t of TOOLS) {
    assert.ok(t.how.length > 0 && t.mistakes.length > 0, t.id);
    for (const id of t.setups) assert.ok(SETUPS.some((s) => s.id === id), `${t.id} → ${id}`);
    for (const id of t.lessons) assert.ok(LESSONS.some((l) => l.id === id), `${t.id} → ${id}`);
    if (t.doc) assert.match(t.doc, /^https:\/\/(www|in)\.tradingview\.com\/support\//);
    const text = JSON.stringify([t.summary, t.how, t.settings, t.mistakes]);
    for (const m of text.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]*)?\]\]/g)) assert.ok(findTerm(m[1]), `unknown term [[${m[1]}]]`);
  }
  for (const setup of SETUPS) assert.ok(TOOLS.some((t) => t.id !== 'position' && t.setups.includes(setup.id)), `${setup.id} has no drawing tool`);
  for (const step of WORKFLOW) assert.ok(findTool(step.tool), step.tool);
});

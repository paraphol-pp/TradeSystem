/** ตรวจเนื้อหาทุกชิ้นกับข้อมูลแท่งเทียน: กราฟที่ "พูดผิด" ต้องทำให้ test แดง */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CASES } from '../content/cases';
import { LESSON_CONTENT } from '../content/lessons';
import { LESSONS, SETUPS } from '../content/meta';
import { GLOSSARY, findTerm } from '../content/glossary';
import { DRILLS } from '../content/practice';
import { QUIZ } from '../content/quiz';
import { ROADMAP } from '../content/roadmap';
import { SETUP_CONTENT } from '../content/setups';
import { MARKETS, SITUATIONS } from '../content/situations';
import { aggregate, toView } from './chart/aggregate';
import { matchesPattern, swingPoints } from './chart/detect';
import { generate } from './chart/generate';
import { lastAtr } from './chart/indicators';
import { decide, validateCase } from './chart/rules';
import { factorBetween } from './chart/timeframe';
import type { CandlePattern, ZoneAnnotation } from './chart/types';
import { validateAnnotation, validateShown } from './chart/validate';
import type { FigureData } from './content-types';
import { scoreZone } from './practice/score';

for (const c of CASES) {
  test(`case ${c.id} tells the truth`, () => assert.deepEqual(validateCase(c), []));
}

test('case ids are unique and every ready setup has a win, a loss and a no-trade case', () => {
  assert.equal(new Set(CASES.map((c) => c.id)).size, CASES.length);
  for (const setup of SETUPS.filter((s) => s.ready)) {
    const verdicts = new Set(CASES.filter((c) => c.setupId === setup.id).map((c) => c.verdict));
    assert.deepEqual([...verdicts].sort(), ['loss', 'no-trade', 'win'], setup.id);
  }
});

test('ready flags match the content that exists', () => {
  assert.deepEqual(LESSONS.filter((l) => l.ready).map((l) => l.id).sort(), Object.keys(LESSON_CONTENT).sort());
  assert.deepEqual(SETUPS.filter((s) => s.ready).map((s) => s.id).sort(), Object.keys(SETUP_CONTENT).sort());
});

test('plan content is complete: 11 lessons, 10 setups, 30 cases', () => {
  assert.equal(Object.keys(LESSON_CONTENT).length, 11);
  assert.equal(Object.keys(SETUP_CONTENT).length, 10);
  assert.equal(CASES.length, 30);
  for (const style of ['scalp', 'day', 'swing']) assert.ok(CASES.some((c) => c.style === style && c.side === 'long') && CASES.some((c) => c.style === style && c.side === 'short'), style);
});

test('a no-trade case misses a condition that its setup actually lists', () => {
  for (const c of CASES.filter((x) => x.verdict === 'no-trade')) {
    const listed = new Set(SETUP_CONTENT[c.setupId]!.conditions.map((x) => x.id));
    for (const id of c.missing!) assert.ok(listed.has(id), `${c.id} misses "${id}" which ${c.setupId} does not list`);
  }
});

function figureErrors(figure: FigureData): string[] {
  const base = generate(figure.spec);
  const ctx = { base, baseTF: figure.spec.baseTF, decisionBar: figure.revealTo };
  return [
    ...figure.annotations.flatMap((a) => validateAnnotation(ctx, a)),
    ...validateShown(ctx, figure.annotations, figure.annotations.map((a) => a.id), figure.view, figure.revealTo),
  ];
}

test('lesson figures tell the truth', () => {
  for (const lesson of Object.values(LESSON_CONTENT)) {
    for (const section of lesson.sections) {
      for (const figure of [section.figure, section.secondFigure]) {
        if (figure) assert.deepEqual(figureErrors(figure), [], `${lesson.id}/${section.id}`);
      }
    }
  }
});

test('setup figures tell the truth', () => {
  for (const setup of Object.values(SETUP_CONTENT)) {
    setup.steps.forEach((step, n) => assert.deepEqual(figureErrors(step.figure), [], `${setup.id} step ${n + 1}`));
  }
});

const swingLowsInside = (zone: ZoneAnnotation, view: ReturnType<typeof generate>) =>
  swingPoints(view).lows.filter((i) => view[i].l >= zone.bottom && view[i].l <= zone.top).length;

for (const q of QUIZ) {
  test(`quiz ${q.id} has one correct, verified answer`, () => {
    const base = generate(q.spec);
    const ctx = { base, baseTF: q.spec.baseTF, decisionBar: q.askAt };
    assert.ok(q.choices.some((c) => c.id === q.answer));
    assert.deepEqual(validateShown(ctx, q.annotations, q.shownAtAsk, q.view, q.askAt), []);
    assert.deepEqual(validateShown(ctx, q.annotations, q.shownAtReveal, q.view, q.revealTo), []);

    const distractors = new Set(q.choices.filter((c) => c.id !== q.answer).map((c) => c.annotationId));
    for (const a of q.annotations.filter((x) => !distractors.has(x.id) && !q.choices.some((c) => c.annotationId === x.id))) {
      assert.deepEqual(validateAnnotation(ctx, a), [], a.id);
    }

    const factor = factorBetween(q.spec.baseTF, q.view);
    const view = aggregate(base.slice(0, q.askAt + 1), factor);
    if (q.category === 'zones') {
      const reference = q.annotations.find((a) => a.id === 'answer') as ZoneAnnotation;
      for (const choice of q.choices) {
        const zone = q.annotations.find((a) => a.id === choice.annotationId) as ZoneAnnotation;
        if (choice.id === q.answer) {
          assert.deepEqual([zone.bottom, zone.top], [reference.bottom, reference.top]);
          assert.ok(swingLowsInside(zone, view) >= 2, `${choice.id} should hold two swing lows`);
        } else {
          assert.ok(swingLowsInside(zone, view) < 2, `${choice.id} must not also be a valid support`);
        }
      }
    } else if (q.category === 'candles') {
      const bar = toView(q.askAt, factor);
      for (const choice of q.choices) {
        assert.equal(matchesPattern(view, bar, choice.id as CandlePattern, 'long'), choice.id === q.answer, choice.id);
      }
    } else if (q.category === 'decision') {
      const zone = q.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone')!;
      assert.equal(decide(base, factorBetween(q.spec.baseTF, zone.tf), zone, 'long', q.askAt), q.answer);
    } else {
      assert.fail(`no verification written for category ${q.category}`);
    }
  });
}

for (const drill of DRILLS) {
  test(`practice ${drill.id} has a verified answer`, () => {
    const base = generate(drill.spec);
    const ctx = { base, baseTF: drill.spec.baseTF, decisionBar: drill.askAt };
    assert.deepEqual(validateAnnotation(ctx, drill.answer), []);
    assert.deepEqual(validateShown(ctx, [drill.answer], [drill.answer.id], drill.view, drill.askAt), []);
    const zone = drill.answer as ZoneAnnotation;
    const view = aggregate(base.slice(0, drill.askAt + 1), factorBetween(drill.spec.baseTF, drill.view));
    assert.equal(scoreZone(zone, zone, lastAtr(view)).grade, 'pass');
  });
}

const routes = new Set([
  ...LESSONS.filter((l) => l.ready).map((l) => `/learn/${l.id}`),
  ...SETUPS.filter((s) => s.ready).map((s) => `/setups/${s.id}`),
  '/practice',
  '/quiz',
  '/finder',
]);

test('internal links point at content that exists', () => {
  for (const item of [...QUIZ, ...DRILLS]) assert.ok(routes.has(item.lessonHref), `${item.id} → ${item.lessonHref}`);
  for (const term of GLOSSARY) if (term.href) assert.ok(routes.has(term.href), `${term.id} → ${term.href}`);
  for (const step of ROADMAP) {
    for (const link of step.links) assert.ok(routes.has(link.href), link.href);
    for (const id of step.lessons) assert.ok(routes.has(`/learn/${id}`), id);
    for (const id of step.setups) assert.ok(routes.has(`/setups/${id}`), id);
  }
});

test('glossary has at least 40 unique terms and every [[term]] used in content exists', () => {
  assert.ok(GLOSSARY.length >= 40);
  assert.equal(new Set(GLOSSARY.map((t) => t.id)).size, GLOSSARY.length);
  const text = JSON.stringify([LESSON_CONTENT, SETUP_CONTENT, SITUATIONS.map((s) => [s.draw, s.wait, s.plan, s.dont])]);
  const used = [...text.matchAll(/\[\[([a-z0-9-]+)(?:\|[^\]]*)?\]\]/g)].map((m) => m[1]);
  assert.ok(used.length > 20, 'content should link to the glossary');
  for (const id of used) assert.ok(findTerm(id), `unknown term [[${id}]]`);
});

test('every roadmap lesson appears once, so the path covers all lessons', () => {
  const listed = ROADMAP.flatMap((s) => s.lessons);
  assert.deepEqual([...listed].sort(), LESSONS.map((l) => l.id).sort());
});

test('the finder has the 13 situations, each reachable, with figures that tell the truth', () => {
  assert.deepEqual(SITUATIONS.map((s) => s.id), Array.from({ length: 13 }, (_, i) => `s${String(i + 1).padStart(2, '0')}`));
  for (const market of MARKETS) assert.ok(SITUATIONS.some((s) => s.markets.includes(market.id)), market.id);
  for (const s of SITUATIONS) {
    for (const id of s.setups) assert.ok(SETUP_CONTENT[id], `${s.id} → ${id}`);
    assert.deepEqual(figureErrors(s.figure), [], s.id);
  }
});

test('the validator rejects a case that lies', () => {
  const win = CASES.find((c) => c.id === 'sr-bounce-win')!;
  const edit = (id: string, patch: object) => ({
    ...win,
    annotations: win.annotations.map((a) => (a.id === id ? ({ ...a, ...patch } as typeof a) : a)),
  });
  const expect = (errors: string[], pattern: RegExp) => assert.ok(errors.some((e) => pattern.test(e)), `${pattern} not in ${JSON.stringify(errors)}`);

  expect(validateCase({ ...win, verdict: 'loss' }), /data says "win"/);
  expect(validateCase(edit('hh1', { label: 'LH' })), /data says HH/);
  expect(validateCase(edit('zone', { top: 4005 })), /differ from definition/);
  expect(validateCase(edit('position', { entry: 3999 })), /close of the trigger/);
  expect(validateCase(edit('position', { sl: 3996.2 })), /SL buffer/);
  expect(validateCase(edit('position', { tp: 4005 })), /R:R|TP should be/);
  expect(validateCase(edit('pin', { pattern: 'engulfing' })), /not a long engulfing/);
  expect(validateCase({ ...win, steps: [{ ...win.steps[3], revealTo: win.decisionBar - 1 }] }), /shows the future/);
});

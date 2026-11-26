/** ตรวจเนื้อหาทุกชิ้นกับข้อมูลแท่งเทียน: กราฟที่ "พูดผิด" ต้องทำให้ test แดง */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CASES } from '../content/cases';
import { LESSON_CONTENT } from '../content/lessons';
import { LESSONS, SETUPS } from '../content/meta';
import { GLOSSARY, findTerm } from '../content/glossary';
import { DRILLS, drillsOf } from '../content/practice';
import { SETUP_TECHNIQUES, TECHNIQUES, findTechnique } from '../content/techniques';
import { QUIZ } from '../content/quiz';
import { ROADMAP } from '../content/roadmap';
import { SETUP_CONTENT } from '../content/setups';
import { MARKETS, SITUATIONS } from '../content/situations';
import { aggregate, toView } from './chart/aggregate';
import { confirmationAt, matchesPattern, swingPoints, trendAt } from './chart/detect';
import { generate } from './chart/generate';
import { lastAtr } from './chart/indicators';
import { validateCase } from './chart/rules';
import { factorBetween, visibleOn } from './chart/timeframe';
import type { BreakAnnotation, CandlePattern, SweepAnnotation, ZoneAnnotation } from './chart/types';
import { validateAnnotation, validateShown } from './chart/validate';
import type { FigureData } from './content-types';
import { scoreDrill } from './practice/attempt';
import { perfectAttempt, wrongAttempt } from './practice/test-attempts';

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

/** จำนวน swing ชนิดเดียวกับโซน (แนวรับ = low, แนวต้าน = high) ที่อยู่ในกล่อง */
const swingsInside = (zone: ZoneAnnotation, view: ReturnType<typeof generate>, support: boolean) =>
  (support ? swingPoints(view).lows : swingPoints(view).highs).filter((i) => {
    const price = support ? view[i].l : view[i].h;
    return price >= zone.bottom && price <= zone.top;
  }).length;

test('the quiz has the planned mix and at least 40 questions', () => {
  assert.ok(QUIZ.length >= 40);
  assert.equal(new Set(QUIZ.map((q) => q.id)).size, QUIZ.length);
  const count = (c: string) => QUIZ.filter((q) => q.category === c).length;
  assert.ok(count('trend') >= 8 && count('structure') >= 8 && count('zones') >= 8 && count('candles') >= 6 && count('decision') >= 10);
});

for (const q of QUIZ) {
  test(`quiz ${q.id} has one correct, verified answer`, () => {
    const base = generate(q.spec);
    const ctx = { base, baseTF: q.spec.baseTF, decisionBar: q.askAt };
    assert.ok(q.choices.some((c) => c.id === q.answer));
    assert.ok(q.revealTo >= q.askAt);
    const candidates = new Set(q.choices.map((c) => c.annotationId).filter(Boolean));
    const real = q.annotations.filter((x) => !candidates.has(x.id));
    for (const a of real) assert.deepEqual(validateAnnotation(ctx, a), [], a.id);
    assert.deepEqual(validateShown(ctx, q.annotations, q.shownAtAsk, q.view, q.askAt), []);
    assert.deepEqual(validateShown(ctx, q.annotations, q.shownAtReveal, q.view, q.revealTo), []);

    const factor = factorBetween(q.spec.baseTF, q.view);
    const view = aggregate(base.slice(0, q.askAt + 1), factor);

    if (q.category === 'trend') {
      assert.equal(trendAt(view), q.answer);
    } else if (q.category === 'structure') {
      const event = q.annotations[0] as BreakAnnotation | SweepAnnotation;
      assert.equal(event.kind === 'sweep' ? 'sweep' : event.type.toLowerCase(), q.answer);
      assert.deepEqual(q.mark, { level: { bar: event.fromBar, price: event.level }, spotlight: [event.atBar] });
      assert.equal(toView(event.atBar, factor), view.length - 1, 'the event candle has just closed');
    } else if (q.category === 'zones') {
      const reference = q.annotations.find((a) => a.id === 'answer') as ZoneAnnotation;
      const atr = lastAtr(view);
      for (const choice of q.choices) {
        const zone = q.annotations.find((a) => a.id === choice.annotationId) as ZoneAnnotation;
        assert.ok(zone.top > zone.bottom, choice.id);
        const matches = Math.abs(zone.top - reference.top) < 0.011 && Math.abs(zone.bottom - reference.bottom) < 0.011;
        assert.equal(matches, choice.id === q.answer, `${choice.id} ${zone.bottom}-${zone.top} vs ${reference.bottom}-${reference.top}`);
        if (matches) continue;
        if (reference.role === 'support' || reference.role === 'resistance') {
          assert.ok(swingsInside(zone, view, reference.role === 'support') < 2, `${choice.id} must not also be a valid zone`);
        } else {
          const gap = Math.max(Math.abs(zone.top - reference.top), Math.abs(zone.bottom - reference.bottom));
          assert.ok(gap > 0.2 * atr, `${choice.id} is too close to the answer to tell apart (${gap.toFixed(2)}, ATR ${atr.toFixed(2)})`);
        }
      }
    } else if (q.category === 'candles') {
      const bar = toView(q.askAt, factor);
      for (const choice of q.choices) {
        assert.equal(matchesPattern(view, bar, choice.id as CandlePattern, q.side!), choice.id === q.answer, choice.id);
      }
    } else {
      const study = CASES.find((c) => c.id === q.caseId)!;
      if (q.answer === 'wait') {
        assert.ok(q.askAt < study.decisionBar || study.verdict === 'no-trade');
        assert.equal(confirmationAt(base.slice(0, q.askAt + 1), q.askAt, study.side), null, 'no confirmation yet');
      } else {
        assert.equal(q.askAt, study.decisionBar);
        assert.equal(study.verdict === 'no-trade' ? 'skip' : 'enter', q.answer);
      }
    }
  });
}

test('the FVG example shows a leg with more than one gap, so "how many" can be seen', () => {
  const example = drillsOf('fvg').at(-1)!;
  assert.ok(example.others!.length >= 1);
  assert.ok(example.guide.at(-1)!.show.length > 1);
});

test('there are drills for every technique and every drill tool', () => {
  assert.equal(new Set(DRILLS.map((d) => d.id)).size, DRILLS.length);
  assert.ok(DRILLS.length >= 15);
  for (const t of TECHNIQUES) assert.ok(drillsOf(t.id).length > 0, t.id);
  for (const ids of Object.values(SETUP_TECHNIQUES)) for (const id of ids) assert.ok(findTechnique(id), id);
});

for (const drill of DRILLS) {
  test(`practice ${drill.id} has a verified answer and walkthrough`, () => {
    const base = generate(drill.spec);
    const ctx = { base, baseTF: drill.spec.baseTF, decisionBar: drill.askAt };
    const factor = factorBetween(drill.spec.baseTF, drill.view);
    const view = aggregate(base.slice(0, drill.askAt + 1), factor);
    const answer = drill.annotations.find((a) => a.id === drill.answerId)!;
    assert.ok(answer, 'answer exists');
    for (const a of drill.annotations) assert.deepEqual(validateAnnotation(ctx, a), [], a.id);
    const all = drill.annotations.filter((a) => visibleOn(a, drill.view)).map((a) => a.id);
    assert.deepEqual(validateShown(ctx, drill.annotations, all, drill.view, drill.askAt), []);
    for (const step of drill.guide) {
      assert.deepEqual(validateShown(ctx, drill.annotations, step.show, drill.view, drill.askAt), [], step.text);
      const points = [...(step.marks ?? []).map((m) => m.bar), ...(step.spotlight ?? []), ...(step.ruler ? [step.ruler.from.bar, step.ruler.to.bar] : [])];
      for (const bar of points) assert.ok(bar >= 0 && bar <= drill.askAt, `${step.text}: bar ${bar} is outside the data`);
    }
    assert.ok(drill.guide.at(-1)!.show.length > 0, 'the walkthrough ends with the drawing');
    assert.deepEqual(scoreDrill(drill, perfectAttempt(drill, view), view).grade, 'pass');
    assert.notEqual(scoreDrill(drill, wrongAttempt(drill, view), view).grade, 'pass');
    if (answer.kind === 'swing') {
      const high = answer.label === 'HH' || answer.label === 'LH';
      const latest = (high ? swingPoints(view).highs : swingPoints(view).lows).at(-1);
      assert.equal(latest, toView(answer.bar, factor), 'the answer is the latest confirmed swing');
    }
  });
}

const routes = new Set([
  ...LESSONS.filter((l) => l.ready).map((l) => `/learn/${l.id}`),
  ...SETUPS.filter((s) => s.ready).map((s) => `/setups/${s.id}`),
  '/practice',
  ...TECHNIQUES.map((t) => `/practice/${t.id}`),
  '/quiz',
  '/finder',
]);

test('internal links point at content that exists', () => {
  for (const item of [...QUIZ, ...TECHNIQUES]) assert.ok(routes.has(item.lessonHref), `${item.id} → ${item.lessonHref}`);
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
  const text = JSON.stringify([LESSON_CONTENT, SETUP_CONTENT, SITUATIONS.map((s) => [s.draw, s.wait, s.plan, s.dont]), TECHNIQUES]);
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

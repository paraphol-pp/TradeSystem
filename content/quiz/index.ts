/**
 * แบบทดสอบจากกราฟ — คำตอบทุกข้อถูกตรวจกับข้อมูลใน lib/content.test.ts
 * สร้างจากเคสที่ผ่านตัวตรวจแล้ว ยกเว้นข้อแท่งเทียนที่สร้างข้อมูลเอง
 */
import { aggregate, toView } from '@/lib/chart/aggregate';
import { generate, round2 } from '@/lib/chart/generate';
import { factorBetween } from '@/lib/chart/timeframe';
import type { Annotation, BreakAnnotation, CandlePattern, ScenarioSpec, Side, SweepAnnotation, ZoneAnnotation } from '@/lib/chart/types';
import { knownAt } from '@/lib/chart/validate';
import type { QuizCategory, QuizQuestion } from '@/lib/content-types';
import { SR_BOUNCE_CASES, WIN_SPEC } from '../cases/sr-bounce';
import { caseById } from '../figures';
import { findSetup } from '../meta';

export const CATEGORY_LABEL: Record<QuizCategory, string> = {
  trend: 'อ่านทิศ',
  structure: 'BOS / CHoCH / Sweep',
  zones: 'ตีโซน (S/R, Demand, OB, FVG)',
  candles: 'แท่งเทียน',
  decision: 'เข้า / รอ / ไม่เข้า',
};

// ---------------------------------------------------------------- อ่านทิศ

const TREND_CHOICES = [
  { id: 'up', label: 'ขาขึ้น' },
  { id: 'down', label: 'ขาลง' },
  { id: 'range', label: 'ไซด์เวย์' },
];

const TREND_WHY = {
  up: 'ยอดและก้นล่าสุดยกขึ้นทั้งคู่ (HH + HL)',
  down: 'ยอดและก้นล่าสุดต่ำลงทั้งคู่ (LH + LL)',
  range: 'ยอดและก้นไม่ได้ไปทางเดียวกัน ราคาแกว่งในกรอบ',
};

function trendQuestion(id: string, caseId: string, step: number, answer: keyof typeof TREND_WHY): QuizQuestion {
  const study = caseById(caseId);
  const { view, revealTo, show } = study.steps[step];
  return {
    id,
    category: 'trend',
    prompt: 'กราฟนี้อยู่ในทิศไหน?',
    spec: study.spec,
    annotations: study.annotations.filter((a) => show.includes(a.id)),
    view,
    askAt: revealTo,
    shownAtAsk: [],
    shownAtReveal: show,
    revealTo,
    choices: TREND_CHOICES,
    answer,
    explanation: TREND_WHY[answer],
    lessonHref: '/learn/structure',
  };
}

// ---------------------------------------------------------------- BOS / CHoCH / sweep

const STRUCTURE_CHOICES = [
  { id: 'bos', label: 'BOS: ปิดเบรกตามเทรนด์' },
  { id: 'choch', label: 'CHoCH: ปิดเบรกสวนเทรนด์ครั้งแรก' },
  { id: 'sweep', label: 'Sweep: ไส้ทะลุแล้วปิดกลับ' },
];

const STRUCTURE_WHY = {
  bos: 'แท่งปิดเลยระดับ และทิศของการเบรกตรงกับเทรนด์ก่อนหน้า',
  choch: 'แท่งปิดเลยระดับ แต่สวนกับเทรนด์ก่อนหน้าเป็นครั้งแรก',
  sweep: 'ไส้ทะลุระดับออกไป แต่แท่งเดียวกันปิดกลับเข้ามา จึงยังไม่ใช่การเบรก',
};

function structureQuestion(id: string, caseId: string, annotationId: 'bos' | 'choch' | 'sweep'): QuizQuestion {
  const study = caseById(caseId);
  const event = study.annotations.find((a) => a.id === annotationId) as BreakAnnotation | SweepAnnotation;
  const base = generate(study.spec);
  const askAt = knownAt({ base, baseTF: study.spec.baseTF }, event);
  return {
    id,
    category: 'structure',
    prompt: 'แท่งในกรอบส้ม ทำอะไรกับเส้นระดับ?',
    spec: study.spec,
    annotations: [{ ...event, id: 'event' }],
    view: event.tf,
    askAt,
    shownAtAsk: [],
    shownAtReveal: ['event'],
    revealTo: askAt,
    choices: STRUCTURE_CHOICES,
    answer: annotationId,
    explanation: STRUCTURE_WHY[annotationId],
    lessonHref: '/learn/smc',
    mark: { level: { bar: event.fromBar, price: event.level }, spotlight: [event.atBar] },
    window: 60,
  };
}

// ---------------------------------------------------------------- เลือกโซนที่ตีถูก

interface Box {
  top: number;
  bottom: number;
}

/** ข้อเลือกกล่อง: กล่องที่ถูกคือ annotation ของเคส อีกสองกล่องคือวิธีตีที่ผิดบ่อย */
function boxQuestion(args: {
  id: string;
  caseId: string;
  annotationId: string;
  prompt: string;
  wrong: [Box, Box];
  /** ตำแหน่งของคำตอบที่ถูก (0 = A) */
  at: number;
  explanation: string;
  lessonHref: string;
  /** บริบทที่โชว์ตั้งแต่ถาม */
  context?: string[];
}): QuizQuestion {
  const study = caseById(args.caseId);
  const answer = study.annotations.find((a) => a.id === args.annotationId) as ZoneAnnotation;
  const step = study.steps[1];
  const boxes: (Box | null)[] = [...args.wrong];
  boxes.splice(args.at, 0, null);
  const letters = ['a', 'b', 'c'];
  const candidates = boxes.map((box, i): ZoneAnnotation => ({ ...answer, id: letters[i], caption: letters[i].toUpperCase(), touches: undefined, ...(box ?? {}) }));
  const context = study.annotations.filter((a) => args.context?.includes(a.id));
  return {
    id: args.id,
    category: 'zones',
    prompt: args.prompt,
    spec: study.spec,
    annotations: [...candidates, { ...answer, id: 'answer' }, ...context],
    view: answer.tf,
    askAt: step.revealTo,
    shownAtAsk: context.map((a) => a.id),
    shownAtReveal: ['answer'],
    revealTo: step.revealTo,
    choices: letters.map((l) => ({ id: l, label: `กล่อง ${l.toUpperCase()}`, annotationId: l })),
    answer: letters[args.at],
    explanation: args.explanation,
    lessonHref: args.lessonHref,
    preview: true,
    window: 40,
    caseId: args.caseId,
  };
}

/** แท่งของเคสบน TF ของ annotation */
function viewOf(caseId: string, annotationId: string) {
  const study = caseById(caseId);
  const zone = study.annotations.find((a) => a.id === annotationId) as ZoneAnnotation;
  const factor = factorBetween(study.spec.baseTF, zone.tf);
  const view = aggregate(generate(study.spec), factor);
  return { zone, view, index: (bar: number) => toView(bar, factor) };
}

const box = (a: number, b: number): Box => ({ top: round2(Math.max(a, b)), bottom: round2(Math.min(a, b)) });

function srBoxQuestion(id: string, caseId: string, annotationId: string, at: number): QuizQuestion {
  const { zone } = viewOf(caseId, annotationId);
  const support = zone.role === 'support';
  const height = zone.top - zone.bottom;
  const away = (n: number) => (support ? n : -n);
  const shifted = (distance: number): Box => ({ top: round2(zone.top + away(distance)), bottom: round2(zone.bottom + away(distance)) });
  const word = support ? 'แนวรับ' : 'แนวต้าน';
  return boxQuestion({
    id,
    caseId,
    annotationId,
    at,
    prompt: `กล่องไหนคือ${word}ที่ตีถูกต้อง? (กดดูทีละกล่อง)`,
    wrong: [shifted(Math.max(9, height * 2.5)), shifted(Math.max(18, height * 5))],
    explanation: `กล่องที่ถูกครอบจุดกลับตัวอย่างน้อย 2 ครั้ง กล่องอื่นเป็นแค่ที่ที่ราคาวิ่งผ่าน`,
    lessonHref: '/learn/support-resistance',
  });
}

function demandBoxQuestion(id: string, caseId: string, at: number): QuizQuestion {
  const { zone, view, index } = viewOf(caseId, 'zone');
  const demand = zone.role === 'demand';
  const out = view[index(zone.legOutEnd!)];
  const [first, last] = zone.baseRange!.map(index);
  const wholeLeg = demand ? box(zone.bottom, out.h) : box(zone.top, out.l);
  // ผิดที่พบบ่อย: ตีเฉพาะปลายไส้ใต้เนื้อ ไม่ถึงขอบใกล้
  const baseCandles = view.slice(first, last + 1);
  const wickOnly = demand
    ? box(zone.bottom, Math.min(...baseCandles.map((c) => Math.min(c.o, c.c))) - 3)
    : box(zone.top, Math.max(...baseCandles.map((c) => Math.max(c.o, c.c))) + 3);
  const name = demand ? 'Demand' : 'Supply';
  return boxQuestion({
    id,
    caseId,
    annotationId: 'zone',
    at,
    prompt: `กล่องไหนคือ ${name} zone ที่ตีถูกต้อง?`,
    wrong: [wholeLeg, wickOnly],
    explanation: `${name} วัดจากขอบเนื้อของ base (ขอบใกล้) ถึงปลายไส้ (ขอบไกล) ไม่ครอบทั้งขาที่วิ่งออก และไม่ใช่เฉพาะปลายไส้`,
    lessonHref: '/setups/supply-demand',
  });
}

function obBoxQuestion(id: string, caseId: string, at: number): QuizQuestion {
  const { zone, view, index } = viewOf(caseId, 'ob');
  const i = index(zone.from);
  const candle = view[i];
  const impulse = view[i + 1];
  return boxQuestion({
    id,
    caseId,
    annotationId: 'ob',
    at,
    context: ['bos'],
    prompt: 'กล่องไหนคือ Order Block ของ BOS นี้?',
    wrong: [box(candle.o, candle.c), box(impulse.h, impulse.l)],
    explanation: 'OB คือแท่งสีสวนแท่งสุดท้ายก่อนขาแรง และครอบทั้ง high ถึง low ไม่ใช่เฉพาะเนื้อ และไม่ใช่แท่งแรงที่ตามมา',
    lessonHref: '/learn/smc',
  });
}

function fvgBoxQuestion(id: string, caseId: string, at: number): QuizQuestion {
  const { zone, view, index } = viewOf(caseId, 'fvg');
  const middle = view[index(zone.from)];
  return boxQuestion({
    id,
    caseId,
    annotationId: 'fvg',
    at,
    context: ['bos'],
    prompt: 'กล่องไหนคือ FVG ที่ตีถูกต้อง?',
    wrong: [box(middle.h, middle.l), box(middle.o, middle.c)],
    explanation: 'FVG สูงแค่ช่องว่างระหว่างปลายไส้ของแท่งที่ 1 กับแท่งที่ 3 ไม่ใช่ทั้งแท่งกลาง และไม่ใช่เนื้อแท่งกลาง',
    lessonHref: '/learn/smc',
  });
}

// ---------------------------------------------------------------- แท่งเทียน

const CANDLE_CHOICES = [
  { id: 'pin', label: 'Pin bar' },
  { id: 'engulfing', label: 'Engulfing' },
  { id: 'inside', label: 'Inside bar' },
];

const CANDLE_WHY: Record<CandlePattern, string> = {
  pin: 'ไส้ด้านปฏิเสธยาวกว่าเนื้อ 2 เท่าขึ้นไป และยาวเกิน 60% ของทั้งแท่ง',
  engulfing: 'เนื้อแท่งใหม่สีตรงข้าม กลืนเนื้อแท่งก่อนหน้าทั้งหมด',
  inside: 'high และ low ของแท่งนี้อยู่ในกรอบของแท่งก่อนทั้งคู่',
};

/** ขาเข้า 41 แท่ง แล้วกำหนดสองแท่งสุดท้ายเป็นระยะจากราคาปิดก่อนหน้า (ขึ้นเป็นบวก) */
function candleSpec(id: string, seed: number, toward: 'down' | 'up', pair: [[number, number, number], [number, number, number]]): ScenarioSpec {
  const start = toward === 'down' ? 4100 : 4000;
  const end = toward === 'down' ? 4040 : 4060;
  const spec: ScenarioSpec = { id, seed, baseTF: 'H1', bars: 44, noise: 1.2, anchors: [{ at: 0, price: start }, { at: 40, price: end }, { at: 43, price: end }] };
  const fixed = round2(end);
  const [first, second] = pair;
  // [ปิด, สูง, ต่ำ] เทียบกับราคาปิดของแท่งก่อนหน้า
  const c1 = round2(fixed + first[0]);
  spec.overrides = {
    41: { c: fixed },
    42: { c: c1, h: round2(fixed + first[1]), l: round2(fixed + first[2]) },
    43: { c: round2(c1 + second[0]), h: round2(c1 + second[1]), l: round2(c1 + second[2]) },
  };
  return spec;
}

function candleQuestion(id: string, spec: ScenarioSpec, answer: CandlePattern, side: Side): QuizQuestion {
  const bar = spec.bars - 1;
  return {
    id,
    category: 'candles',
    prompt: 'แท่งในกรอบส้มที่เพิ่งปิด คือรูปแบบไหน?',
    spec,
    annotations: [{ id: 'pattern', tf: 'H1', kind: 'candle', pattern: answer, side, bar }],
    view: 'H1',
    askAt: bar,
    shownAtAsk: [],
    shownAtReveal: ['pattern'],
    revealTo: bar,
    choices: CANDLE_CHOICES,
    answer,
    explanation: CANDLE_WHY[answer],
    lessonHref: '/learn/candles',
    mark: { spotlight: [bar] },
    window: 24,
    side,
  };
}

// ---------------------------------------------------------------- เข้า / รอ / ไม่เข้า

const DECISION_CHOICES = [
  { id: 'enter', label: 'เข้าตอนนี้' },
  { id: 'wait', label: 'รอแท่งยืนยันก่อน' },
  { id: 'skip', label: 'ไม่เข้า เงื่อนไขของท่าไม่ครบ' },
];

function decisionQuestion(id: string, caseId: string, answer: 'enter' | 'wait' | 'skip', explanation: string, show: string[]): QuizQuestion {
  const study = caseById(caseId);
  const entry = study.spec.baseTF;
  const askAt = answer === 'wait' ? study.steps[2].revealTo : study.decisionBar;
  const reveal = answer === 'enter' ? study.annotations.filter((a: Annotation) => a.kind === 'candle' || a.kind === 'position').map((a) => a.id) : [];
  return {
    id,
    category: 'decision',
    prompt: `ท่า ${findSetup(study.setupId)!.name} ฝั่ง ${study.side === 'long' ? 'buy' : 'sell'}: ณ แท่งล่าสุดนี้ ควรทำอะไร?`,
    spec: study.spec,
    annotations: study.annotations.filter((a) => show.includes(a.id) || reveal.includes(a.id)),
    view: entry,
    askAt,
    shownAtAsk: show,
    shownAtReveal: reveal,
    revealTo: study.spec.bars - 1,
    choices: DECISION_CHOICES,
    answer,
    explanation,
    lessonHref: `/setups/${study.setupId}`,
    window: 50,
    caseId,
  };
}

// ---------------------------------------------------------------- รายการข้อสอบ

const [win, , skip] = SR_BOUNCE_CASES;
const byId = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!;
const winZone = byId(win.annotations, 'zone') as ZoneAnnotation;
const skipZone = byId(skip.annotations, 'zone') as ZoneAnnotation;

const candidate = (id: string, caption: string, bottom: number, top: number): ZoneAnnotation => ({ id, tf: 'H1', kind: 'zone', role: 'support', from: 600, bottom, top, caption });

export const QUIZ: QuizQuestion[] = [
  trendQuestion('trend-1', 'sr-bounce-win', 0, 'up'),
  trendQuestion('trend-2', 'sr-bounce-loss', 0, 'down'),
  trendQuestion('trend-3', 'range-win', 1, 'range'),
  trendQuestion('trend-4', 'break-retest-win', 0, 'up'),
  trendQuestion('trend-5', 'break-retest-loss', 0, 'down'),
  trendQuestion('trend-6', 'range-loss', 1, 'range'),
  trendQuestion('trend-7', 'sr-bounce-skip', 0, 'up'),
  trendQuestion('trend-8', 'fib-golden-zone-skip', 0, 'down'),

  structureQuestion('structure-1', 'smc-bos-continuation-win', 'bos'),
  structureQuestion('structure-2', 'smc-sweep-choch-win', 'sweep'),
  structureQuestion('structure-3', 'smc-sweep-choch-loss', 'choch'),
  structureQuestion('structure-4', 'smc-bos-continuation-loss', 'bos'),
  structureQuestion('structure-5', 'smc-sweep-choch-skip', 'sweep'),
  structureQuestion('structure-6', 'smc-sweep-choch-win', 'choch'),
  structureQuestion('structure-7', 'smc-sweep-choch-loss', 'sweep'),
  structureQuestion('structure-8', 'smc-bos-continuation-skip', 'bos'),

  {
    id: 'zone-pick-1',
    category: 'zones',
    prompt: 'ขาขึ้น ราคากำลังย่อลง โซน A, B, C อันไหนคือแนวรับที่ตีถูกต้อง?',
    spec: WIN_SPEC,
    annotations: [candidate('a', 'A', 4015, 4019), candidate('b', 'B', winZone.bottom, winZone.top), candidate('c', 'C', 4006, 4010), { ...winZone, id: 'answer' }],
    view: 'H1',
    askAt: 760,
    shownAtAsk: ['a', 'b', 'c'],
    shownAtReveal: ['answer'],
    revealTo: 839,
    choices: [
      { id: 'a', label: 'โซน A', annotationId: 'a' },
      { id: 'b', label: 'โซน B', annotationId: 'b' },
      { id: 'c', label: 'โซน C', annotationId: 'c' },
    ],
    answer: 'b',
    explanation: 'โซน B มี swing low 2 จุดกลับตัวขึ้นอยู่ข้างใน ส่วน A อยู่แถวยอดที่ราคาถูกกดลง (ไม่ใช่แนวรับจากการเด้ง) และ C ราคาแค่วิ่งผ่าน',
    lessonHref: '/learn/support-resistance',
  },
  fvgBoxQuestion('zone-fvg-1', 'smc-bos-continuation-win', 1),
  obBoxQuestion('zone-ob-1', 'smc-bos-continuation-win', 0),
  srBoxQuestion('zone-resistance-1', 'sr-bounce-loss', 'zone', 2),
  demandBoxQuestion('zone-demand-1', 'supply-demand-loss', 1),
  fvgBoxQuestion('zone-fvg-2', 'smc-bos-continuation-loss', 2),
  srBoxQuestion('zone-support-2', 'range-loss', 'near', 0),
  obBoxQuestion('zone-ob-2', 'smc-bos-continuation-loss', 1),
  demandBoxQuestion('zone-supply-1', 'supply-demand-win', 0),
  fvgBoxQuestion('zone-fvg-3', 'smc-bos-continuation-skip', 0),
  srBoxQuestion('zone-resistance-2', 'range-win', 'near', 1),
  demandBoxQuestion('zone-demand-2', 'supply-demand-skip', 2),

  {
    id: 'candle-1',
    category: 'candles',
    prompt: 'ราคาย่อมาที่แนวรับ แท่งล่าสุดที่เพิ่งปิดคือรูปแบบไหน?',
    spec: WIN_SPEC,
    annotations: [winZone, byId(win.annotations, 'pin')],
    view: 'M15',
    askAt: 778,
    shownAtAsk: ['zone'],
    shownAtReveal: ['pin'],
    revealTo: 839,
    choices: CANDLE_CHOICES,
    answer: 'pin',
    explanation: CANDLE_WHY.pin,
    lessonHref: '/learn/candles',
    side: 'long',
  },
  candleQuestion('candle-2', candleSpec('quiz-engulf-bull', 61, 'down', [[-5, 0.6, -5.6], [7, 7.6, -0.6]]), 'engulfing', 'long'),
  candleQuestion('candle-3', candleSpec('quiz-inside-down', 62, 'down', [[-9, 0.8, -10], [3, 4.5, -0.4]]), 'inside', 'long'),
  candleQuestion('candle-4', candleSpec('quiz-pin-bear', 63, 'up', [[3, 3.6, -0.5], [-0.8, 8, -1.2]]), 'pin', 'short'),
  candleQuestion('candle-5', candleSpec('quiz-engulf-bear', 64, 'up', [[5, 5.6, -0.6], [-7, 0.6, -7.6]]), 'engulfing', 'short'),
  candleQuestion('candle-6', candleSpec('quiz-inside-up', 65, 'up', [[9, 10, -0.8], [-3, 0.4, -4.5]]), 'inside', 'short'),

  {
    id: 'decision-1',
    category: 'decision',
    prompt: 'ราคาเพิ่งแตะแนวรับ ตอนนี้คุณควรทำอะไร?',
    spec: skip.spec,
    annotations: [skipZone],
    view: 'M5',
    askAt: 497,
    shownAtAsk: ['zone'],
    shownAtReveal: [],
    revealTo: skip.spec.bars - 1,
    choices: DECISION_CHOICES,
    answer: 'wait',
    explanation: 'โซนยังไม่ถูกปิดทะลุ แต่ยังไม่มีแท่งยืนยัน จึงต้องรอ — ในกราฟนี้สุดท้ายโซนพัง ใครรีบซื้อจะโดน SL',
    lessonHref: '/setups/sr-bounce',
    caseId: 'sr-bounce-skip',
  },
  decisionQuestion('decision-2', 'sr-bounce-win', 'enter', 'อยู่ที่โซน ทิศใหญ่ไม่สวน และแท่งยืนยันปิดแล้ว จึงเข้าได้', ['zone']),
  decisionQuestion('decision-3', 'range-skip', 'skip', 'ราคาอยู่กลางกรอบ ท่าเล่นในกรอบเข้าเฉพาะที่ขอบเท่านั้น', ['near', 'far', 'mid']),
  decisionQuestion('decision-4', 'supply-demand-win', 'wait', 'ราคาเพิ่งเข้าโซน ยังไม่มีแท่งยืนยันปิด', ['zone']),
  decisionQuestion('decision-5', 'break-retest-win', 'enter', 'เบรกแล้วย่อกลับมาทดสอบโซนเดิม และมีแท่งยืนยัน', ['zone']),
  decisionQuestion('decision-6', 'fib-golden-zone-skip', 'skip', 'ถึง golden zone แต่ไม่มีแนวอื่นซ้อน Fib เดี่ยว ๆ ยังไม่พอ', ['fib']),
  decisionQuestion('decision-7', 'range-win', 'wait', 'ราคามาถึงขอบกรอบแล้ว แต่ยังไม่มีแท่งปฏิเสธ', ['near', 'far', 'mid']),
  decisionQuestion('decision-8', 'trendline-pullback-loss', 'enter', 'แตะเส้นครั้งที่ 3 และมีแท่งยืนยัน เข้าถูกกฎ (ข้อนี้สุดท้ายแพ้ ท่าที่ดีก็แพ้ได้)', ['line']),
  decisionQuestion('decision-9', 'smc-bos-continuation-skip', 'skip', 'Order Block อยู่ในครึ่งบน (premium) ฝั่ง buy ต้องรอโซนใน discount', ['ob', 'mid']),
  decisionQuestion('decision-10', 'fib-golden-zone-win', 'enter', 'ย่อเข้า golden zone ที่ซ้อนแนวเดิม และมีแท่งยืนยัน', ['fib', 'zone']),
];

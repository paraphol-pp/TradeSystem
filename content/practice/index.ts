/**
 * ด่านฝึกตี: เฉลยคือ annotation ของเคสที่ผ่านตัวตรวจแล้ว
 * ขั้นเฉลย (guide) คำนวณตำแหน่งจากแท่งเทียน: ดูแท่งไหน วัดจากจุดไหน ลากถึงไหน
 */
import { aggregate, toView } from '@/lib/chart/aggregate';
import { riskReward } from '@/lib/chart/derive';
import { fvgs, isSwingHigh, isSwingLow } from '@/lib/chart/detect';
import { generate } from '@/lib/chart/generate';
import { lastAtr } from '@/lib/chart/indicators';
import { factorBetween } from '@/lib/chart/timeframe';
import type {
  Annotation, BreakAnnotation, CandleAnnotation, FibAnnotation, HLineAnnotation, Point, PositionAnnotation, ScenarioSpec, SweepAnnotation, SwingAnnotation, TF,
  TrendlineAnnotation, ZoneAnnotation,
} from '@/lib/chart/types';
import { knownAt } from '@/lib/chart/validate';
import type { Drill, DrillTool, GuideStep, TechniqueId } from '@/lib/content-types';
import { caseById } from '../figures';
import { price, srZone } from '../helpers';
import { findTechnique } from '../techniques';

/** ฉาก = ข้อมูลที่เห็นได้ ณ แท่ง askAt บน TF ที่ดู */
function scene(spec: ScenarioSpec, tf: TF, askAt: number) {
  const base = generate(spec);
  const factor = factorBetween(spec.baseTF, tf);
  const view = aggregate(base.slice(0, askAt + 1), factor);
  const index = (bar: number) => toView(bar, factor);
  return { spec, base, factor, view, index, barOf: (i: number) => i * factor, at: (bar: number) => view[index(bar)] };
}
type Scene = ReturnType<typeof scene>;

function fromCase(caseId: string, tf: TF, askAt: number) {
  const study = caseById(caseId);
  const pick = <T extends Annotation>(id: string): T => {
    const found = study.annotations.find((a) => a.id === id);
    if (!found) throw new Error(`${caseId} has no annotation ${id}`);
    return found as T;
  };
  return { ...scene(study.spec, tf, askAt), study, pick };
}

/** TF และจุดที่เห็นข้อมูลของขั้นหนึ่งในเคส */
const stepOf = (caseId: string, step: number) => caseById(caseId).steps[step];

function drill(args: {
  id: string;
  technique: TechniqueId;
  tool: DrillTool;
  task: string;
  s: Scene;
  view: TF;
  askAt: number;
  annotations: Annotation[];
  given?: string[];
  answerId?: string;
  others?: string[];
  guide: GuideStep[];
}): Drill {
  const { s, given = [], answerId = 'answer', ...rest } = args;
  return { ...rest, window: zoomFor(s, args), spec: s.spec, given, answerId, hint: findTechnique(args.technique)!.measure };
}

/** ซูมเข้าเท่าที่ยังเห็นทุกจุดที่ต้องดู แท่งจะได้กว้างพอให้แตะบนมือถือ */
function zoomFor(s: Scene, args: { annotations: Annotation[]; answerId?: string; guide: GuideStep[] }): number {
  const answer = args.annotations.find((a) => a.id === (args.answerId ?? 'answer'));
  const bars = args.guide.flatMap((g) => [...(g.marks ?? []).map((m) => m.bar), ...(g.spotlight ?? []), ...(g.ruler ? [g.ruler.from.bar] : [])]);
  if (answer?.kind === 'zone') bars.push(answer.from, ...(answer.touches ?? []));
  const oldest = Math.min(...bars.map(s.index), s.view.length - 1);
  return Math.max(32, s.view.length - oldest + 8);
}

// ---------------------------------------------------------------- จุดกลับตัว

function swingDrill(id: string, caseId: string, annotationId: string): Drill {
  const annotation = caseById(caseId).annotations.find((a) => a.id === annotationId) as SwingAnnotation;
  const study = caseById(caseId);
  const base = generate(study.spec);
  const askAt = knownAt({ base, baseTF: study.spec.baseTF }, annotation);
  const s = fromCase(caseId, annotation.tf, askAt);
  const high = annotation.label === 'HH' || annotation.label === 'LH';
  const i = s.index(annotation.bar);
  const isPivot = high ? isSwingHigh : isSwingLow;
  let previous = i - 1;
  while (previous >= 0 && !isPivot(s.view, previous)) previous--;
  const edge = (k: number) => ({ bar: s.barOf(k), price: high ? s.view[k].h : s.view[k].l });
  const word = high ? 'ยอด' : 'ก้น';
  return drill({
    id,
    technique: 'swing',
    tool: 'swing',
    task: `แตะ${word}ล่าสุดที่ยืนยันแล้ว แล้วเลือกว่าเป็นอะไร`,
    s,
    view: annotation.tf,
    askAt,
    annotations: [{ ...annotation, id: 'answer' }],
    guide: [
      { text: `หา${word}ล่าสุด: แท่งในกรอบส้ม`, show: [], spotlight: [s.barOf(i)] },
      { text: `ตรวจว่าเป็นจุดกลับตัวจริง: ไส้ต้อง${high ? 'สูง' : 'ต่ำ'}กว่า 2 แท่งซ้ายและ 2 แท่งขวา`, show: [], spotlight: [-2, -1, 0, 1, 2].map((d) => s.barOf(i + d)) },
      { text: `เทียบกับ${word}ก่อนหน้า (จุดที่ 1) ${price(edge(previous).price)} กับ${word}ล่าสุด (จุดที่ 2) ${price(edge(i).price)}`, show: [], marks: [edge(previous), edge(i)] },
      { text: `${edge(i).price > edge(previous).price ? 'สูงกว่า' : 'ต่ำกว่า'}จุดเดิม จึงเป็น ${annotation.label}`, show: ['answer'], marks: [edge(previous), edge(i)] },
    ],
  });
}

// ---------------------------------------------------------------- แนวรับ / แนวต้าน

function srDrill(id: string, s: Scene, zone: ZoneAnnotation, view: TF, askAt: number): Drill {
  const support = zone.role === 'support';
  const answer: ZoneAnnotation = { ...zone, id: 'answer', caption: '' };
  const dots: ZoneAnnotation = { ...answer, id: 'dots', dotsOnly: true };
  const touches = zone.touches!;
  const body = (bar: number) => (support ? Math.min(s.at(bar).o, s.at(bar).c) : Math.max(s.at(bar).o, s.at(bar).c));
  const wick = (bar: number) => (support ? s.at(bar).l : s.at(bar).h);
  const far = (value: (bar: number) => number) => touches.reduce((best, bar) => ((support ? value(bar) < value(best) : value(bar) > value(best)) ? bar : best));
  const wickBar = far(wick);
  const bodyBar = far(body);
  const marks: Point[] = [{ bar: wickBar, price: wick(wickBar) }, { bar: bodyBar, price: body(bodyBar) }];
  const word = support ? 'แนวรับ' : 'แนวต้าน';
  return drill({
    id,
    technique: support ? 'support' : 'resistance',
    tool: 'zone',
    task: `ลากโซน${word}ที่ใกล้ราคาที่สุด${support ? 'ใต้' : 'เหนือ'}ราคาตอนนี้ (ลากจากขอบหนึ่งไปอีกขอบ)`,
    s,
    view,
    askAt,
    annotations: [dots, answer],
    guide: [
      { text: `หาจุดที่ราคา${support ? 'ลงมาแล้วเด้งขึ้น' : 'ขึ้นไปแล้วถูกกดลง'}ที่ระดับใกล้กันอย่างน้อย 2 ครั้ง (จุดกลม)`, show: ['dots'] },
      { text: `จุดที่ 1 = ปลายไส้${support ? 'ต่ำ' : 'สูง'}สุดของแท่งที่แตะ ${price(marks[0].price)} คือขอบ${support ? 'ล่าง' : 'บน'}`, show: ['dots'], marks: marks.slice(0, 1) },
      { text: `จุดที่ 2 = ขอบเนื้อ${support ? 'ต่ำ' : 'สูง'}สุดของแท่งที่แตะ ${price(marks[1].price)} คือขอบ${support ? 'บน' : 'ล่าง'}`, show: ['dots'], marks },
      { text: `ตีกล่องระหว่างสองระดับ เริ่มที่จุดแตะแรก แล้วลากไปทางขวาเรื่อย ๆ`, show: ['answer'], marks },
      { text: `ใช้ต่อจนกว่าแท่ง ${view} จะปิด${support ? 'ใต้' : 'เหนือ'}โซน`, show: ['answer'] },
    ],
  });
}

function srFromCase(id: string, caseId: string, annotationId: string, step = 1): Drill {
  const at = stepOf(caseId, step);
  const s = fromCase(caseId, at.view, at.revealTo);
  return srDrill(id, s, s.pick<ZoneAnnotation>(annotationId), at.view, at.revealTo);
}

// ---------------------------------------------------------------- Demand / Supply

function demandSupplyDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 1);
  const s = fromCase(caseId, at.view, at.revealTo);
  const zone = s.pick<ZoneAnnotation>('zone');
  const demand = zone.role === 'demand';
  const [first, last] = zone.baseRange!.map(s.index);
  const base = Array.from({ length: last - first + 1 }, (_, k) => first + k);
  const search = (from: number, to: number, value: (i: number) => number, target: number) => {
    for (let i = from; i <= to; i++) if (Math.abs(value(i) - target) < 0.011) return i;
    throw new Error(`${id}: edge ${target} not found`);
  };
  const proximal = demand ? zone.top : zone.bottom;
  const distal = demand ? zone.bottom : zone.top;
  const proximalAt = search(first, last, (i) => (demand ? Math.max(s.view[i].o, s.view[i].c) : Math.min(s.view[i].o, s.view[i].c)), proximal);
  const distalAt = search(s.index(zone.legIn!), s.index(zone.legOutEnd!), (i) => (demand ? s.view[i].l : s.view[i].h), distal);
  const out = s.index(zone.legOutEnd!);
  let tip = last + 1;
  for (let i = last + 1; i <= out; i++) if (demand ? s.view[i].h > s.view[tip].h : s.view[i].l < s.view[tip].l) tip = i;
  const marks: Point[] = [{ bar: s.barOf(proximalAt), price: proximal }, { bar: s.barOf(distalAt), price: distal }];
  const name = demand ? 'Demand' : 'Supply';
  return drill({
    id,
    technique: demand ? 'demand' : 'supply',
    tool: 'zone',
    task: `ลากโซน ${name} จาก base ก่อนขา${demand ? 'ขึ้น' : 'ลง'}แรงล่าสุด`,
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [{ ...zone, id: 'answer', caption: '' }],
    guide: [
      { text: 'หา base: แท่งเล็ก ๆ (ในกรอบส้ม) ก่อนราคาวิ่งออกแรง', show: [], spotlight: base.map(s.barOf) },
      {
        text: `ขาออกต้องยาวอย่างน้อย 2×ATR (ATR ตอนนั้นราว ${price(lastAtr(s.view.slice(0, last + 1)))})`,
        show: [],
        spotlight: base.map(s.barOf),
        ruler: { from: { bar: s.barOf(last), price: demand ? s.view[last].h : s.view[last].l }, to: { bar: s.barOf(tip), price: demand ? s.view[tip].h : s.view[tip].l } },
      },
      { text: `จุดที่ 1 = ขอบเนื้อ${demand ? 'บน' : 'ล่าง'}สุดของ base ${price(proximal)} คือขอบที่ราคาจะมาถึงก่อน`, show: [], marks: marks.slice(0, 1) },
      { text: `จุดที่ 2 = ปลายไส้${demand ? 'ต่ำ' : 'สูง'}สุด ${price(distal)} คือขอบไกล (ถ้าเลยขอบนี้ = โซนพัง)`, show: [], marks },
      { text: 'ตีกล่องแล้วลากไปทางขวา โซนยัง "สด" จนกว่าราคาจะกลับมาครั้งแรก', show: ['answer'], marks },
    ],
  });
}

// ---------------------------------------------------------------- BOS / CHoCH / sweep

function breakDrill(id: string, caseId: string, type: 'BOS' | 'CHoCH'): Drill {
  const at = stepOf(caseId, type === 'BOS' ? 1 : 3);
  const tf = caseById(caseId).annotations.find((a) => a.id === (type === 'BOS' ? 'bos' : 'choch'))!.tf;
  const s = fromCase(caseId, tf, at.revealTo);
  const event = s.pick<BreakAnnotation>(type === 'BOS' ? 'bos' : 'choch');
  const up = event.dir === 'up';
  const level: Point = { bar: event.fromBar, price: event.level };
  const close: Point = { bar: event.atBar, price: s.at(event.atBar).c };
  return drill({
    id,
    technique: type === 'BOS' ? 'bos' : 'choch',
    tool: 'break',
    task: `หา ${type} ล่าสุด: แตะ ① ปลายไส้ของจุดที่ถูกเบรก แล้ว ② แท่งแรกที่ปิดเลยระดับนั้น`,
    s,
    view: tf,
    askAt: at.revealTo,
    annotations: [{ ...event, id: 'answer' }],
    guide: [
      {
        text: type === 'BOS' ? `ดูทิศก่อน: เทรนด์${up ? 'ขึ้น' : 'ลง'} จึงสนใจการเบรก${up ? 'ยอด' : 'ก้น'}` : `ก่อนหน้านี้เป็นขา${up ? 'ลง' : 'ขึ้น'} จึงเฝ้าดู${up ? 'ยอด' : 'ก้น'}ล่าสุดของขานั้น`,
        show: [],
        spotlight: [event.fromBar],
      },
      { text: `จุดที่ 1 = ปลายไส้ของ${up ? 'ยอด' : 'ก้น'}นั้น ${price(level.price)} คือระดับ`, show: [], marks: [level] },
      { text: `จุดที่ 2 = แท่งแรกที่ราคา "ปิด" ${up ? 'เหนือ' : 'ใต้'}ระดับ (ปิดที่ ${price(close.price)}) ไส้ทะลุเฉย ๆ ไม่นับ`, show: [], marks: [level, close], spotlight: [event.atBar] },
      { text: type === 'BOS' ? 'เบรกตามเทรนด์ = BOS เทรนด์ไปต่อ' : 'เบรกสวนเทรนด์ครั้งแรก = CHoCH อาจกลับตัว (ยังต้องรอย่อและแท่งยืนยัน)', show: ['answer'] },
    ],
  });
}

function sweepDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 2);
  const s = fromCase(caseId, at.view, at.revealTo);
  const event = s.pick<SweepAnnotation>('sweep');
  const pool = s.pick<HLineAnnotation>('liq');
  const below = event.dir === 'down';
  const candle = s.at(event.atBar);
  const level: Point = { bar: event.fromBar, price: event.level };
  const tip: Point = { bar: event.atBar, price: below ? candle.l : candle.h };
  const close: Point = { bar: event.atBar, price: candle.c };
  return drill({
    id,
    technique: 'sweep',
    tool: 'break',
    task: 'หา sweep ล่าสุด: แตะ ① ปลายไส้ของระดับที่ถูกกวาด แล้ว ② แท่งที่กวาด',
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [{ ...event, id: 'answer' }, pool],
    guide: [
      { text: `หาที่ที่ stop กองอยู่: ${below ? 'ใต้ก้น' : 'เหนือยอด'}เดิม`, show: [], spotlight: [event.fromBar] },
      { text: `จุดที่ 1 = ปลายไส้ ${price(level.price)} ลากเส้นไปทางขวา`, show: ['liq'], marks: [level] },
      { text: `จุดที่ 2 = ไส้แทง${below ? 'ลงใต้' : 'ขึ้นเหนือ'}เส้น (${price(tip.price)})`, show: ['liq'], marks: [level, tip], spotlight: [event.atBar] },
      { text: `แต่แท่งเดียวกันปิดกลับเข้ามา (${price(close.price)}) นี่คือ sweep`, show: ['liq', 'answer'], spotlight: [event.atBar] },
      { text: 'sweep ยังไม่ใช่สัญญาณเข้า ต้องรอ CHoCH บน TF เข้าก่อน', show: ['liq', 'answer'] },
    ],
  });
}

// ---------------------------------------------------------------- Order Block / FVG

function obDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 1);
  const s = fromCase(caseId, at.view, at.revealTo);
  const block = s.pick<ZoneAnnotation>('ob');
  const bos = s.pick<BreakAnnotation>('bos');
  const up = block.dir === 'up';
  const top: Point = { bar: block.from, price: block.top };
  const bottom: Point = { bar: block.from, price: block.bottom };
  return drill({
    id,
    technique: 'ob',
    tool: 'zone',
    task: `BOS ถูกมาร์กไว้แล้ว ลากกล่อง Order Block ของขา${up ? 'ขึ้น' : 'ลง'}นี้ (เริ่มลากจากแท่ง OB)`,
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [bos, { ...block, id: 'answer', caption: 'OB' }, s.pick<ZoneAnnotation>('fvg')],
    given: ['bos'],
    guide: [
      { text: 'เริ่มจาก BOS: แท่งที่ปิดเลยโครงสร้าง', show: ['bos'], spotlight: [bos.atBar] },
      { text: `ย้อนกลับไปหาแท่งสี${up ? 'แดง' : 'เขียว'}แท่งสุดท้าย ก่อนขาแรงจะเริ่ม`, show: ['bos'], spotlight: [block.from] },
      { text: `จุดที่ 1 = high ${price(top.price)} และจุดที่ 2 = low ${price(bottom.price)} ของแท่งนั้น (รวมไส้)`, show: ['bos'], marks: [top, bottom], spotlight: [block.from] },
      { text: 'ตีกล่องจากแท่ง OB ลากไปทางขวาจนราคากลับมาถึง', show: ['bos', 'answer'] },
      { text: 'เช็กว่าขาแรงทิ้ง FVG ไว้ (กล่องฟ้า) ถ้าไม่มี ไม่นับเป็น OB', show: ['bos', 'answer', 'fvg'] },
      { text: `เลิกใช้เมื่อแท่งปิด${up ? 'ใต้' : 'เหนือ'}กล่อง`, show: ['answer'] },
    ],
  });
}

function fvgDrill(id: string, caseId: string): Drill {
  const study = caseById(caseId);
  const sweepCase = study.setupId === 'smc-sweep-choch';
  const at = stepOf(caseId, sweepCase ? 3 : 1);
  const tf = study.annotations.find((a) => a.id === 'fvg')!.tf;
  const s = fromCase(caseId, tf, at.revealTo);
  const gap = s.pick<ZoneAnnotation>('fvg');
  const up = gap.dir === 'up';
  const mid = s.index(gap.from);

  // ช่องว่างอื่นในขาเดียวกันที่ยังไม่ถูกเติมเต็มและไม่เล็กจนเป็นเศษ
  const [legStart, legEnd] = sweepCase
    ? [s.index(s.pick<SweepAnnotation>('sweep').atBar), s.index(s.pick<BreakAnnotation>('choch').atBar) + 2]
    : [s.index(s.pick<ZoneAnnotation>('ob').from), s.index(s.pick<HLineAnnotation>('mid').range![1])];
  const minimum = 0.25 * lastAtr(s.view);
  const others = fvgs(s.view)
    .filter((g) => g.dir === gap.dir && g.mid > legStart && g.mid <= legEnd && g.mid !== mid && g.top - g.bottom >= minimum)
    .filter((g) => s.view.slice(g.mid + 2).every((c) => (g.dir === 'up' ? c.l > g.bottom : c.h < g.top)))
    .map((g, n): ZoneAnnotation => ({ id: `other-${n + 1}`, tf, kind: 'zone', role: 'fvg', from: s.barOf(g.mid), dir: g.dir, top: g.top, bottom: g.bottom, caption: 'FVG อื่น' }));

  const first: Point = { bar: s.barOf(mid - 1), price: up ? s.view[mid - 1].h : s.view[mid - 1].l };
  const third: Point = { bar: s.barOf(mid + 1), price: up ? s.view[mid + 1].l : s.view[mid + 1].h };
  const trio = [mid - 1, mid, mid + 1].map(s.barOf);
  const otherIds = others.map((o) => o.id);
  return drill({
    id,
    technique: 'fvg',
    tool: 'zone',
    task: sweepCase ? 'ลาก FVG ที่ขาแรงซึ่งทำ CHoCH ทิ้งไว้ (เริ่มลากจากแท่งกลาง)' : 'ลาก FVG ที่ต้นขาซึ่งทำ BOS (เริ่มลากจากแท่งกลาง)',
    s,
    view: tf,
    askAt: at.revealTo,
    annotations: [{ ...gap, id: 'answer', caption: 'FVG' }, ...others],
    others: otherIds,
    guide: [
      { text: 'หาแท่งแรงที่ต้นขา (แท่งกลาง) แล้วดูแท่งก่อนหน้าและแท่งถัดไป รวม 3 แท่ง', show: [], spotlight: trio },
      { text: `จุดที่ 1 = ${up ? 'ปลายไส้บน (high)' : 'ปลายไส้ล่าง (low)'} ของแท่งที่ 1 (${price(first.price)})`, show: [], marks: [first], spotlight: trio },
      { text: `จุดที่ 2 = ${up ? 'ปลายไส้ล่าง (low)' : 'ปลายไส้บน (high)'} ของแท่งที่ 3 (${price(third.price)})`, show: [], marks: [first, third], spotlight: trio },
      { text: `ช่องระหว่างสองจุดคือ FVG สูงแค่ ${price(gap.top - gap.bottom)} ไม่ใช่ทั้งแท่งกลาง`, show: ['answer'], marks: [first, third] },
      { text: 'ลากกล่องจากแท่งกลางไปทางขวา จนราคากลับมาเติม เติมเต็มแล้วลบ', show: ['answer'] },
      others.length
        ? { text: `ขานี้ยังมีช่องว่างอีก ${others.length} ช่อง ไม่ต้องใช้ทุกอัน เริ่มดูจากอันที่ต้นขาก่อน`, show: ['answer', ...otherIds] }
        : { text: 'ขานี้มีช่องที่ยังเปิดอยู่ช่องเดียว', show: ['answer'] },
    ],
  });
}

// ---------------------------------------------------------------- เทรนด์ไลน์ / Fib / 50% / neckline / แผน

function trendlineDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 1);
  const s = fromCase(caseId, at.view, at.revealTo);
  const original = s.pick<TrendlineAnnotation>('line');
  const line: TrendlineAnnotation = { ...original, id: 'answer', touches: original.touches?.filter((t) => t <= at.revealTo) };
  const up = line.side === 'low';
  const word = up ? 'ก้น' : 'ยอด';
  return drill({
    id,
    technique: 'trendline',
    tool: 'trendline',
    task: `ลากเทรนด์ไลน์จาก${word}สองจุดล่าสุดที่ยืนยันแล้ว: แตะจุดที่ 1 แล้วจุดที่ 2`,
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [line],
    guide: [
      { text: `เทรนด์${up ? 'ขึ้น' : 'ลง'}: หา${word}ที่${up ? 'ยกขึ้น' : 'ต่ำลง'}สองจุด`, show: [], spotlight: [line.a.bar, line.b.bar] },
      { text: `จุดที่ 1 = ปลายไส้ของ${word}แรก`, show: [], marks: [line.a] },
      { text: `จุดที่ 2 = ปลายไส้ของ${word}ที่สอง`, show: [], marks: [line.a, line.b] },
      { text: 'ลากผ่านสองจุดแล้วยืดไปทางขวา', show: ['answer'], marks: [line.a, line.b] },
      { text: 'รอราคากลับมาแตะครั้งที่ 3 และมีแท่งยืนยัน จึงใช้เป็นเหตุผลเข้า', show: ['answer'] },
    ],
  });
}

function fibDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 1);
  const s = fromCase(caseId, at.view, at.revealTo);
  const fib: FibAnnotation = { ...s.pick<FibAnnotation>('fib'), id: 'answer' };
  const up = fib.end.price > fib.start.price;
  return drill({
    id,
    technique: 'fib',
    tool: 'fib',
    task: 'ลาก Fib ของขาใหญ่ล่าสุด: แตะต้นขา แล้วแตะปลายขา',
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [fib],
    guide: [
      { text: `หาขาล่าสุดที่ใหญ่และชัด (ขา${up ? 'ขึ้น' : 'ลง'})`, show: [], spotlight: [fib.start.bar, fib.end.bar] },
      { text: `จุดที่ 1 = ต้นขา: ปลายไส้ของ${up ? 'ก้น' : 'ยอด'} ${price(fib.start.price)}`, show: [], marks: [fib.start] },
      { text: `จุดที่ 2 = ปลายขา: ปลายไส้ของ${up ? 'ยอด' : 'ก้น'} ${price(fib.end.price)}`, show: [], marks: [fib.start, fib.end] },
      { text: '0% อยู่ที่ปลายขา 100% อยู่ที่ต้นขา เฝ้าดูแถว 50–61.8%', show: ['answer'] },
    ],
  });
}

function premiumDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 1);
  const s = fromCase(caseId, at.view, at.revealTo);
  const mid = s.pick<HLineAnnotation>('mid');
  const [a, b] = mid.range!;
  const up = s.at(a).l < s.at(b).l;
  const start: Point = { bar: a, price: up ? s.at(a).l : s.at(a).h };
  const end: Point = { bar: b, price: up ? s.at(b).h : s.at(b).l };
  return drill({
    id,
    technique: 'premium',
    tool: 'ends',
    task: 'หาเส้น 50% ของขาที่ทำ BOS: แตะปลายทั้งสองของขา',
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [{ ...mid, id: 'answer' }],
    guide: [
      { text: 'ใช้ขาล่าสุดที่ทำ BOS', show: [], spotlight: [a, b] },
      { text: `จุดที่ 1 = ต้นขา ${price(start.price)}`, show: [], marks: [start] },
      { text: `จุดที่ 2 = ปลายขา ${price(end.price)}`, show: [], marks: [start, end], ruler: { from: start, to: end } },
      { text: `ครึ่งทางคือ ${price(mid.price)} ครึ่งบน = premium (หา sell) ครึ่งล่าง = discount (หา buy)`, show: ['answer'], marks: [start, end] },
    ],
  });
}

function necklineDrill(id: string, caseId: string): Drill {
  const at = stepOf(caseId, 1);
  const s = fromCase(caseId, at.view, at.revealTo);
  const neck = s.pick<HLineAnnotation>('neck');
  const pivots = s.study.annotations.filter((a): a is Extract<Annotation, { kind: 'pivot' }> => a.kind === 'pivot');
  const mark: Point = { bar: neck.from, price: neck.price };
  return drill({
    id,
    technique: 'neckline',
    tool: 'level',
    task: 'จุดของรูปแบบถูกมาร์กไว้แล้ว แตะระดับ neckline',
    s,
    view: at.view,
    askAt: at.revealTo,
    annotations: [{ ...neck, id: 'answer' }, ...pivots],
    given: pivots.map((p) => p.id),
    guide: [
      { text: 'ดูจุดของรูปแบบที่มาร์กไว้', show: pivots.map((p) => p.id), spotlight: pivots.map((p) => p.bar) },
      { text: `จุดที่ 1 = ปลายไส้ของจุดกลับตัวที่คั่นตรงกลาง ${price(neck.price)}`, show: pivots.map((p) => p.id), marks: [mark] },
      { text: 'ลากเส้นไปทางขวา แล้วรอแท่ง "ปิด" ทะลุ ก่อนจะนับว่ากลับตัว', show: [...pivots.map((p) => p.id), 'answer'] },
    ],
  });
}

function planDrill(id: string, caseId: string, confirmId: string, extra: string[] = []): Drill {
  const study = caseById(caseId);
  const s = fromCase(caseId, study.spec.baseTF, study.decisionBar);
  const position = s.pick<PositionAnnotation>('position');
  const confirm: CandleAnnotation = { ...s.pick<CandleAnnotation>(confirmId), id: 'confirm', caption: '' };
  const context = extra.map((x) => s.pick<ZoneAnnotation>(x));
  const long = position.side === 'long';
  const bar = position.triggerBar;
  const entry: Point = { bar, price: position.entry };
  const stop: Point = { bar, price: position.sl };
  const target: Point = { bar, price: position.tp };
  const shown = ['confirm', ...extra];
  return drill({
    id,
    technique: 'plan',
    tool: 'plan',
    task: `แท่งยืนยันฝั่ง ${long ? 'buy' : 'sell'} เพิ่งปิด (กรอบเส้นประ) แตะตามลำดับ: Entry → SL → TP`,
    s,
    view: study.spec.baseTF,
    askAt: study.decisionBar,
    annotations: [{ ...position, id: 'answer' }, confirm, ...context],
    given: shown,
    guide: [
      { text: `จุดที่ 1 = Entry ที่ราคาปิดของแท่งยืนยัน ${price(entry.price)}`, show: shown, marks: [entry] },
      { text: `จุดที่ 2 = SL ${price(stop.price)} เลยจุดยกเลิก (${price(position.invalidation)}) ไปอีก 0.2×ATR`, show: shown, marks: [entry, stop] },
      { text: `จุดที่ 3 = TP ${price(target.price)} ที่${long ? 'ยอด' : 'ก้น'}ก่อนหน้า`, show: shown, marks: [entry, stop, target] },
      { text: `R:R ได้ 1:${riskReward(position).toFixed(1)} ผ่านเกณฑ์ 1:2 จึงเข้าได้`, show: [...shown, 'answer'] },
    ],
  });
}

// ---------------------------------------------------------------- รายการด่าน

const SUPPORT_SPEC: ScenarioSpec = {
  id: 'drill-support-1',
  seed: 53,
  baseTF: 'M15',
  bars: 400,
  noise: 1.3,
  anchors: [
    { at: 0, price: 4060 },
    { at: 50, price: 4095 },
    { at: 90, price: 4075 },
    { at: 150, price: 4120 },
    { at: 200, price: 4098 },
    { at: 250, price: 4128 },
    { at: 300, price: 4099 },
    { at: 350, price: 4136 },
    { at: 392, price: 4112 },
    { at: 399, price: 4115 },
  ],
  overrides: {
    199: { c: 4101.5 },
    203: { c: 4102 },
    299: { c: 4101.8 },
    303: { c: 4102.5 },
  },
};

function ownSupportDrill(): Drill {
  const s = scene(SUPPORT_SPEC, 'H1', 399);
  const zone = srZone({ id: 'zone', tf: 'H1', base: s.base, baseTF: SUPPORT_SPEC.baseTF, touches: [200, 300], role: 'support' });
  return srDrill('support-1', s, zone, 'H1', 399);
}

export const DRILLS: Drill[] = [
  swingDrill('swing-1', 'sr-bounce-win', 'hl2'),
  swingDrill('swing-2', 'sr-bounce-loss', 'lh2'),
  swingDrill('swing-3', 'break-retest-win', 'h2'),

  ownSupportDrill(),
  srFromCase('support-2', 'sr-bounce-win', 'zone'),
  srFromCase('support-3', 'range-loss', 'near'),

  srFromCase('resistance-1', 'sr-bounce-loss', 'zone'),
  srFromCase('resistance-2', 'range-win', 'near'),
  srFromCase('resistance-3', 'range-skip', 'near'),

  trendlineDrill('trendline-1', 'trendline-pullback-loss'),
  trendlineDrill('trendline-2', 'trendline-pullback-win'),

  fibDrill('fib-1', 'fib-golden-zone-win'),
  fibDrill('fib-2', 'fib-golden-zone-loss'),
  fibDrill('fib-3', 'fib-golden-zone-skip'),

  necklineDrill('neckline-1', 'reversal-patterns-win'),
  necklineDrill('neckline-2', 'reversal-patterns-loss'),
  necklineDrill('neckline-3', 'reversal-patterns-skip'),

  demandSupplyDrill('demand-1', 'supply-demand-loss'),
  demandSupplyDrill('demand-2', 'supply-demand-skip'),
  demandSupplyDrill('supply-1', 'supply-demand-win'),

  breakDrill('bos-1', 'smc-bos-continuation-win', 'BOS'),
  breakDrill('bos-2', 'smc-bos-continuation-loss', 'BOS'),
  breakDrill('bos-3', 'smc-bos-continuation-skip', 'BOS'),

  breakDrill('choch-1', 'smc-sweep-choch-win', 'CHoCH'),
  breakDrill('choch-2', 'smc-sweep-choch-loss', 'CHoCH'),

  sweepDrill('sweep-1', 'smc-sweep-choch-win'),
  sweepDrill('sweep-2', 'smc-sweep-choch-loss'),
  sweepDrill('sweep-3', 'smc-sweep-choch-skip'),

  obDrill('ob-1', 'smc-bos-continuation-win'),
  obDrill('ob-2', 'smc-bos-continuation-loss'),
  obDrill('ob-3', 'smc-bos-continuation-skip'),

  fvgDrill('fvg-1', 'smc-bos-continuation-loss'),
  fvgDrill('fvg-2', 'smc-bos-continuation-skip'),
  fvgDrill('fvg-3', 'smc-sweep-choch-win'),
  fvgDrill('fvg-4', 'smc-sweep-choch-loss'),
  // ตัวสุดท้ายใช้เป็นตัวอย่างในหน้าวิชา: ขานี้มีหลายช่อง จึงเห็นว่าต้องเลือกอันไหน
  fvgDrill('fvg-5', 'smc-bos-continuation-win'),

  premiumDrill('premium-1', 'smc-bos-continuation-win'),
  premiumDrill('premium-2', 'smc-bos-continuation-loss'),
  premiumDrill('premium-3', 'smc-bos-continuation-skip'),

  planDrill('plan-1', 'ema-pullback-win', 'confirm'),
  planDrill('plan-2', 'ema-pullback-loss', 'confirm'),
  planDrill('plan-3', 'sr-bounce-win', 'pin', ['zone']),
];

export const drillsOf = (technique: string) => DRILLS.filter((d) => d.technique === technique);

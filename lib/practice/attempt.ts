/** แปลงสิ่งที่ผู้ฝึกวาด (ตำแหน่งแท่ง base) แล้วตรวจกับเฉลยของด่าน */
import { toView } from '@/lib/chart/aggregate';
import { lastAtr } from '@/lib/chart/indicators';
import { factorBetween } from '@/lib/chart/timeframe';
import type { Annotation, Candle, Point, SwingLabel, ZoneAnnotation } from '@/lib/chart/types';
import type { Drill, DrillTool } from '@/lib/content-types';
import { edgeNotes, scoreBreak, scoreEnds, scoreFib, scoreLevel, scoreLine, scorePlan, scoreSwing, scoreZone, type Score, type Spot, type ZoneShape } from './score';

export interface Attempt {
  /** จุดที่แตะ เรียงตามลำดับ */
  points: Point[];
  zone?: ZoneShape & { from?: number };
  label?: SwingLabel;
}

/** จำนวนจุดที่ต้องแตะของแต่ละเครื่องมือ (zone ใช้การลาก) */
export const POINTS_NEEDED: Record<DrillTool, number> = { zone: 0, swing: 1, trendline: 2, fib: 2, ends: 2, break: 2, level: 1, plan: 3 };

export const isReady = (tool: DrillTool, attempt: Attempt) =>
  tool === 'zone' ? !!attempt.zone : attempt.points.length === POINTS_NEEDED[tool] && (tool !== 'swing' || !!attempt.label);

export const answerOf = (drill: Drill): Annotation => drill.annotations.find((a) => a.id === drill.answerId)!;

/** ปลายสองด้านของขาที่ใช้หาเส้น 50% */
export function rangeEnds(range: [number, number], view: Candle[], factor: number): [Point, Point] {
  const [a, b] = range;
  const [first, second] = range.map((bar) => view[toView(bar, factor)]);
  const up = first.l < second.l;
  return [
    { bar: a, price: up ? first.l : first.h },
    { bar: b, price: up ? second.h : second.l },
  ];
}

function zoneScore(drill: Drill, attempt: Attempt, answer: ZoneAnnotation, atr: number, index: (bar: number) => number): Score {
  const user = attempt.zone!;
  const score = scoreZone(user, answer, atr);

  if (score.grade !== 'pass' && drill.others?.length) {
    const other = drill.annotations.filter((a): a is ZoneAnnotation => drill.others!.includes(a.id) && a.kind === 'zone');
    if (other.some((o) => scoreZone(user, o, atr).grade === 'pass')) {
      return { grade: 'near', messages: ['ตรงนี้เป็นช่องว่างจริง แต่ไม่ใช่อันที่ต้นขา ท่านี้เริ่มดูจากอันที่ต้นขาก่อน'] };
    }
  }
  if (drill.technique !== 'ob' && drill.technique !== 'fvg') return score;

  const up = answer.dir === 'up';
  const [topName, bottomName] =
    drill.technique === 'ob'
      ? ['high ของแท่ง OB', 'low ของแท่ง OB']
      : up
        ? ['low ของแท่งที่ 3', 'high ของแท่งที่ 1']
        : ['low ของแท่งที่ 1', 'high ของแท่งที่ 3'];
  const notes = score.grade === 'fail' ? [] : edgeNotes(user, answer, atr, topName, bottomName);
  if (user.from !== undefined && Math.abs(index(user.from) - index(answer.from)) > 3) {
    notes.push(drill.technique === 'ob' ? 'กล่อง OB เริ่มที่แท่ง OB ลองเริ่มลากจากแท่งนั้น' : 'กล่อง FVG เริ่มที่แท่งกลาง ลองเริ่มลากจากแท่งนั้น');
  }
  if (!notes.length) return score;
  return { grade: score.grade, messages: score.grade === 'pass' ? notes : [...score.messages, ...notes] };
}

export function scoreDrill(drill: Drill, attempt: Attempt, view: Candle[]): Score {
  const factor = factorBetween(drill.spec.baseTF, drill.view);
  const index = (bar: number) => toView(bar, factor);
  const spot = (p: Point): Spot => ({ index: index(p.bar), price: p.price });
  const atr = lastAtr(view);
  const answer = answerOf(drill);
  const pair = () => [spot(attempt.points[0]), spot(attempt.points[1])] as [Spot, Spot];

  switch (answer.kind) {
    case 'zone':
      return zoneScore(drill, attempt, answer, atr, index);
    case 'swing':
      return scoreSwing({ index: index(attempt.points[0].bar), label: attempt.label! }, { index: index(answer.bar), label: answer.label });
    case 'trendline':
      return scoreLine(pair(), [spot(answer.a), spot(answer.b)], (answer.touches ?? []).map(index), atr);
    case 'fib':
      return scoreFib(pair(), [spot(answer.start), spot(answer.end)], atr);
    case 'break':
    case 'sweep':
      return scoreBreak(pair(), { fromIndex: index(answer.fromBar), level: answer.level, atIndex: index(answer.atBar) }, atr, answer.kind);
    case 'hline': {
      if (drill.tool === 'level') return scoreLevel(attempt.points[0].price, answer.price, atr);
      const [a, b] = rangeEnds(answer.range!, view, factor);
      return scoreEnds(pair(), [spot(a), spot(b)], atr);
    }
    case 'position': {
      const [entry, sl, tp] = attempt.points.map((p) => p.price);
      return scorePlan({ entry, sl, tp }, answer, atr);
    }
    default:
      throw new Error(`${drill.id}: no scoring for ${answer.kind}`);
  }
}

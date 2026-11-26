/** ใช้ใน test: คำตอบที่ถูกพอดี และคำตอบที่ผิดชัดเจน ของแต่ละด่าน */
import { toView } from '@/lib/chart/aggregate';
import { lastAtr } from '@/lib/chart/indicators';
import { factorBetween } from '@/lib/chart/timeframe';
import type { Candle, Point } from '@/lib/chart/types';
import type { Drill } from '@/lib/content-types';
import { answerOf, rangeEnds, type Attempt } from './attempt';

export function perfectAttempt(drill: Drill, view: Candle[]): Attempt {
  const answer = answerOf(drill);
  const factor = factorBetween(drill.spec.baseTF, drill.view);
  const at = (bar: number) => view[toView(bar, factor)];
  switch (answer.kind) {
    case 'zone':
      return { points: [], zone: { top: answer.top, bottom: answer.bottom, from: answer.from } };
    case 'swing':
      return { points: [{ bar: answer.bar, price: at(answer.bar).h }], label: answer.label };
    case 'trendline':
      return { points: [answer.a, answer.b] };
    case 'fib':
      return { points: [answer.start, answer.end] };
    case 'break':
    case 'sweep':
      return { points: [{ bar: answer.fromBar, price: answer.level }, { bar: answer.atBar, price: at(answer.atBar).c }] };
    case 'hline':
      return drill.tool === 'level' ? { points: [{ bar: answer.from, price: answer.price }] } : { points: rangeEnds(answer.range!, view, factor) };
    case 'position':
      return { points: [answer.entry, answer.sl, answer.tp].map((price) => ({ bar: answer.triggerBar, price })) };
    default:
      throw new Error(`${drill.id}: no attempt for ${answer.kind}`);
  }
}

export function wrongAttempt(drill: Drill, view: Candle[]): Attempt {
  const right = perfectAttempt(drill, view);
  const shift = 3 * lastAtr(view);
  const moved = (p: Point) => ({ bar: p.bar, price: p.price + shift });
  if (right.zone) return { points: [], zone: { ...right.zone, top: right.zone.top + shift, bottom: right.zone.bottom + shift } };
  if (drill.tool === 'swing') return { points: right.points, label: right.label === 'HH' ? 'LH' : right.label === 'LH' ? 'HH' : right.label === 'HL' ? 'LL' : 'HL' };
  // fib กลับหัว และแผนที่สลับ SL กับ TP ต้องไม่ผ่าน
  if (drill.tool === 'fib') return { points: [right.points[1], right.points[0]] };
  if (drill.tool === 'plan') return { points: [right.points[0], right.points[2], right.points[1]] };
  return { points: right.points.map(moved) };
}

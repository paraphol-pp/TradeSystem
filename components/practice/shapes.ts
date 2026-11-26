/** แปลงสิ่งที่ผู้ฝึกวาด และเฉลย เป็นรูปบนกราฟ */
import type { Shape, Tone } from '@/components/chart/TradeChart';
import type { Annotation, Candle, Point } from '@/lib/chart/types';
import type { Drill } from '@/lib/content-types';
import { answerOf, type Attempt } from '@/lib/practice/attempt';

const FIB = [0, 0.5, 0.618, 1];
export const PLAN_NAMES = ['Entry', 'SL', 'TP'];

const fibLines = (start: Point, end: Point, tone: Tone, revealed = false): Shape[] =>
  FIB.map((level) => ({ type: 'level', tone, from: Math.min(start.bar, end.bar), price: end.price - (end.price - start.price) * level, label: tone === 'answer' || !revealed ? `${level * 100}%` : undefined }));

/** เมื่อเฉลยแล้ว ซ่อนป้ายของเส้นผู้ใช้ที่จะซ้อนกับป้ายเฉลย (เส้นขาวยังอยู่) */
export function userShapes(drill: Drill, attempt: Attempt, revealed: boolean): Shape[] {
  const name = (text: string) => (revealed ? undefined : text);
  const { zone, points, label } = attempt;
  if (zone) return [{ type: 'zone', tone: 'user', ...zone, label: `ของคุณ ${zone.bottom.toFixed(2)}–${zone.top.toFixed(2)}` }];
  if (drill.tool === 'plan') return points.map((p, i): Shape => ({ type: 'level', tone: 'user', from: p.bar, price: p.price, label: name(`${PLAN_NAMES[i]} ${p.price.toFixed(2)}`) }));

  const [a, b] = points;
  const dots = points.map((p, i): Shape => ({ type: 'dot', tone: 'user', ...p, label: drill.tool === 'swing' ? (label ?? '?') : String(i + 1) }));
  if (!a) return dots;
  switch (drill.tool) {
    case 'level':
      return [{ type: 'level', tone: 'user', price: a.price, label: name('ของคุณ') }];
    case 'break':
      return [{ type: 'level', tone: 'user', price: a.price, from: a.bar }, ...dots];
    case 'trendline':
      return b && a.bar !== b.bar ? [{ type: 'line', tone: 'user', a: a.bar < b.bar ? a : b, b: a.bar < b.bar ? b : a }, ...dots] : dots;
    case 'fib':
      return b ? [...fibLines(a, b, 'user', revealed), ...dots] : dots;
    case 'ends':
      return b ? [{ type: 'level', tone: 'user', price: (a.price + b.price) / 2, from: Math.min(a.bar, b.bar), label: name('50% ของคุณ') }, ...dots] : dots;
    default:
      return dots;
  }
}

/** เฉลย: รูปเส้นประสีเขียว และ annotation จริงที่มีป้ายของตัวเอง */
export function answerReveal(drill: Drill, view: Candle[], factor: number): { shapes: Shape[]; annotationIds: string[] } {
  const answer: Annotation = answerOf(drill);
  const extra = drill.others ?? [];
  switch (answer.kind) {
    case 'zone':
      return { shapes: [{ type: 'zone', tone: 'answer', top: answer.top, bottom: answer.bottom, from: answer.from, label: 'เฉลย' }], annotationIds: extra };
    case 'trendline':
      return { shapes: [{ type: 'line', tone: 'answer', a: answer.a, b: answer.b }], annotationIds: [] };
    case 'swing': {
      const candle = view[Math.floor(answer.bar / factor)];
      const high = answer.label === 'HH' || answer.label === 'LH';
      return { shapes: [{ type: 'dot', tone: 'answer', bar: answer.bar, price: high ? candle.h : candle.l, label: `เฉลย ${answer.label}` }], annotationIds: [] };
    }
    case 'hline':
      return { shapes: [{ type: 'level', tone: 'answer', price: answer.price, label: drill.tool === 'level' ? 'เฉลย neckline' : 'เฉลย 50%' }], annotationIds: [] };
    case 'fib':
      return { shapes: fibLines(answer.start, answer.end, 'answer'), annotationIds: [] };
    default:
      // BOS / CHoCH / sweep / ตำแหน่ง ใช้รูปมาตรฐานของเว็บซึ่งมีป้ายครบ
      return { shapes: [], annotationIds: [drill.answerId] };
  }
}

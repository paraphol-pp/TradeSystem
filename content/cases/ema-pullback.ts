/** เคสของท่า ema-pullback */
import { aggregate } from '@/lib/chart/aggregate';
import { targetSwing } from '@/lib/chart/derive';
import { generate, round2 } from '@/lib/chart/generate';
import { ema } from '@/lib/chart/indicators';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { BIAS_IDS, MIRROR, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix, type Kit } from '../kit';

const EMAS = ['ema20', 'ema50', 'ema200'];

const emaMarks = (k: Kit): Annotation[] => ([20, 50, 200] as const).map((period) => ({ id: `ema${period}`, tf: k.info.zone, kind: 'ema', period }));

/** ค่า EMA20/50 ล่าสุดของข้อมูลที่เขียนมาแล้ว (มุมฝั่ง buy) */
function emasNow(k: Kit, tape: Tape, anchors: { at: number; price: number }[], seed: number) {
  const view = aggregate(generate(tape.spec({ id: 'probe', seed, baseTF: k.info.entry, anchors })), k.zf);
  const [e20, e50] = [20, 50].map((p) => ema(view, p).at(-1)!);
  return { e20, e50 };
}

function build(verdict: Exclude<Verdict, 'no-trade'>, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const bars = prefixBars(k, 270); // EMA200 ต้องมีประวัติยาว
  const prefix = trendPrefix(3780, 4000, bars);
  const tape = new Tape(bars, 4000, k.zf, seed);
  const probe = () => emasNow(k, tape, prefix.anchors, seed);

  tape.leg(4030, 8);
  tape.leg(round2(probe().e20 + 6), 4);
  const built = tape.next - 1;
  tape.quiet(round2(probe().e20 + 1.8), 8);
  const wait = tape.next - 1;
  const { e20, e50 } = probe();
  const trigger = tape.pin(round2(Math.max(e20 - 2.5, (e20 + e50) / 2)));
  if (verdict === 'win') tape.walk(4036, 36);
  else {
    tape.walk(round2(tape.price + 3), 4);
    tape.walk(round2(e50 - 12), 30);
  }

  const id = `ema-pullback-${verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), ...emaMarks(k)];
  const ready = readyAt(base, info.entry, annotations, BIAS_IDS, built);
  const position = plan(k, base, trigger, s.long ? base[trigger].l : base[trigger].h, targetSwing(base, k.zf, trigger, base[trigger].c, side)!);
  annotations.push(confirmMark(k, trigger), position);

  return makeCase({
    k,
    id,
    setupId: 'ema-pullback',
    verdict,
    title: `ย่อเข้า EMA 20–50 ใน${s.word.trend} (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: verdict === 'win' ? 'EMA เรียงตัวสวย ย่อเข้าโซนแล้วดีดกลับ' : 'เรียงตัวครบ แต่การย่อกลายเป็นการกลับตัว',
    takeaway: verdict === 'win' ? 'EMA บอกทิศและโซนย่อ ส่วนจังหวะเข้าคือแท่งยืนยัน' : 'EMA ตามหลังราคาเสมอ กลับตัวแล้ว EMA จะรู้ช้า จึงต้องมี SL',
    spec,
    annotations,
    decisionBar: trigger,
    steps: standardSteps({
      k,
      verdict,
      ready,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: BIAS_IDS, text: `${s.word.marks} = ${s.word.trend}` },
      draw: { show: EMAS, text: `เปิด EMA 20 / 50 / 200: เรียงกันตามเทรนด์ (20 อยู่${s.word.above} 50 และ 50 อยู่${s.word.above} 200)` },
      waiting: { show: [], text: `ราคาย่อ${s.word.down}เข้าโซนระหว่าง EMA 20–50 ของ ${info.zone} รอแท่งยืนยันที่ปิดกลับ${s.word.above} EMA20` },
      decision: { show: ['confirm', 'position'], text: `ได้ ${s.word.pin} ปิดกลับ${s.word.above} EMA20 — ${planText(position)}` },
      result: { show: ['position'], text: verdict === 'win' ? 'ราคากลับไปตามเทรนด์ถึง TP' : 'ราคาหลุด EMA50 และโดน SL (−1R)' },
    }),
  });
}

/** EMA พันกัน: ตลาดแกว่งไปมาไม่มีทิศ */
function tangled(style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const bars = prefixBars(k, 270);
  const swing = 22 * k.zf;
  const anchors = [];
  for (let at = 0, n = 0; at < bars - swing; at += swing, n++) anchors.push({ at, price: n % 2 ? 4011 : 3989 });
  const last = anchors[anchors.length - 1].price;
  anchors.push({ at: bars - 1, price: last > 4000 ? 3992 : 4008 });
  const tape = new Tape(bars, anchors[anchors.length - 1].price, k.zf, seed);
  tape.leg(tape.price > 4000 ? 3994 : 4012, 4);
  tape.leg(tape.price > 4004 ? 4000 : 4006, 4);
  const built = tape.next - 1;
  tape.quiet(round2(tape.price - 4), 8);
  const wait = tape.next - 1;
  const trigger = tape.pin(round2(tape.price - 1.8));
  tape.walk(round2(tape.price - 10), 20);
  tape.walk(round2(tape.price + 14), 24);

  const id = 'ema-pullback-skip';
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors, mirror: s.mirror ?? undefined });
  const annotations = emaMarks(k);
  return makeCase({
    k,
    id,
    setupId: 'ema-pullback',
    verdict: 'no-trade',
    title: 'EMA พันกัน ไม่มีเทรนด์ (ไม่ควรเข้า)',
    summary: `มีแท่งปฏิเสธ แต่ EMA ไม่เรียงตัว (ราคาราว ${(s.long ? 4000 : MIRROR - 4000).toFixed(0)})`,
    takeaway: 'ท่า EMA ใช้ได้เฉพาะตอนมีเทรนด์ ถ้าเส้นตัดกันไปมาให้ข้าม',
    spec,
    annotations,
    decisionBar: trigger,
    missing: ['ema-pullback:stack'],
    steps: standardSteps({
      k,
      verdict: 'no-trade',
      ready: built,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: [], view: info.bias, text: 'ราคาแกว่งขึ้นลงในระดับเดิม ยอดและก้นไม่ได้ยกขึ้นหรือต่ำลงต่อเนื่อง' },
      draw: { show: EMAS, text: 'เส้น EMA 20 / 50 / 200 พันกัน ไม่ได้เรียงลำดับตามเทรนด์' },
      waiting: { show: [], text: 'ราคาย่อมาแถวเส้น EMA' },
      decision: { show: [], text: 'แม้จะมีแท่งปฏิเสธ แต่ไม่มีเทรนด์ให้ตาม จึงไม่เข้า' },
      result: { show: [], text: 'ราคาแกว่งต่อแบบไม่มีทิศ' },
    }),
  });
}

export const EMA_CASES: CaseStudy[] = [build('win', 'day', 'long', 111), build('loss', 'swing', 'short', 112), tangled('day', 'long', 113)];

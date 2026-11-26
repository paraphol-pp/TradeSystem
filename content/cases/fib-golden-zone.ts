/** เคสของท่า fib-golden-zone */
import { generate } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { fib, srZone } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const from = skip ? 3975 : 3962;
  const prefix = trendPrefix(from - 140, from, prefixBars(k));
  const tape = new Tape(prefixBars(k), from, k.zf, seed);

  // แนวต้านเดิม 2 ครั้ง ที่ภายหลังจะซ้อนกับ golden zone (เคสไม่เข้าจะไม่มีส่วนนี้)
  let touches: [number, number] | null = null;
  if (!skip) {
    const first = tape.leg(3981, 5);
    tape.leg(3966, 4);
    touches = [first, tape.leg(3980, 4)];
  }
  const start = tape.leg(3960, skip ? 4 : 5);
  const end = tape.leg(4000, skip ? 9 : 8);
  tape.leg(3988, 3);
  const built = tape.next - 1;
  tape.quiet(3979.4, 8);
  const wait = tape.next - 1;
  const trigger = tape.pin(3977.8);
  if (verdict === 'win') tape.walk(4004, 30);
  else {
    tape.walk(3984, 4);
    tape.walk(3962, 22);
  }

  const id = `fib-golden-zone-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const retracement = fib('fib', info.zone, base, info.entry, start, end, s.long);
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), retracement];
  const drawn = ['fib'];
  if (touches) {
    annotations.push(srZone({ id: 'zone', tf: info.zone, base, baseTF: info.entry, touches, role: s.support, flipped: true }));
    drawn.push('zone');
  }
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, ...drawn], built);

  const position = skip ? null : plan(k, base, trigger, s.long ? base[trigger].l : base[trigger].h, retracement.end.price);
  if (position) annotations.push(confirmMark(k, trigger), position);

  return makeCase({
    k,
    id,
    setupId: 'fib-golden-zone',
    verdict,
    title: skip ? 'ถึง golden zone แต่ไม่มีอะไรซ้อน (ไม่ควรเข้า)' : `ย่อเข้า golden zone ที่ซ้อน${s.word.support}เดิม (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? 'Fib โดด ๆ ยังไม่ใช่เหตุผลพอ' : verdict === 'win' ? 'สองเหตุผลชี้ที่เดียวกัน แล้วรอแท่งยืนยัน' : 'ซ้อนกันสองชั้นก็ยังแพ้ได้',
    takeaway: skip ? 'Fib เป็นโซนเฝ้าดู ต้องมี S/R, OB หรือเทรนด์ไลน์ซ้อน' : verdict === 'win' ? 'ลากจากต้นขาถึงปลายขา แล้วหาของที่ซ้อน' : 'ไม่มีระดับไหนการันตี ยอมรับ −1R',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['fib-golden-zone:confluence'] : undefined,
    steps: standardSteps({
      k,
      verdict,
      ready,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: BIAS_IDS, text: `${s.word.marks} = ${s.word.trend}` },
      draw: {
        show: drawn,
        text: skip
          ? `ลาก Fib จาก${s.word.bottom} (ต้นขา) ไป${s.word.top} (ปลายขา) — แถว 50–61.8% ไม่มีแนวเดิมเลย`
          : `ลาก Fib จาก${s.word.bottom} (ต้นขา) ไป${s.word.top} (ปลายขา) แล้วเห็นว่าแถว 50–61.8% ตรงกับ${s.word.resistance}เดิมที่ถูกเบรก`,
      },
      waiting: { show: drawn, text: `ราคาย่อ${s.word.down}เข้า golden zone รอแท่งยืนยัน` },
      decision: skip
        ? { show: drawn, text: 'มีแท่งยืนยัน แต่ไม่มีเหตุผลซ้อน จึงไม่เข้า' }
        : { show: [...drawn, 'confirm', 'position'], text: `ได้ ${s.word.pin} — ${planText(position!)} (TP ที่ปลายขา 0%)` },
      result: skip
        ? { show: drawn, text: `ราคาไหลผ่าน golden zone ${s.word.down}ไป` }
        : { show: [...drawn, 'position'], text: verdict === 'win' ? 'ราคากลับไปถึงปลายขา' : 'ราคาไหลต่อจนโดน SL (−1R)' },
    }),
  });
}

export const FIB_CASES: CaseStudy[] = [build('win', 'scalp', 'long', 101), build('loss', 'day', 'short', 102), build('no-trade', 'swing', 'short', 103)];

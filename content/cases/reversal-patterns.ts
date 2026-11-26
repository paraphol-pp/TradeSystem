/** เคสของท่า reversal-patterns (โครงเขียนเป็น double bottom / inverse H&S แล้วกลับกราฟเป็น double top) */
import { generate } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { level, pivot } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(shape: 'double' | 'head-shoulders', verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(4150, 3995, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3995, k.zf, seed);

  let points: { bar: number; caption: string }[];
  let neckBar: number;
  if (shape === 'double') {
    const first = tape.leg(3980, 5);
    neckBar = tape.leg(4000, 5);
    const second = tape.leg(3981, 5);
    points = [{ bar: first, caption: `${s.word.bottom} 1` }, { bar: second, caption: `${s.word.bottom} 2` }];
  } else {
    const left = tape.leg(3986, 4);
    tape.leg(4000, 5);
    const head = tape.leg(3970, 6);
    neckBar = tape.leg(4001, 6);
    const right = tape.leg(3987, 5);
    points = [{ bar: left, caption: 'ไหล่ซ้าย' }, { bar: head, caption: 'หัว' }, { bar: right, caption: 'ไหล่ขวา' }];
  }
  const neckPrice = shape === 'double' ? 4000 : 4001;

  let built: number;
  let wait: number;
  let trigger: number;
  if (skip) {
    tape.leg(3998.5, 5);
    built = tape.next - 1;
    tape.quiet(3994, 4);
    wait = tape.next - 1;
    trigger = tape.pin(3992.4);
    tape.walk(3962, 30);
  } else {
    tape.leg(neckPrice + 14, 6);
    tape.leg(neckPrice + 4, 2);
    built = tape.next - 1;
    tape.quiet(neckPrice + 0.6, 6);
    wait = tape.next - 2;
    trigger = tape.pin(neckPrice - 0.8);
    const target = shape === 'double' ? 4020 : 4032;
    if (verdict === 'win') tape.walk(target + 4, 32);
    else {
      tape.walk(neckPrice + 5, 4);
      tape.walk(neckPrice - 16, 18);
    }
  }

  const id = `reversal-patterns-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const neck = level('neck', info.zone, base, info.entry, neckBar, s.high, 'neckline');
  const marks = points.map((p, i) => pivot(`p${i + 1}`, info.zone, p.bar, s.low, p.caption));
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), ...marks, neck];
  const drawn = [...marks.map((m) => m.id), 'neck'];
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, ...drawn], built);

  // TP = ความสูงของรูปแบบฉายจาก neckline
  const extremes = points.map((p) => s.lowOf(base[p.bar]));
  const zoneExtremes = marks.map((m) => {
    const group = base.slice(Math.floor(m.bar / k.zf) * k.zf, Math.floor(m.bar / k.zf) * k.zf + k.zf);
    return s.long ? Math.min(...group.map((c) => c.l)) : Math.max(...group.map((c) => c.h));
  });
  const deepest = s.long ? Math.min(...extremes, ...zoneExtremes) : Math.max(...extremes, ...zoneExtremes);
  const position = skip ? null : plan(k, base, trigger, s.long ? base[trigger].l : base[trigger].h, 2 * neck.price - deepest);
  if (position) annotations.push(confirmMark(k, trigger), position);

  const name = shape === 'double' ? (s.long ? 'Double Bottom' : 'Double Top') : s.long ? 'Inverse Head & Shoulders' : 'Head & Shoulders';
  const entryIds = ['neck', 'confirm', 'position'];
  return makeCase({
    k,
    id,
    setupId: 'reversal-patterns',
    verdict,
    title: skip ? `${name} ที่ยังไม่เบรก neckline (ไม่ควรเข้า)` : `${name}: เบรกแล้วย่อทดสอบ (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? 'หน้าตาเหมือนกำลังกลับตัว แต่ยังไม่ยืนยัน' : verdict === 'win' ? 'แท่งปิดทะลุ neckline แล้วรอ retest' : 'รูปแบบครบ แต่ราคากลับไปตามเทรนด์เดิม',
    takeaway: skip ? 'ก่อนเบรก neckline รูปแบบยังไม่เกิด การเดาก้น/ยอดคือการสวนเทรนด์' : verdict === 'win' ? 'รอครบ 3 ขั้น: เบรก → ย่อทดสอบ → แท่งยืนยัน' : 'รูปแบบกลับตัวสวนเทรนด์เดิม แพ้ได้บ่อย คุมความเสี่ยงเสมอ',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['reversal-patterns:neckline'] : undefined,
    steps: standardSteps({
      k,
      verdict,
      ready,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: BIAS_IDS, text: `ก่อนหน้านี้เป็น${s.long ? 'ขาลง' : 'ขาขึ้น'} จึงมีเทรนด์ให้กลับตัว` },
      draw: {
        show: drawn,
        text:
          shape === 'double'
            ? `${s.word.bottom}สองจุดอยู่ระดับใกล้กัน ลาก neckline ที่${s.word.top}ระหว่างกลาง`
            : `หัวอยู่ลึกกว่าไหล่ทั้งสองข้าง ลาก neckline ที่จุดกลับตัวระหว่างไหล่กับหัว`,
      },
      waiting: { show: ['neck'], text: skip ? 'ราคาเข้าใกล้ neckline แต่ยังไม่มีแท่งปิดทะลุ' : 'แท่งปิดทะลุ neckline แล้ว ราคาย่อกลับมาทดสอบ รอแท่งยืนยัน' },
      decision: skip
        ? { show: ['neck'], text: 'neckline ยังไม่ถูกเบรก จึงไม่เข้า แม้จะมีแท่งสวย' }
        : { show: entryIds, text: `ได้ ${s.word.pin} ที่ neckline — ${planText(position!)} (TP = ความสูงรูปแบบ)` },
      result: skip
        ? { show: ['neck'], text: 'ราคากลับไปตามเทรนด์เดิม คนที่เดากลับตัวโดน SL' }
        : { show: ['neck', 'position'], text: verdict === 'win' ? 'ราคาวิ่งได้เท่าความสูงของรูปแบบ' : 'ราคาปิดกลับข้าม neckline และโดน SL (−1R)' },
    }),
  });
}

export const REVERSAL_CASES: CaseStudy[] = [
  build('double', 'win', 'swing', 'short', 121),
  build('head-shoulders', 'loss', 'day', 'long', 122),
  build('double', 'no-trade', 'scalp', 'long', 123),
];

/** เคสของท่า trendline-pullback */
import { toView } from '@/lib/chart/aggregate';
import { targetSwing } from '@/lib/chart/derive';
import { generate, round2 } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { pivot, trendline } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(3825, 3965, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3965, k.zf, seed);

  const low1 = tape.leg(3950, 4);
  tape.leg(3988, 7);

  let low2: number;
  let built: number;
  let wait: number;
  let trigger: number;
  if (skip) {
    built = tape.next - 1;
    tape.quiet(3970, 12);
    wait = tape.next - 1;
    trigger = tape.pin(3967.5);
    low2 = trigger;
    tape.walk(3982, 12);
    tape.walk(3945, 28);
  } else {
    low2 = tape.leg(3965, 5);
    tape.leg(4000, 6);
    tape.leg(3989, 3);
    built = tape.next - 1;
    // ราคาของเส้นบนแท่ง TF โซนที่มีแท่ง bar
    const i1 = toView(low1, k.zf);
    const slope = (3965 - 3950) / (toView(low2, k.zf) - i1);
    const lineAt = (bar: number) => 3950 + slope * (toView(bar, k.zf) - i1);
    const approach = 8;
    tape.quiet(round2(lineAt(tape.next + approach) + 2.5), approach);
    wait = tape.next - 2;
    trigger = tape.pin(round2(lineAt(tape.next)));
    if (verdict === 'win') tape.walk(4004, 30);
    else {
      tape.walk(round2(tape.price + 3), 4);
      tape.walk(round2(tape.price - 22), 22);
    }
  }

  const id = `trendline-pullback-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const line = trendline('line', info.zone, base, info.entry, low1, low2, s.low, skip ? undefined : [trigger]);
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), pivot('p1', info.zone, low1, s.low, 'จุดที่ 1'), line];
  if (!skip) annotations.push(pivot('p2', info.zone, low2, s.low, 'จุดที่ 2'));
  const drawn = skip ? ['p1'] : ['p1', 'p2', 'line'];
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, ...drawn], built);

  const position = skip ? null : plan(k, base, trigger, s.long ? base[trigger].l : base[trigger].h, targetSwing(base, k.zf, trigger, base[trigger].c, side)!);
  if (position) annotations.push(confirmMark(k, trigger), position);

  return makeCase({
    k,
    id,
    setupId: 'trendline-pullback',
    verdict,
    title: skip ? 'เส้นมีแค่ 2 จุด ยังไม่ยืนยัน (ไม่ควรเข้า)' : `แตะเทรนด์ไลน์ครั้งที่ 3 ใน${s.word.trend} (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? 'มีแท่งยืนยันก็จริง แต่ยังไม่มีเส้นที่ใช้ได้' : verdict === 'win' ? 'ลาก 2 จุด แล้วรอเข้าที่จุดแตะครั้งที่ 3' : 'เข้าถูกกฎ แต่ราคาหลุดเส้นต่อ',
    takeaway: skip ? '2 จุดแค่ "วาดได้" จุดที่ 3 จึงใช้เป็นเหตุผลเข้า' : verdict === 'win' ? 'เทรนด์ไลน์ช่วยบอก "ที่รอ" ส่วนจังหวะเข้ายังต้องรอแท่งยืนยัน' : 'หลุดเส้นเป็นคำเตือน SL ใต้ swing ช่วยจำกัดความเสียหาย',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['trendline-pullback:third-touch'] : undefined,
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
          ? `มีจุดกลับตัวที่ชัดแล้วจุดเดียว ยังลากเส้นไม่ได้`
          : `ลากเส้นผ่าน${s.word.bottom} 2 จุดด้วยปลายไส้ ใน${s.word.trend}จุดที่ 2 ต้อง${s.word.up}จากจุดที่ 1`,
      },
      waiting: { show: skip ? [] : ['line'], text: skip ? `ราคาย่อ${s.word.down}มา กำลังจะเกิดจุดกลับตัวจุดที่สอง` : 'ราคากลับมาใกล้เส้นเป็นครั้งที่ 3 รอแท่งยืนยัน' },
      decision: skip
        ? { show: [], text: 'ถึงจะมีแท่งปฏิเสธ แต่นี่เป็นเพียงจุดที่ 2 เส้นยังไม่เคยถูกทดสอบ จึงไม่เข้า' }
        : { show: ['line', 'confirm', 'position'], text: `ไส้แตะเส้นพอดีและได้ ${s.word.pin} — ${planText(position!)}` },
      result: skip
        ? { show: ['line'], text: `เส้นที่ลากจาก 2 จุดนี้ถูกทะลุในเวลาไม่นาน ราคาไหล${s.word.down}ต่อ` }
        : { show: ['line', 'position'], text: verdict === 'win' ? 'ราคาเด้งจากเส้นไปถึง TP' : 'ราคาทะลุเส้นและโดน SL (−1R)' },
    }),
  });
}

export const TRENDLINE_CASES: CaseStudy[] = [build('win', 'scalp', 'short', 71), build('loss', 'day', 'long', 72), build('no-trade', 'swing', 'long', 73)];

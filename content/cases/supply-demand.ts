/** เคสของท่า supply-demand */
import { targetSwing } from '@/lib/chart/derive';
import { generate } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { demandZone, price } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(3850, 3990, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3990, k.zf, seed);

  tape.leg(4002, 4);
  // ขาเข้า → base แท่งเล็ก 3 แท่ง → ขาออกแรง (drop-base-rally)
  const legIn = tape.next;
  tape.leg(3975, 6);
  const baseStart = tape.zone(3979, 3975.6, 3977.2);
  tape.zone(3978.8, 3976, 3978);
  const baseEnd = tape.zone(3979.3, 3976.4, 3978.4);
  tape.zone(3990.5, 3978.2, 3990);
  tape.zone(4003, 3989.5, 4002.5);
  const legOutEnd = tape.leg(4016, 3);
  tape.leg(3992, 6);

  if (skip) {
    // กลับมาแตะโซนแล้วหนึ่งรอบ ก่อนจะมาถึงรอบที่เราเห็น
    tape.leg(3977, 4);
    tape.leg(4000, 5);
  }
  const built = tape.next - 1;
  tape.quiet(3978.2, skip ? 12 : 10);
  const wait = tape.next - 1;
  const trigger = tape.pin(3976.4);
  if (verdict === 'win') tape.walk(4020, 36);
  else {
    tape.walk(3983, 4);
    tape.walk(3962, 20);
  }

  const id = `supply-demand-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const zone = demandZone({ id: 'zone', tf: info.zone, base, baseTF: info.entry, role: s.demand, legIn, baseRange: [baseStart, baseEnd], legOutEnd });
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), zone];
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, 'zone'], built);

  const position = skip ? null : plan(k, base, trigger, s.long ? zone.bottom : zone.top, targetSwing(base, k.zf, trigger, base[trigger].c, side)!);
  if (position) annotations.push(confirmMark(k, trigger), position);

  return makeCase({
    k,
    id,
    setupId: 'supply-demand',
    verdict,
    title: skip ? `โซน ${s.word.zone} ถูกใช้ไปแล้ว (ไม่ควรเข้า)` : `กลับมาโซน ${s.word.zone} ที่ยังสด (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? 'ราคาเคยกลับมาแตะโซนนี้แล้วหนึ่งรอบ' : verdict === 'win' ? 'โซนต้นขาแรง ราคากลับมาครั้งแรก' : 'โซนสดก็พังได้',
    takeaway: skip ? 'ใช้เฉพาะโซนที่ยังไม่เคยถูกแตะ ครั้งที่สองแรงในโซนเหลือน้อยลง' : verdict === 'win' ? 'โซนดีดูจาก "ออกแรง" และ "ยังสด"' : 'SL เลยขอบไกลของโซน ถ้าถึงตรงนั้นแปลว่าคิดผิด',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['supply-demand:fresh'] : undefined,
    steps: standardSteps({
      k,
      verdict,
      ready,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: BIAS_IDS, text: `${s.word.marks} = ${s.word.trend} จึงมองหาโซน ${s.word.zone}` },
      draw: {
        show: ['zone'],
        text: `หาแท่งเล็กพักตัว (base) ก่อนราคาออก${s.word.up}แรง ตีโซน ${price(zone.bottom)}–${price(zone.top)} จากขอบเนื้อของ base ถึงปลายไส้ไกลสุด`,
      },
      waiting: { show: ['zone'], text: skip ? 'ราคากลับมาที่โซนอีกรอบ (รอบที่สองแล้ว)' : 'ราคากลับมาที่โซนเป็นครั้งแรก รอแท่งยืนยัน' },
      decision: skip
        ? { show: ['zone'], text: 'มีแท่งยืนยัน แต่โซนไม่สดแล้ว ตามกฎไม่เข้า' }
        : { show: ['zone', 'confirm', 'position'], text: `ได้ ${s.word.pin} ในโซน — ${planText(position!)}` },
      result: skip
        ? { show: ['zone'], text: 'โซนที่ถูกใช้ซ้ำพังลง' }
        : { show: ['zone', 'position'], text: verdict === 'win' ? 'ราคาออกจากโซนและไปถึง TP' : 'ราคาปิดเลยขอบไกล โดน SL (−1R)' },
    }),
  });
}

export const SUPPLY_DEMAND_CASES: CaseStudy[] = [build('win', 'swing', 'short', 91), build('loss', 'scalp', 'long', 92), build('no-trade', 'day', 'long', 93)];

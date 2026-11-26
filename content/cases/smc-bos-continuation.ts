/** เคสของท่า smc-bos-continuation */
import { targetSwing } from '@/lib/chart/derive';
import { generate } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { equilibrium, gap, orderBlock, structureBreak } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(3825, 3965, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3965, k.zf, seed);

  tape.leg(3975, 4);
  tape.leg(3962, 3);
  const high1 = tape.leg(3985, 5);
  const low1 = tape.leg(3968, 4);

  let broken: number; // swing ที่ถูก BOS
  let block: number;
  let impulse: number;
  let breakBar: number;
  let legTop: number;
  let built: number;
  let wait: number;
  let trigger: number;
  if (skip) {
    // BOS รอบแรกไปแล้ว: order block ที่เหลือให้เข้าอยู่สูงในขา
    tape.zone(3979, 3970, 3978.5);
    broken = tape.zone(3993, 3978, 3992);
    tape.zone(3992.5, 3989, 3990);
    block = tape.zone(3991, 3987.5, 3988);
    impulse = tape.zone(3992.9, 3987.8, 3992.8);
    breakBar = tape.zone(4006, 3992.5, 4004);
    legTop = breakBar;
    tape.leg(3996, 3);
    built = tape.next - 1;
    tape.quiet(3990.6, 8);
    wait = tape.next - 1;
    trigger = tape.pin(3988.8);
    tape.walk(3972, 26);
  } else {
    broken = high1;
    tape.zone(3974, 3970, 3973.5);
    tape.zone(3975, 3972.5, 3973.8);
    block = tape.zone(3974.2, 3969.8, 3971);
    impulse = tape.zone(3979, 3970.8, 3978.5);
    breakBar = tape.zone(3991, 3977, 3990);
    legTop = tape.leg(3998, 3);
    tape.leg(3980, 3);
    built = tape.next - 1;
    tape.quiet(3973.8, 8);
    wait = tape.next - 1;
    trigger = tape.pin(3972);
    if (verdict === 'win') tape.walk(4002, 32);
    else {
      tape.walk(3979, 4);
      tape.walk(3958, 22);
    }
  }

  const id = `smc-bos-continuation-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const bos = structureBreak({ id: 'bos', tf: info.zone, base, baseTF: info.entry, type: 'BOS', dir: s.up, fromBar: broken, atBar: breakBar });
  const block_ = orderBlock('ob', info.zone, base, info.entry, block, breakBar, s.up);
  const fvg = gap('fvg', info.zone, base, info.entry, impulse);
  const mid = equilibrium('mid', info.zone, base, info.entry, low1, legTop);
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), bos, block_, fvg, mid];
  const drawn = ['bos', 'ob', 'fvg', 'mid'];
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, ...drawn], built);

  const position = skip ? null : plan(k, base, trigger, s.long ? block_.bottom : block_.top, targetSwing(base, k.zf, trigger, base[trigger].c, side)!);
  if (position) annotations.push(confirmMark(k, trigger), position);

  return makeCase({
    k,
    id,
    setupId: 'smc-bos-continuation',
    verdict,
    title: skip ? `Order Block อยู่ใน ${s.long ? 'premium' : 'discount'} (ไม่ควรเข้า)` : `BOS แล้วกลับมา Order Block ใน ${s.long ? 'discount' : 'premium'} (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? `โซนอยู่ครึ่ง${s.word.upper}ของขา ${s.word.order} แล้วเสียเปรียบ` : verdict === 'win' ? 'ตามเทรนด์ โดยเข้าที่ต้นทางของขาที่เบรกโครงสร้าง' : 'องค์ประกอบครบ แต่ Order Block รับไม่อยู่',
    takeaway: skip ? `${s.word.order} ให้รอโซนใน ${s.word.discount} เท่านั้น` : verdict === 'win' ? 'BOS บอกทิศ · OB บอกที่รอ · แท่งยืนยันบอกจังหวะ' : 'Order Block ไม่ใช่กำแพง ปิดทะลุเมื่อไรแผนจบ',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['smc-bos-continuation:discount'] : undefined,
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
          ? `มี BOS และ Order Block แต่ OB อยู่${s.word.above}เส้น 50% = ${s.word.premium}`
          : `แท่งปิดเลยโครงสร้าง (BOS) · ต้นขาคือ Order Block และทิ้ง FVG ไว้ · OB อยู่${s.word.below}เส้น 50% = ${s.word.discount}`,
      },
      waiting: { show: ['ob', 'mid'], text: 'ราคาย่อกลับมาที่ Order Block รอแท่งยืนยัน' },
      decision: skip
        ? { show: ['ob', 'mid'], text: 'มีแท่งยืนยัน แต่โซนอยู่ผิดครึ่งของขา จึงไม่เข้า' }
        : { show: ['ob', 'confirm', 'position'], text: `ได้ ${s.word.pin} ใน OB — ${planText(position!)}` },
      result: skip
        ? { show: ['ob', 'mid'], text: `ราคาทะลุ OB ลึกลงไปหาโซนที่ดีกว่า` }
        : { show: ['ob', 'position'], text: verdict === 'win' ? 'ราคาไปต่อถึงปลายขาที่ BOS สร้างไว้' : 'แท่งปิดทะลุ OB และโดน SL (−1R)' },
    }),
  });
}

export const SMC_BOS_CASES: CaseStudy[] = [build('win', 'day', 'long', 131), build('loss', 'scalp', 'short', 132), build('no-trade', 'swing', 'long', 133)];

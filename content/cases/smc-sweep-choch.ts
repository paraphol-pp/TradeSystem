/** เคสของท่า smc-sweep-choch */
import { generate } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import { knownAt } from '@/lib/chart/validate';
import type { CaseStudy, Step, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { gap, level, structureBreak, sweep } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(3850, 3990, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3990, k.zf, seed);

  const target = tape.leg(4016, 5);
  const liquidity = tape.leg(3975, 8);
  tape.leg(3994, 5);
  const built = tape.next - 1;

  // ขาลงบน TF เข้า: ยอดและก้นต่ำลง
  const turns = tape.zig([[3984, 6], [3989, 4], [3978, 6], [3983, 4]]);
  const lastHigh = turns[3];
  tape.zig([[3976, 4]]);
  const sweepBar = tape.bar(3977, 3970, 3976.2);
  tape.bar(3977.8, 3975.8, 3977.3);

  let breakBar = -1;
  let wait: number;
  let trigger: number;
  let structured: number;
  if (skip) {
    tape.walk(3981, 4);
    structured = tape.next - 1;
    tape.quiet(3979, 3);
    wait = tape.next - 1;
    trigger = tape.pin(3976.6);
    tape.walk(3962, 30);
  } else {
    // แท่งแรง: ปิดเลยยอดล่าสุด (CHoCH) และทิ้ง FVG
    breakBar = tape.bar(3986, 3977, 3985.5);
    tape.bar(3988, 3985, 3987);
    tape.walk(3989, 3);
    structured = tape.next - 1;
    tape.quiet(3983.2, 6);
    wait = tape.next - 2;
    trigger = tape.pin(3980);
    if (verdict === 'win') tape.walk(4019, 40);
    else {
      tape.walk(3988, 5);
      tape.walk(3962, 28);
    }
  }

  const id = `smc-sweep-choch-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const pool = level('liq', info.zone, base, info.entry, liquidity, s.low, 'liquidity');
  const goal = level('goal', info.zone, base, info.entry, target, s.high, 'liquidity');
  const swept = sweep('sweep', info.zone, base, info.entry, liquidity, sweepBar, s.down);
  const annotations: Annotation[] = [...biasMarks(k, base, prefix), pool, goal, swept];
  if (!skip) {
    annotations.push(
      structureBreak({ id: 'choch', tf: info.entry, base, baseTF: info.entry, type: 'CHoCH', dir: s.up, fromBar: lastHigh, atBar: breakBar }),
      gap('fvg', info.entry, base, info.entry, breakBar),
    );
  }
  const structure = skip ? [] : ['choch', 'fvg'];
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, 'liq', 'goal'], built);
  const sweptAt = knownAt({ base, baseTF: info.entry }, swept);
  const shaped = readyAt(base, info.entry, annotations, structure, Math.max(structured, sweptAt));

  const position = skip ? null : plan(k, base, trigger, s.long ? base[sweepBar].l : base[sweepBar].h, goal.price);
  if (position) annotations.push(confirmMark(k, trigger), position);

  const steps: Step[] = [
    { title: `ดูภาพใหญ่บน ${info.bias}`, view: info.bias, revealTo: ready, show: BIAS_IDS, text: `${s.word.marks} = ${s.word.trend}ในภาพใหญ่` },
    { title: `หา liquidity บน ${info.zone}`, view: info.zone, revealTo: ready, show: ['liq', 'goal'], text: `${s.word.bottom}เดิมคือที่ที่ stop ของคนอื่นกองอยู่ ส่วนเส้นอีกฝั่งคือเป้า` },
    { title: 'Sweep: กวาดแล้วปิดกลับ', view: info.zone, revealTo: sweptAt, show: ['liq', 'sweep'], text: `ไส้แทง${s.word.below}${s.word.bottom}เดิม แต่แท่ง ${info.zone} ปิดกลับเข้ามา` },
  ];
  if (skip) {
    steps.push(
      { title: 'รอ CHoCH', view: info.entry, revealTo: Math.max(shaped, wait), window: 50, show: ['liq'], text: `หลัง sweep ราคาเด้งอ่อน ๆ ยังไม่ปิด${s.word.above}${s.word.top}ล่าสุดบน ${info.entry}` },
      { title: 'ตัดสินใจ: ไม่เข้า', view: info.entry, revealTo: Math.max(shaped, trigger), window: 50, show: ['liq'], text: 'มีแท่งปฏิเสธ แต่โครงสร้างยังไม่เปลี่ยน (ไม่มี CHoCH) จึงไม่เข้า' },
      { title: 'ผลลัพธ์', view: info.entry, revealTo: spec.bars - 1, show: ['liq'], text: `ราคาไหล${s.word.down}ต่อ ใครรีบเข้าหลัง sweep จะโดน SL` },
    );
  } else {
    steps.push(
      { title: `CHoCH บน ${info.entry}`, view: info.entry, revealTo: shaped, window: 50, show: structure, text: `แท่งแรงปิด${s.word.above}${s.word.top}ล่าสุด = โครงสร้างเปลี่ยน และทิ้ง FVG ไว้ให้รอ` },
      { title: 'กลับเข้า FVG แล้วได้แท่งยืนยัน', view: info.entry, revealTo: trigger, window: 40, show: ['fvg', 'confirm', 'position'], text: `ได้ ${s.word.pin} ใน FVG — ${planText(position!)}` },
      { title: verdict === 'win' ? 'ผลลัพธ์: ถึง TP' : 'ผลลัพธ์: โดน SL', view: info.entry, revealTo: spec.bars - 1, show: ['position'], text: verdict === 'win' ? 'ราคาวิ่งไปถึง liquidity ฝั่งตรงข้าม' : 'ราคากลับไปทะลุปลาย sweep แปลว่าคิดผิด (−1R)' },
    );
  }

  return makeCase({
    k,
    id,
    setupId: 'smc-sweep-choch',
    verdict,
    title: skip ? 'Sweep แล้ว แต่ไม่มี CHoCH (ไม่ควรเข้า)' : `Sweep → CHoCH → FVG (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? 'เห็นไส้กวาดแล้วอย่าเพิ่งเข้า' : verdict === 'win' ? 'ครบลำดับ แล้วไปถึง liquidity อีกฝั่ง' : 'ครบลำดับ แต่การกลับตัวล้มเหลว',
    takeaway: skip ? 'sweep อย่างเดียวยังไม่ใช่การกลับตัว ต้องรอ CHoCH' : verdict === 'win' ? 'ลำดับสำคัญ: sweep → CHoCH → ย่อกลับ → แท่งยืนยัน' : 'ท่ากลับตัวแพ้ได้ SL ที่ปลาย sweep บอกชัดว่าเมื่อไรคิดผิด',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['smc-sweep-choch:choch'] : undefined,
    steps,
  });
}

export const SMC_SWEEP_CASES: CaseStudy[] = [build('win', 'scalp', 'short', 141), build('loss', 'swing', 'long', 142), build('no-trade', 'day', 'long', 143)];

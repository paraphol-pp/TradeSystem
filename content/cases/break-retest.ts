/** เคสของท่า break-retest */
import { targetSwing } from '@/lib/chart/derive';
import { generate } from '@/lib/chart/generate';
import type { Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { price, srZone } from '../helpers';
import { BIAS_IDS, Tape, biasMarks, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(3840, 3980, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3980, k.zf, seed);

  const first = tape.leg(4000, 5);
  tape.leg(3978, 5);
  const second = tape.leg(3999, 5);
  tape.leg(3980, 5);

  let built: number;
  let wait: number;
  let trigger: number;
  if (skip) {
    built = tape.next - 1;
    tape.leg(3994, 4);
    wait = tape.next - 1;
    // ไส้แทงเหนือโซน แต่แท่งปิดกลับลงมา
    tape.zone(4006, 3990.8, 3996.5);
    trigger = tape.next - 1;
    tape.walk(3972, 28);
  } else {
    tape.leg(4016, 5);
    tape.leg(4006, 2);
    built = tape.next - 1;
    tape.quiet(3999.4, 9);
    wait = tape.next - 1;
    trigger = tape.pin(3997.8);
    if (verdict === 'win') tape.walk(4021, 32);
    else {
      tape.walk(4004, 4);
      tape.walk(3984, 18);
    }
  }

  const id = `break-retest-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  const zone = srZone({ id: 'zone', tf: info.zone, base, baseTF: info.entry, touches: [first, second], role: skip ? s.resistance : s.support, flipped: !skip });
  const annotations = [...biasMarks(k, base, prefix), zone];
  const ready = readyAt(base, info.entry, annotations, [...BIAS_IDS, 'zone'], built);

  const position = skip ? null : plan(k, base, trigger, s.long ? zone.bottom : zone.top, targetSwing(base, k.zf, trigger, base[trigger].c, side)!);
  if (position) annotations.push(confirmMark(k, trigger), position);

  const zoneText = `${price(zone.bottom)}–${price(zone.top)}`;
  return makeCase({
    k,
    id,
    setupId: 'break-retest',
    verdict,
    title: skip ? `ไส้ทะลุ${s.word.resistance} แต่แท่งปิดกลับ (ไม่ควรเข้า)` : `เบรก${s.word.resistance} ย่อกลับมาทดสอบ (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip
      ? 'ดูเหมือนเบรกแล้ว แต่ไม่มีแท่งไหนปิดเลยโซน'
      : verdict === 'win' ? `แท่งปิดทะลุ${s.word.resistance} แล้วโซนเดิมกลายเป็น${s.word.support}` : 'เงื่อนไขครบ แต่ราคาปิดกลับเข้ากรอบ กลายเป็นเบรกหลอก',
    takeaway: skip ? 'เบรก = แท่ง "ปิด" เลยโซน ไส้ทะลุยังไม่นับ' : verdict === 'win' ? 'ไม่ต้องไล่แท่งเบรก รอราคากลับมาทดสอบแล้วจึงเข้า' : 'เบรกหลอกเกิดได้เสมอ จึงต้องมี SL อีกฝั่งของโซน',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['break-retest:close'] : undefined,
    steps: standardSteps({
      k,
      verdict,
      ready,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: BIAS_IDS, text: `${s.word.marks} = ${s.word.trend} จึงมองหาจุด ${s.word.order}` },
      draw: {
        show: ['zone'],
        text: skip
          ? `${s.word.resistance} ${zoneText} จากการกลับตัว 2 ครั้ง ยังไม่ถูกเบรก`
          : `${s.word.resistance}เดิม ${zoneText} ถูกแท่ง ${info.zone} ปิดทะลุ จึงเปลี่ยนบทบาทเป็น${s.word.support}`,
      },
      waiting: { show: ['zone'], text: skip ? 'ราคากลับมาหาโซน กำลังจะลองทะลุ' : 'ราคาย่อกลับมาแตะโซนเดิม (retest) ยังไม่เข้า รอแท่งยืนยันปิด' },
      decision: skip
        ? { show: ['zone'], text: `ไส้แทง${s.word.above}โซนแต่แท่งปิดกลับเข้ามา ยังไม่ใช่การเบรก จึงไม่เข้า` }
        : { show: ['zone', 'confirm', 'position'], text: `ได้ ${s.word.pin} ที่โซน เข้า ${s.word.order} — ${planText(position!)}` },
      result: skip
        ? { show: ['zone'], text: `ราคากลับตัว${s.word.down}แรง ใครรีบเข้าตามไส้จะติดทันที` }
        : { show: ['zone', 'position'], text: verdict === 'win' ? 'โซนเดิมรับอยู่ ราคาไปต่อจนถึง TP' : 'ราคาปิดกลับเข้ากรอบ โดน SL เสียตามแผน (−1R)' },
    }),
  });
}

export const BREAK_RETEST_CASES: CaseStudy[] = [build('win', 'swing', 'long', 61), build('loss', 'scalp', 'short', 62), build('no-trade', 'day', 'short', 63)];

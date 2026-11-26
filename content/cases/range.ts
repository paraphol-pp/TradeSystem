/** เคสของท่า range */
import { generate } from '@/lib/chart/generate';
import type { Annotation, Side } from '@/lib/chart/types';
import type { CaseStudy, Verdict } from '@/lib/content-types';
import type { Style } from '@/lib/styles';
import { equilibrium, price, srZone } from '../helpers';
import { Tape, confirmMark, kit, makeCase, plan, planText, prefixBars, readyAt, standardSteps, trendPrefix } from '../kit';

function build(verdict: Verdict, style: Style, side: Side, seed: number): CaseStudy {
  const k = kit(style, side);
  const { s, info } = k;
  const skip = verdict === 'no-trade';
  const prefix = trendPrefix(3850, 3990, prefixBars(k));
  const tape = new Tape(prefixBars(k), 3990, k.zf, seed);

  const top1 = tape.leg(4004, 5);
  const bottom1 = tape.leg(3976, 7);
  const top2 = tape.leg(4003, 7);
  const bottom2 = tape.leg(3977, 7);

  let built: number;
  let wait: number;
  let trigger: number;
  if (skip) {
    tape.leg(3991, 4);
    built = tape.next - 1;
    tape.quiet(3987.5, 4);
    wait = tape.next - 1;
    trigger = tape.pin(3985.8);
    tape.walk(3978, 20);
    tape.walk(3994, 12);
  } else {
    tape.leg(4002, 7);
    built = tape.next - 1;
    tape.leg(3984, 4);
    tape.quiet(3978.2, 8);
    wait = tape.next - 1;
    trigger = tape.pin(3976.4);
    if (verdict === 'win') tape.walk(4003, 32);
    else {
      tape.walk(3983, 4);
      tape.walk(3962, 20);
    }
  }

  const id = `range-${skip ? 'skip' : verdict}`;
  const spec = tape.spec({ id, seed, baseTF: info.entry, anchors: prefix.anchors, mirror: s.mirror });
  const base = generate(spec);
  // "near" = ขอบที่จะเข้า, "far" = ขอบตรงข้าม
  const near = srZone({ id: 'near', tf: info.zone, base, baseTF: info.entry, touches: [bottom1, bottom2], role: s.support });
  const far = srZone({ id: 'far', tf: info.zone, base, baseTF: info.entry, touches: [top1, top2], role: s.resistance });
  const mid = equilibrium('mid', info.zone, base, info.entry, top1, bottom1);
  const annotations: Annotation[] = [near, far, mid];
  const drawn = ['near', 'far', 'mid'];
  const ready = readyAt(base, info.entry, annotations, drawn, built);

  const invalidation = s.long ? Math.min(near.bottom, base[trigger].l) : Math.max(near.top, base[trigger].h);
  const position = skip ? null : plan(k, base, trigger, invalidation, s.long ? far.bottom : far.top);
  if (position) annotations.push(confirmMark(k, trigger), position);

  return makeCase({
    k,
    id,
    setupId: 'range',
    verdict,
    title: skip ? 'ราคาอยู่กลางกรอบ (ไม่ควรเข้า)' : `${s.word.order === 'buy' ? 'ซื้อ' : 'ขาย'}ที่ขอบ${s.word.lower}ของกรอบ (${verdict === 'win' ? 'ชนะ' : 'แพ้'})`,
    summary: skip ? 'มีแท่งสวย ๆ กลางกรอบ ก็ยังไม่ใช่จุดเข้า' : verdict === 'win' ? 'เข้าที่ขอบ ตั้งเป้าขอบตรงข้าม' : 'กรอบแตกในจังหวะที่เราเข้า',
    takeaway: skip ? 'กลางกรอบ R:R แย่และไม่มีอะไรหนุน ให้รอที่ขอบ' : verdict === 'win' ? 'ในกรอบ เข้าได้แค่ที่ขอบ และออกก่อนถึงขอบตรงข้าม' : 'กรอบไม่อยู่ตลอดไป SL นอกกรอบคือค่าใช้จ่ายของท่านี้',
    spec,
    annotations,
    decisionBar: trigger,
    missing: skip ? ['range:edge'] : undefined,
    steps: standardSteps({
      k,
      verdict,
      ready,
      wait,
      trigger,
      end: spec.bars - 1,
      context: { show: [], view: info.zone, title: `ดูว่าตลาดเป็นกรอบไหม`, text: 'ราคาแกว่งขึ้นลงระหว่างสองระดับ ยอดและก้นไม่ได้ยกขึ้นหรือต่ำลงต่อเนื่อง = ไซด์เวย์' },
      draw: { show: drawn, text: `ตีขอบสองฝั่งจากการกลับตัวฝั่งละ 2 ครั้ง และเส้นกลาง 50% ที่ ${price(mid.price)}` },
      waiting: { show: drawn, text: skip ? 'ราคาอยู่ครึ่งทาง ไม่ใกล้ขอบไหนเลย' : `ราคามาถึงขอบ${s.word.lower} รอแท่งปฏิเสธ` },
      decision: skip
        ? { show: drawn, text: 'มีแท่งปฏิเสธก็จริง แต่อยู่กลางกรอบ ไม่เข้า' }
        : { show: [...drawn, 'confirm', 'position'], text: `ได้ ${s.word.pin} ที่ขอบ เป้าคือขอบตรงข้าม — ${planText(position!)}` },
      result: skip
        ? { show: drawn, text: 'ราคาแกว่งไปมาในกรอบ ถ้าเข้ากลางทางจะลุ้นแบบไม่มีเหตุผล' }
        : { show: [...drawn, 'position'], text: verdict === 'win' ? 'ราคาวิ่งถึงขอบตรงข้าม' : 'แท่งปิดนอกกรอบ โดน SL (−1R)' },
    }),
  });
}

export const RANGE_CASES: CaseStudy[] = [build('win', 'day', 'short', 81), build('loss', 'swing', 'long', 82), build('no-trade', 'scalp', 'short', 83)];

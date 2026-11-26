/** เคสของท่า sr-bounce: ชนะ / แพ้ / ไม่ควรเข้า */
import { buildPosition, riskReward, targetSwing } from '@/lib/chart/derive';
import { generate } from '@/lib/chart/generate';
import { firstReturnTouch } from '@/lib/chart/rules';
import { factorBetween } from '@/lib/chart/timeframe';
import type { Candle, ScenarioSpec, ZoneAnnotation } from '@/lib/chart/types';
import type { CaseStudy } from '@/lib/content-types';
import { price, srZone, swing } from '../helpers';

const rr = (p: { entry: number; sl: number; tp: number }) => `1:${riskReward(p).toFixed(1)}`;

/** แท่ง base แรกหลังโซนยืนยันแล้ว ที่ราคากลับมาแตะ */
function touchBar(base: Candle[], zone: ZoneAnnotation, factor: number, side: 'long' | 'short', upTo: number) {
  const confirmedAt = factor * (Math.floor(Math.max(...zone.touches!) / factor) + 3) - 1;
  return firstReturnTouch(base, zone, side, confirmedAt, upTo);
}

// ---------------------------------------------------------------- ชนะ (Day, buy)

export const WIN_SPEC: ScenarioSpec = {
  id: 'sr-bounce-win',
  seed: 11,
  baseTF: 'M15',
  bars: 840,
  noise: 1.2,
  anchors: [
    { at: 0, price: 3840 },
    { at: 80, price: 3890 },
    { at: 144, price: 3866 },
    { at: 240, price: 3925 },
    { at: 304, price: 3900 },
    { at: 400, price: 3970 },
    { at: 464, price: 3944 },
    { at: 552, price: 4018 },
    { at: 600, price: 3996 },
    { at: 648, price: 4030 },
    { at: 696, price: 3997 },
    { at: 744, price: 4022 },
    { at: 778, price: 3996.5 },
    { at: 830, price: 4040 },
    { at: 839, price: 4036 },
  ],
  overrides: {
    // เปิด/ปิดของแท่ง H1 ที่จุดแตะ กำหนดความหนาของโซน
    599: { c: 3999 },
    603: { c: 3999.5 },
    695: { c: 3999.2 },
    699: { c: 3999.8 },
    // ย่อเข้าโซนแบบเรียบ ๆ ยังไม่มีสัญญาณ
    773: { c: 4003.2 },
    774: { c: 4002.6, l: 4002.4 },
    775: { c: 4002, l: 4001.8 },
    776: { c: 4001.5, l: 4001.2 },
    // แท่งแดงที่แตะโซน (ยังไม่ใช่สัญญาณ) แล้วตามด้วย pin bar
    777: { c: 3999.4, h: 4001.6, l: 3997 },
    778: { c: 4000, h: 4000.4 },
  },
};

function winCase(): CaseStudy {
  const spec = WIN_SPEC;
  const base = generate(spec);
  const trigger = 778;
  const zone = srZone({ id: 'zone', tf: 'H1', base, baseTF: spec.baseTF, touches: [600, 696], role: 'support' });
  const target = targetSwing(base, 4, trigger, base[trigger].c, 'long')!;
  const position = buildPosition({
    id: 'position',
    tf: 'M15',
    base,
    triggerBar: trigger,
    side: 'long',
    invalidation: Math.min(zone.bottom, base[trigger].l),
    tp: target,
  });
  const touch = touchBar(base, zone, 4, 'long', trigger);
  const annotations = [
    swing('hh1', 'H4', base, spec.baseTF, 552, 'high'),
    swing('hl1', 'H4', base, spec.baseTF, 600, 'low'),
    swing('hh2', 'H4', base, spec.baseTF, 648, 'high'),
    swing('hl2', 'H4', base, spec.baseTF, 696, 'low'),
    zone,
    { id: 'pin', tf: 'M15' as const, kind: 'candle' as const, pattern: 'pin' as const, side: 'long' as const, bar: trigger },
    position,
  ];
  return {
    id: 'sr-bounce-win',
    setupId: 'sr-bounce',
    style: 'day',
    side: 'long',
    title: 'ย่อลงแตะแนวรับ แล้วเกิด pin bar (ชนะ)',
    summary: 'H4 ขาขึ้น ราคาย่อกลับมาที่แนวรับเดิมบน H1 และมีแท่งปฏิเสธบน M15',
    spec,
    annotations,
    decisionBar: trigger,
    verdict: 'win',
    steps: [
      { title: 'ดูทิศบน H4', view: 'H4', revealTo: 760, show: ['hh1', 'hl1', 'hh2', 'hl2'], text: 'ยอดล่าสุดยกขึ้น (HH) และก้นล่าสุดยกขึ้น (HL) แปลว่าขาขึ้น เราจึงมองหาจุด buy เท่านั้น' },
      { title: 'ตีโซนบน H1', view: 'H1', revealTo: 760, show: ['zone'], text: `ราคาเคยกลับตัวระดับใกล้กัน 2 ครั้ง (จุดกลม) ตีโซนจากไส้ต่ำสุด ${price(zone.bottom)} ถึงขอบเนื้อต่ำสุด ${price(zone.top)}` },
      { title: 'ราคาถึงโซน อย่าเพิ่งเข้า', view: 'M15', revealTo: touch, window: 40, show: ['zone'], text: 'ราคาแตะโซนแล้ว แต่ยังไม่รู้ว่าโซนจะรับอยู่ไหม รอให้มีแท่งยืนยัน "ปิด" ก่อน' },
      {
        title: 'แท่งยืนยันปิด → เข้า',
        view: 'M15',
        revealTo: trigger,
        window: 40,
        show: ['zone', 'pin', 'position'],
        text: `ได้ bullish pin bar (ไส้ล่างยาว) เข้า buy ที่ราคาปิด ${price(position.entry)} วาง SL ${price(position.sl)} ใต้โซน TP ${price(position.tp)} ที่ยอดก่อนหน้า ได้ R:R ${rr(position)}`,
      },
      { title: 'ผลลัพธ์: ถึง TP', view: 'M15', revealTo: spec.bars - 1, show: ['zone', 'position'], text: 'ราคาเด้งจากโซนและขึ้นไปถึง TP โดยไม่ย้อนมาโดน SL' },
    ],
    takeaway: 'เข้าเมื่อครบ 3 อย่าง: ทิศใหญ่ไม่สวน, ราคาอยู่ที่โซน, และแท่งยืนยันปิดแล้ว',
  };
}

// ---------------------------------------------------------------- แพ้ (Swing, sell)

const LOSS_SPEC: ScenarioSpec = {
  id: 'sr-bounce-loss',
  seed: 23,
  baseTF: 'H1',
  bars: 1100,
  noise: 2.4,
  anchors: [
    { at: 0, price: 4300 },
    { at: 130, price: 4150 },
    { at: 220, price: 4235 },
    { at: 360, price: 4070 },
    { at: 450, price: 4150 },
    { at: 600, price: 3990 },
    { at: 690, price: 4080 },
    { at: 830, price: 3920 },
    { at: 880, price: 4000 },
    { at: 915, price: 3900 },
    { at: 950, price: 3999 },
    { at: 1000, price: 3945 },
    { at: 1040, price: 3999 },
    { at: 1052, price: 3975 },
    { at: 1085, price: 4045 },
    { at: 1099, price: 4034 },
  ],
  overrides: {
    879: { c: 3992 },
    883: { c: 3991 },
    947: { c: 3991.5 },
    951: { c: 3991 },
    // เด้งเข้าโซนด้วยแท่งเขียวต่อเนื่อง ยังไม่มีสัญญาณขาย
    1029: { c: 3985 },
    ...Object.fromEntries(
      [3986, 3987, 3988, 3989, 3990, 3991, 3991.8, 3992.5, 3993, 3994.5].map((c, k) => [1030 + k, { c, h: c + 0.2 }]),
    ),
    1040: { c: 3987 },
  },
};

function lossCase(): CaseStudy {
  const spec = LOSS_SPEC;
  const base = generate(spec);
  const trigger = 1040;
  const zone = srZone({ id: 'zone', tf: 'H4', base, baseTF: spec.baseTF, touches: [880, 950], role: 'resistance' });
  const target = targetSwing(base, 4, trigger, base[trigger].c, 'short')!;
  const position = buildPosition({
    id: 'position',
    tf: 'H1',
    base,
    triggerBar: trigger,
    side: 'short',
    invalidation: Math.max(zone.top, base[trigger].h),
    tp: target,
  });
  const touch = touchBar(base, zone, 4, 'short', trigger);
  const annotations = [
    swing('lh1', 'D1', base, spec.baseTF, 880, 'high'),
    swing('ll1', 'D1', base, spec.baseTF, 915, 'low'),
    swing('lh2', 'D1', base, spec.baseTF, 950, 'high'),
    zone,
    { id: 'engulf', tf: 'H1' as const, kind: 'candle' as const, pattern: 'engulfing' as const, side: 'short' as const, bar: trigger },
    position,
  ];
  return {
    id: 'sr-bounce-loss',
    setupId: 'sr-bounce',
    style: 'swing',
    side: 'short',
    title: 'เด้งขึ้นชนแนวต้านในขาลง แต่ทะลุต่อ (แพ้)',
    summary: 'เงื่อนไขครบทุกข้อ แต่ราคายังทะลุแนวต้านขึ้นไป ท่าที่ดีก็แพ้ได้',
    spec,
    annotations,
    decisionBar: trigger,
    verdict: 'loss',
    steps: [
      { title: 'ดูทิศบน D1', view: 'D1', revealTo: 1010, show: ['lh1', 'll1', 'lh2'], text: 'ยอดต่ำลง (LH) และก้นต่ำลง (LL) แปลว่าขาลง จึงมองหาจุด sell' },
      { title: 'ตีโซนบน H4', view: 'H4', revealTo: 1010, show: ['zone'], text: `ราคาเคยกลับตัวลง 2 ครั้ง ตีแนวต้านจากขอบเนื้อสูงสุด ${price(zone.bottom)} ถึงไส้สูงสุด ${price(zone.top)}` },
      { title: 'ราคาถึงโซน รอก่อน', view: 'H1', revealTo: touch, window: 40, show: ['zone'], text: 'ราคาเด้งขึ้นมาแตะแนวต้าน รอแท่งยืนยันฝั่งขายปิดก่อน' },
      {
        title: 'แท่งยืนยันปิด → เข้า',
        view: 'H1',
        revealTo: trigger,
        window: 40,
        show: ['zone', 'engulf', 'position'],
        text: `ได้ bearish engulfing เข้า sell ที่ ${price(position.entry)} SL ${price(position.sl)} เหนือโซน TP ${price(position.tp)} ที่ก้นก่อนหน้า R:R ${rr(position)}`,
      },
      { title: 'ผลลัพธ์: โดน SL', view: 'H1', revealTo: spec.bars - 1, show: ['zone', 'position'], text: 'ราคาลงไปนิดเดียวแล้วกลับขึ้นทะลุโซน โดน SL เสียตามที่วางแผนไว้ (−1R) ไม่ต้องแก้แค้น' },
    ],
    takeaway: 'เคสนี้ไม่ได้ทำผิด: ท่าที่ดีก็แพ้ได้ สิ่งที่คุมได้คือขนาดความเสี่ยง และต้องไม่ขยับ SL หนี',
  };
}

// ---------------------------------------------------------------- ไม่ควรเข้า (Scalp, buy)

const SKIP_SPEC: ScenarioSpec = {
  id: 'sr-bounce-skip',
  seed: 37,
  baseTF: 'M5',
  bars: 552,
  noise: 0.8,
  anchors: [
    { at: 0, price: 4040 },
    { at: 48, price: 4062 },
    { at: 84, price: 4050 },
    { at: 150, price: 4078 },
    { at: 186, price: 4064 },
    { at: 252, price: 4094 },
    { at: 288, price: 4080 },
    { at: 354, price: 4110 },
    { at: 384, price: 4096 },
    { at: 408, price: 4114 },
    { at: 432, price: 4096.2 },
    { at: 462, price: 4118 },
    { at: 503, price: 4096.1 },
    { at: 540, price: 4078 },
    { at: 551, price: 4082 },
  ],
  // ช่วงเข้าโซน: แท่งแดงไส้สั้นต่อเนื่อง จึงไม่มีแท่งยืนยันฝั่งซื้อ
  overrides: {
    383: { c: 4097.6 },
    386: { c: 4097.5 },
    431: { c: 4097.7 },
    434: { c: 4097.4 },
    ...Object.fromEntries(
    [4102.4, 4101.4, 4100.4, 4099.4, 4098.5, 4097.7, 4097.1, 4096.7, 4096.4, 4096.3, 4096.25, 4096.2, 4096.15, 4096.1].map((c, k, all) => [
      490 + k,
      k === 0 ? { c } : { c, h: all[k - 1] + 0.1, l: c - 0.05 },
    ]),
    ),
  },
};

function skipCase(): CaseStudy {
  const spec = SKIP_SPEC;
  const base = generate(spec);
  const decision = 503;
  const factor = factorBetween(spec.baseTF, 'M15');
  const zone = srZone({ id: 'zone', tf: 'M15', base, baseTF: spec.baseTF, touches: [384, 432], role: 'support' });
  const touch = touchBar(base, zone, factor, 'long', decision);
  const annotations = [
    swing('hh1', 'H1', base, spec.baseTF, 354, 'high'),
    swing('hl1', 'H1', base, spec.baseTF, 384, 'low'),
    swing('hh2', 'H1', base, spec.baseTF, 408, 'high'),
    swing('hl2', 'H1', base, spec.baseTF, 432, 'low'),
    zone,
  ];
  return {
    id: 'sr-bounce-skip',
    setupId: 'sr-bounce',
    style: 'scalp',
    side: 'long',
    title: 'แตะแนวรับ แต่ไม่มีแท่งยืนยัน (ไม่ควรเข้า)',
    summary: 'ราคาไหลเข้าโซนด้วยแท่งแดงติดกัน ใครรีบซื้อตอนแตะจะโดนลากลงต่อ',
    spec,
    annotations,
    decisionBar: decision,
    verdict: 'no-trade',
    missing: ['confirm'],
    steps: [
      { title: 'ดูทิศบน H1', view: 'H1', revealTo: 479, show: ['hh1', 'hl1', 'hh2', 'hl2'], text: 'HH และ HL ต่อเนื่อง ทิศใหญ่ยังเป็นขาขึ้น' },
      { title: 'ตีโซนบน M15', view: 'M15', revealTo: 479, show: ['zone'], text: `แนวรับ ${price(zone.bottom)}–${price(zone.top)} จากจุดกลับตัว 2 ครั้ง` },
      { title: 'ราคาแตะโซน', view: 'M5', revealTo: touch, window: 40, show: ['zone'], text: 'ราคาถึงโซนแล้ว ดูต่อว่าจะมีแท่งยืนยันไหม' },
      { title: 'ตัดสินใจ: รอ ยังไม่เข้า', view: 'M5', revealTo: decision, window: 40, show: ['zone'], text: 'มีแต่แท่งแดงปิดต่ำลงเรื่อย ๆ ไม่มี pin bar, engulfing หรือการปิดเหนือยอดล่าสุด จึงยังไม่มีเหตุผลให้เข้า' },
      { title: 'ผลลัพธ์: โซนพัง', view: 'M5', revealTo: spec.bars - 1, show: ['zone'], text: 'ราคาปิดใต้โซนแล้วไหลลงต่อ การรอแท่งยืนยันช่วยให้ไม่เสียเงินในไม้นี้' },
    ],
    takeaway: '"ราคาถึงโซน" ยังไม่ใช่สัญญาณเข้า ไม่มีแท่งยืนยันก็ไม่มีไม้',
  };
}

export const SR_BOUNCE_CASES: CaseStudy[] = [winCase(), lossCase(), skipCase()];

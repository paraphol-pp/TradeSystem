/**
 * สอนใช้เครื่องมือของ TradingView
 * ตำแหน่งคลิกในตัวอย่างคำนวณจากแท่งเทียนและ annotation ของเคสที่ผ่านตัวตรวจแล้ว ไม่พิมพ์ราคาเอง
 * ชื่อเมนูและปุ่มลัดอ้างอิงเว็บ TradingView บนคอมพิวเตอร์ (ตรวจกับหน้าช่วยเหลือเมื่อ พ.ย. 2026)
 */
import { aggregate, toView } from '@/lib/chart/aggregate';
import { swingPoints } from '@/lib/chart/detect';
import { generate } from '@/lib/chart/generate';
import { factorBetween } from '@/lib/chart/timeframe';
import type { Annotation, Candle, CandleAnnotation, ChannelAnnotation, FibAnnotation, PositionAnnotation, TrendlineAnnotation, ZoneAnnotation } from '@/lib/chart/types';
import type { SetupId, Tool, ToolDemo, ToolGroup, ToolId } from '@/lib/content-types';
import { caseById, figureFrom } from './figures';
import { level, price } from './helpers';
import { SETUPS } from './meta';

export const TOOL_GROUPS: { id: ToolGroup; title: string; hint: string }[] = [
  { id: 'draw', title: 'ตีเส้นและโซน', hint: 'ใช้บ่อยที่สุด เริ่มจากกลุ่มนี้' },
  { id: 'plan', title: 'วัดและวางแผนไม้', hint: 'ก่อนกดออเดอร์จริง' },
  { id: 'helper', title: 'ตัวช่วย', hint: 'ทำให้ตีแม่นและไม่ต้องเฝ้าจอ' },
];

/** ข้อมูลของเคสที่ใช้เป็นฉากสาธิต: ดึงแท่งเทียน, annotation และขั้นของเคส */
function scene(caseId: string, stepIndex: number) {
  const study = caseById(caseId);
  const step = study.steps[stepIndex];
  const base = generate(study.spec);
  const candles = (): Candle[] => aggregate(base, factorBetween(study.spec.baseTF, step.view));
  const candleAt = (bar: number) => candles()[toView(bar, factorBetween(study.spec.baseTF, step.view))];
  const pick = <T extends Annotation>(id: string) => {
    const found = study.annotations.find((a) => a.id === id);
    if (!found) throw new Error(`${caseId} has no annotation ${id}`);
    return found as T;
  };
  return { study, step, base, candles, candleAt, pick };
}

// ---------------------------------------------------------------- ฉากสาธิต

function rectangleDemo(): ToolDemo {
  const { study, step, pick } = scene('sr-bounce-win', 1);
  // ไม่ใส่ป้ายบนกราฟ เพราะอยู่ตรงจุดคลิกแรกพอดี (คำอธิบายสีบอกอยู่แล้ว)
  const zone: ZoneAnnotation = { ...pick<ZoneAnnotation>('zone'), caption: '' };
  const dots: ZoneAnnotation = { ...zone, id: 'dots', dotsOnly: true };
  return {
    spec: study.spec,
    annotations: [dots, zone],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    intro: { text: 'หาจุดกลับตัวที่ระดับใกล้กันให้ได้ 2 ครั้งก่อน (จุดกลม) แล้วค่อยเลือก Rectangle', show: ['dots'] },
    clicks: [
      { bar: zone.touches![0], price: zone.top, show: ['dots'], text: `คลิกมุมแรก: ตรงจุดแตะแรก ที่ขอบเนื้อต่ำสุดของแท่งที่แตะ (${price(zone.top)})` },
      { bar: step.revealTo, price: zone.bottom, show: ['zone'], text: `เลื่อนเมาส์ไปขวาถึงแท่งล่าสุด แล้วคลิกที่ระดับไส้ต่ำสุด (${price(zone.bottom)})` },
    ],
    done: 'ได้โซนแนวรับแล้ว เปิดตั้งค่าแล้วติ๊ก Extend right ให้โซนยาวต่อไปทางขวา (ถ้าเป็นแนวต้าน กลับด้าน: ขอบเนื้อสูงสุด กับไส้สูงสุด)',
  };
}

function horizontalDemo(): ToolDemo {
  const { study, step, base, candleAt } = scene('sr-bounce-win', 1);
  const bar = 744; // ยอดล่าสุดก่อนราคาย่อ ซึ่งเคสนี้ใช้เป็นเป้า TP
  const line = level('level', step.view, base, study.spec.baseTF, bar, 'high', 'liquidity');
  line.caption = 'เป้า TP';
  return {
    spec: study.spec,
    annotations: [line],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    intro: { text: 'หายอดหรือก้นที่อยากจำไว้ ในภาพนี้คือยอดล่าสุดก่อนราคาย่อลงมา', show: [] },
    clicks: [{ bar, price: candleAt(bar).h, snap: 'high', show: ['level'], text: `คลิกครั้งเดียวที่ปลายไส้ของยอด (${price(candleAt(bar).h)})` }],
    done: 'ได้ Horizontal ray เส้นเริ่มจากยอดแล้วยาวไปทางขวา ถ้าใช้ Horizontal line เส้นจะยาวทั้งสองฝั่ง',
  };
}

function trendParts() {
  const parts = scene('trendline-pullback-loss', 1);
  // สาธิตเฉพาะตอนลาก ยังไม่ถึงจุดแตะครั้งที่ 3
  const line: TrendlineAnnotation = { ...parts.pick<TrendlineAnnotation>('line'), touches: undefined };
  return { ...parts, line };
}

function trendDemo(): ToolDemo {
  const { study, step, line } = trendParts();
  return {
    spec: study.spec,
    annotations: [line],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    intro: { text: 'ขาขึ้น: หาก้นสองจุดที่ยกขึ้น แล้วเลือก Trend line', show: [] },
    clicks: [
      { bar: line.a.bar, price: line.a.price, snap: 'low', show: [], text: `คลิกปลายไส้ของก้นแรก (${price(line.a.price)})` },
      { bar: line.b.bar, price: line.b.price, snap: 'low', show: ['line'], text: `เลื่อนไปที่ก้นที่สองซึ่งสูงกว่า แล้วคลิกที่ปลายไส้ (${price(line.b.price)})` },
    ],
    done: 'ได้เส้นแล้ว แต่ 2 จุดแค่ "วาดได้" ต้องรอราคากลับมาแตะครั้งที่ 3 จึงใช้เป็นเหตุผลเข้า (ขาลงลากผ่านยอดที่ต่ำลง)',
  };
}

function channelDemo(): ToolDemo {
  const { study, step, line, candles } = trendParts();
  const view = candles();
  const factor = factorBetween(study.spec.baseTF, step.view);
  const between = swingPoints(view).highs.filter((i) => i > toView(line.a.bar, factor) && i < toView(line.b.bar, factor));
  if (!between.length) throw new Error('channel demo needs a swing high between the two lows');
  const top = between.reduce((best, i) => (view[i].h > view[best].h ? i : best));
  const channel: ChannelAnnotation = { id: 'channel', tf: step.view, kind: 'channel', side: 'low', a: line.a, b: line.b, c: { bar: top * factor, price: view[top].h } };
  return {
    spec: study.spec,
    annotations: [line, channel],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    intro: { text: 'ใช้จุดเดียวกับเทรนด์ไลน์ แล้วเพิ่มอีกหนึ่งจุดที่ยอดฝั่งตรงข้าม', show: [] },
    clicks: [
      { bar: line.a.bar, price: line.a.price, snap: 'low', show: [], text: 'คลิกที่ 1: ปลายไส้ของก้นแรก' },
      { bar: line.b.bar, price: line.b.price, snap: 'low', show: ['line'], text: 'คลิกที่ 2: ปลายไส้ของก้นที่สอง ได้เส้นฐานของช่อง' },
      { bar: channel.c.bar, price: channel.c.price, snap: 'high', show: ['channel'], text: `คลิกที่ 3: ปลายไส้ของยอดที่อยู่ระหว่างสองก้น (${price(channel.c.price)}) เพื่อกำหนดความกว้าง` },
    ],
    done: 'เส้นประคือเส้นขนานฝั่งตรงข้าม ใช้ดูว่าราคาน่าจะวิ่งถึงแถวไหน ไม่ใช่จุดที่ราคาต้องกลับตัว',
  };
}

function fibDemo(): ToolDemo {
  const { study, step, pick } = scene('fib-golden-zone-win', 1);
  const fib = pick<FibAnnotation>('fib');
  return {
    spec: study.spec,
    annotations: [fib],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    intro: { text: 'หา "ขา" ที่ใหญ่และชัด ภาพนี้คือขาขึ้นล่าสุดจากก้นถึงยอด', show: [] },
    clicks: [
      { bar: fib.start.bar, price: fib.start.price, snap: 'low', show: [], text: `คลิกที่ 1: ปลายไส้ของต้นขา คือก้น (${price(fib.start.price)})` },
      { bar: fib.end.bar, price: fib.end.price, snap: 'high', badge: 'right', show: ['fib'], text: `คลิกที่ 2: ปลายไส้ของปลายขา คือยอด (${price(fib.end.price)})` },
    ],
    done: 'ตรวจว่า 0% อยู่ที่ปลายขา (บน) และ 100% อยู่ที่ต้นขา (ล่าง) ถ้ากลับกันให้ติ๊ก Reverse แล้วเฝ้าดูแถว 50–61.8%',
  };
}

function positionDemo(): ToolDemo {
  const { study, step, pick } = scene('ema-pullback-win', 3);
  const position = pick<PositionAnnotation>('position');
  const ratio = Math.abs(position.tp - position.entry) / Math.abs(position.entry - position.sl);
  const bar = position.triggerBar;
  return {
    spec: study.spec,
    annotations: [{ ...pick<CandleAnnotation>('confirm'), caption: '' }, position],
    view: step.view,
    role: 'entry',
    revealTo: step.revealTo,
    window: 40,
    intro: { text: 'แท่งยืนยันปิดแล้ว (ในกรอบเส้นประ) จึงเริ่มวางแผน เลือก Long position', show: ['confirm'] },
    clicks: [
      { bar, price: position.entry, snap: 'close', show: ['confirm'], text: `คลิกที่ราคาปิดของแท่งยืนยัน = Entry ${price(position.entry)} กล่องจะโผล่พร้อมค่าเริ่มต้น` },
      { bar, price: position.sl, show: ['confirm'], text: `ลากจุดจับล่างลงไปที่ SL ${price(position.sl)} (เลยจุดต่ำสุดของการย่อ บวก buffer)` },
      { bar, price: position.tp, show: ['confirm', 'position'], text: `ลากจุดจับบนขึ้นไปที่ TP ${price(position.tp)} (ยอดก่อนหน้า)` },
    ],
    done: `อ่าน Risk/Reward ratio บนกล่อง ภาพนี้ได้ราว 1:${ratio.toFixed(1)} ซึ่งถึงเกณฑ์ 1:2 ถ้าต่ำกว่า 2 = ไม่เข้า (ฝั่ง sell ใช้ Short position: SL อยู่บน TP อยู่ล่าง)`,
  };
}

function measureDemo(): ToolDemo {
  const { study, step, pick } = scene('fib-golden-zone-win', 1);
  const leg = pick<FibAnnotation>('fib');
  return {
    spec: study.spec,
    annotations: [],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    ruler: true,
    intro: { text: 'อยากรู้ว่าขานี้ยาวกี่ดอลลาร์ ให้กด Shift ค้างไว้', show: [] },
    clicks: [
      { bar: leg.start.bar, price: leg.start.price, snap: 'low', show: [], text: 'คลิกจุดเริ่ม: ปลายไส้ของก้น' },
      { bar: leg.end.bar, price: leg.end.price, snap: 'high', show: [], text: 'คลิกจุดจบ: ปลายไส้ของยอด' },
    ],
    done: 'ตัวเลขบอกระยะราคา เปอร์เซ็นต์ และจำนวนแท่ง คลิกบนกราฟอีกครั้งเพื่อลบ',
  };
}

function magnetDemo(): ToolDemo {
  const { study, step, candleAt, pick } = scene('sr-bounce-win', 1);
  const touch = pick<ZoneAnnotation>('zone').touches![1];
  const low = candleAt(touch).l;
  return {
    spec: study.spec,
    annotations: [],
    view: step.view,
    role: 'zone',
    revealTo: step.revealTo,
    intro: { text: 'อยากวางจุดที่ปลายไส้ของก้นล่าสุดให้ตรงเป๊ะ', show: [] },
    clicks: [
      { bar: touch, price: low + 6, show: [], text: 'ปิดแม่เหล็ก: คลิกด้วยตาเปล่า มักคลาดจากปลายไส้ (จุดที่ 1 สูงไป)' },
      { bar: touch, price: low, snap: 'low', show: [], text: `เปิดแม่เหล็ก: คลิกใกล้ ๆ จุดจะดูดเข้าปลายไส้พอดี (${price(low)})` },
    ],
    done: 'เปิดแม่เหล็กไว้ตอนตีโซน เทรนด์ไลน์ และ Fib เส้นจะตรงกับราคาจริงของแท่ง',
  };
}

// ---------------------------------------------------------------- เครื่องมือ

const EMA_CODE = `//@version=6
indicator("EMA 20 50 200", overlay=true)
plot(ta.ema(close, 20), "EMA 20", color=color.aqua)
plot(ta.ema(close, 50), "EMA 50", color=color.yellow)
plot(ta.ema(close, 200), "EMA 200", color=color.purple)`;

const doc = (path: string) => `https://www.tradingview.com/support/solutions/${path}/`;

export const TOOLS: Tool[] = [
  {
    id: 'rectangle',
    name: 'สี่เหลี่ยม (ตีโซน)',
    tvName: 'Rectangle',
    group: 'draw',
    summary: 'ตีโซนแนวรับแนวต้าน, Supply / Demand, Order Block, FVG และกรอบไซด์เวย์',
    where: 'แถบเครื่องมือด้านซ้าย → กลุ่มรูปทรง (Geometric shapes) → Rectangle',
    shortcut: 'Alt + Shift + R',
    how: [
      'หาจุดกลับตัวให้เจอก่อน แล้วเลือก Rectangle',
      'คลิกมุมแรกของโซน ตรงจุดแตะแรก',
      'เลื่อนเมาส์ไปทางขวาจนถึงอีกขอบ แล้วคลิกมุมที่สอง',
      'ดับเบิลคลิกที่กรอบเพื่อเปิดตั้งค่า → ติ๊ก **Extend right**',
    ],
    settings: [
      '**Extend right**: โซนยาวต่อไปทางขวา ไม่ต้องลากใหม่ทุกวัน',
      '**Background**: ใช้สีจาง ๆ จะได้เห็นแท่งเทียนข้างใน',
      '**Visibility**: เลือกว่าให้โซนโชว์บน TF ไหนบ้าง',
    ],
    mistakes: [
      'โซนสูงเกิน 1×[[atr|ATR]] จนอะไรก็อยู่ในโซน ให้ซูมลง TF เล็กกว่า',
      'ตีทุกยอดทุกก้น ให้ตีเฉพาะที่ใกล้ราคาและเด่น ไม่เกิน 2–3 โซนต่อฝั่ง',
      'ตีจากจุดกลับตัวครั้งเดียว',
    ],
    demo: rectangleDemo(),
    setups: ['sr-bounce', 'break-retest', 'range', 'supply-demand', 'smc-bos-continuation', 'smc-sweep-choch'],
    lessons: ['support-resistance', 'smc'],
    doc: doc('43000516984-rectangle-drawing-tool'),
  },
  {
    id: 'horizontal-line',
    name: 'เส้นแนวนอน (มาร์กระดับราคา)',
    tvName: 'Horizontal line / Horizontal ray',
    group: 'draw',
    summary: 'มาร์กยอดและก้นสำคัญ เช่น เป้า TP, neckline หรือ [[liquidity|liquidity]]',
    where: 'แถบเครื่องมือด้านซ้าย → กลุ่มเส้นเทรนด์ (Trend tools) → Horizontal line หรือ Horizontal ray',
    shortcut: 'Alt + H (Horizontal line)',
    how: [
      'เลือกแบบเส้น: **Horizontal line** ยาวทั้งสองฝั่ง, **Horizontal ray** เริ่มจากจุดที่คลิกไปทางขวา',
      'คลิกครั้งเดียวที่ปลายไส้ของยอดหรือก้น',
      'ทางลัด: ชี้เมาส์ที่ระดับนั้นแล้วกด Alt + H',
    ],
    settings: ['**Price label**: โชว์ราคาที่แกนขวา', '**Text**: เขียนชื่อกำกับ เช่น "ยอด D1" จะได้ไม่งง', 'ใช้สีหรือเส้นประให้ต่างจากโซน'],
    mistakes: ['มาร์กที่ราคาปิดแทนปลายไส้', 'ลากเส้นเต็มจอจนมองแท่งเทียนไม่ออก เก็บเฉพาะเส้นที่ยังใช้'],
    demo: horizontalDemo(),
    setups: ['break-retest', 'range', 'reversal-patterns', 'smc-sweep-choch'],
    lessons: ['structure', 'smc'],
    doc: doc('43000518121-horizontal-ray-drawing-tool'),
  },
  {
    id: 'trend-line',
    name: 'เทรนด์ไลน์',
    tvName: 'Trend line',
    group: 'draw',
    summary: 'ลากผ่านก้นที่ยกขึ้น (ขาขึ้น) หรือยอดที่ต่ำลง (ขาลง) เพื่อรู้ว่าจะรอราคาที่ไหน',
    where: 'แถบเครื่องมือด้านซ้าย → กลุ่มเส้นเทรนด์ (Trend tools) → Trendline',
    shortcut: 'Alt + T',
    how: [
      'เลือก Trendline (หรือกด Alt + T)',
      'คลิกปลายไส้ของจุดกลับตัวจุดที่ 1',
      'เลื่อนเมาส์ไปที่ปลายไส้ของจุดที่ 2 แล้วคลิก',
      'รอจุดที่ 3 แตะเส้นและมีแท่งยืนยัน จึงใช้เป็นเหตุผลเข้า',
    ],
    settings: [
      'ถ้าเส้นหยุดที่จุดที่ 2 ให้หาตัวเลือกยืดเส้น (Extend) ในหน้าตั้งค่า',
      'ไอคอนนาฬิกาบนแถบเล็กของเส้น: ตั้งแจ้งเตือนเมื่อราคาแตะเส้น',
      '**Visibility**: เลือก TF ที่ให้เส้นแสดง',
    ],
    mistakes: ['ลากผ่าเนื้อแท่งให้เส้นดูพอดี (ห้ามฝืน)', 'มีแค่ 2 จุดแล้วเข้าไม้เลย', 'ใช้เส้นที่ชันมาก ยิ่งชันยิ่งอ่อน'],
    demo: trendDemo(),
    setups: ['trendline-pullback'],
    lessons: ['trendline'],
    doc: doc('43000518095-trendline-drawing-tool'),
  },
  {
    id: 'parallel-channel',
    name: 'ช่องคู่ขนาน',
    tvName: 'Parallel channel',
    group: 'draw',
    summary: 'เทรนด์ไลน์บวกเส้นขนานฝั่งตรงข้าม ใช้ดูว่าราคาน่าจะวิ่งถึงไหน',
    where: 'แถบเครื่องมือด้านซ้าย → กลุ่มช่องราคา (Channels) → Parallel channel',
    how: [
      'เลือก Parallel channel',
      'คลิกที่ 1 และ 2 เหมือนลากเทรนด์ไลน์ผ่านก้นสองจุด',
      'เลื่อนเมาส์ไปที่ยอดฝั่งตรงข้าม แล้วคลิกที่ 3 เพื่อกำหนดความกว้าง',
    ],
    settings: ['**Extend Right Line**: ให้ช่องยาวต่อไปทางขวา', '**Background**: ใช้สีพื้นจาง ๆ'],
    mistakes: ['ลากเส้นฐานก่อนจะมีจุดกลับตัวชัดสองจุด', 'คิดว่าราคาต้องหยุดที่เส้นขนานเสมอ'],
    demo: channelDemo(),
    setups: ['trendline-pullback'],
    lessons: ['trendline'],
    doc: doc('43000518117-parallel-channel-drawing-tool'),
  },
  {
    id: 'fib',
    name: 'Fibonacci',
    tvName: 'Fib retracement',
    group: 'draw',
    summary: 'ดูว่าราคาย่อมาถึงแถว 50–61.8% ของขาล่าสุดหรือยัง',
    where: 'แถบเครื่องมือด้านซ้าย → กลุ่ม Fibonacci and Gann → Fib retracement',
    shortcut: 'Alt + F',
    how: [
      'หาขาที่ใหญ่และชัด',
      'คลิกที่ 1: ปลายไส้ของ**ต้นขา** (ขาขึ้น = ก้น, ขาลง = ยอด)',
      'คลิกที่ 2: ปลายไส้ของ**ปลายขา**',
      'ตรวจว่าเลข **0** อยู่ที่ปลายขา และ **1** อยู่ที่ต้นขา ถ้ากลับกันให้ติ๊ก **Reverse**',
    ],
    settings: [
      'เปิดเฉพาะระดับ 0, 0.382, 0.5, 0.618, 0.786, 1 (ติ๊กออกทีละระดับได้)',
      '**Extend lines right**: ให้ระดับยาวต่อไปทางขวา',
      '**Reverse**: กลับด้านระดับ ใช้เมื่อเลข 0 กับ 1 สลับกัน',
    ],
    mistakes: ['ลากกลับทิศ (จากปลายขาไปต้นขา)', 'ใช้ราคาปิดแทนปลายไส้', 'เข้าเพราะแตะระดับ Fib อย่างเดียว ไม่มีอะไรซ้อน'],
    demo: fibDemo(),
    setups: ['fib-golden-zone', 'smc-bos-continuation'],
    lessons: ['fibonacci'],
    doc: doc('43000518158-fibonacci-retracement-drawing-tool'),
  },
  {
    id: 'position',
    name: 'วางแผนไม้และดู R:R',
    tvName: 'Long position / Short position',
    group: 'plan',
    summary: 'วาง Entry, SL, TP บนกราฟ แล้วดูว่า [[rr|R:R]] ถึง 1:2 ไหม ก่อนกดออเดอร์จริง',
    where: 'แถบเครื่องมือด้านซ้าย → กลุ่ม Forecasting and measurement → Long position (buy) หรือ Short position (sell)',
    how: [
      'รอแท่งยืนยันปิดก่อน',
      'เลือก Long position แล้วคลิกที่ราคาปิดของแท่งยืนยัน กล่องจะโผล่พร้อม SL และ TP ค่าเริ่มต้น',
      'ลากจุดจับฝั่ง SL ไปเลยจุดยกเลิก บวก buffer และ spread',
      'ลากจุดจับฝั่ง TP ไปที่ยอดหรือก้นถัดไป',
      'อ่าน **Risk/Reward ratio** ถ้าต่ำกว่า 2 = ไม่เข้า',
    ],
    settings: [
      '**Account size**: ทุนในบัญชี',
      '**Risk**: ใส่เป็น % (เว็บนี้แนะนำ 1%) หรือเป็นจำนวนเงิน',
      '**Lot size**: ทองส่วนใหญ่ 1 lot = 100 ออนซ์ เช็กกับโบรกเกอร์ของคุณก่อนเชื่อตัวเลข Qty',
      'Qty บนกล่องอาจไม่ใช่หน่วย lot ของโบรกเกอร์ คิดทวนเอง: lot ทอง = เงินที่ยอมเสีย ÷ (ระยะ SL เป็น $ × 100) แล้ว**ปัดลง**',
    ],
    mistakes: ['ขยับ TP ให้ไกลเพื่อให้ R:R สวย ทั้งที่ไม่มีระดับราคารองรับ', 'ขยับ SL ให้ชิดเพื่อให้ได้ lot ใหญ่ขึ้น', 'ลืมบวก spread ในระยะ SL'],
    demo: positionDemo(),
    setups: SETUPS.map((s): SetupId => s.id),
    lessons: ['risk'],
    doc: doc('43000475660-how-to-use-long-and-short-position-drawing-tools'),
  },
  {
    id: 'measure',
    name: 'ไม้บรรทัดวัดระยะ',
    tvName: 'Measure',
    group: 'plan',
    summary: 'วัดระยะเป็น $ และ % เช่น ระยะ SL หรือความสูงของกรอบ',
    where: 'แถบเครื่องมือด้านซ้าย → ไอคอนไม้บรรทัด (Measure)',
    shortcut: 'Shift + คลิก',
    how: ['กด **Shift** ค้างแล้วคลิกจุดเริ่ม', 'คลิกจุดจบ จะเห็นระยะราคา เปอร์เซ็นต์ และจำนวนแท่ง', 'คลิกบนกราฟอีกครั้งเพื่อลบ'],
    settings: [
      'อยากให้ตัวเลขค้างบนกราฟ ใช้ **Price range** ในกลุ่ม Forecasting and measurement แทน',
      'วัดความสูงของกรอบหรือ pattern เพื่อฉายเป็นเป้า TP ของท่าเบรกและท่ากลับตัว',
    ],
    mistakes: ['พูดระยะของทองเป็น pip โดยไม่เช็กว่าโบรกเกอร์นิยามยังไง เว็บนี้ใช้ "ระยะ $"'],
    demo: measureDemo(),
    setups: ['break-retest', 'reversal-patterns'],
    lessons: ['risk'],
    doc: doc('43000537228-how-to-use-measure-tool-quickly'),
  },
  {
    id: 'magnet',
    name: 'แม่เหล็ก (จิ้มให้ตรงปลายไส้)',
    tvName: 'Magnet mode',
    group: 'helper',
    summary: 'ให้จุดที่คลิกดูดเข้าราคาเปิด สูง ต่ำ หรือปิดของแท่ง จะได้ตีตรงปลายไส้พอดี',
    where: 'แถบเครื่องมือด้านซ้าย → ไอคอนแม่เหล็ก',
    shortcut: 'กด Ctrl ค้าง (Mac: ⌘) เพื่อเปิด/ปิดชั่วคราว',
    how: [
      'กดไอคอนแม่เหล็กให้ติด',
      'เลือก **Strong** (ดูดเข้าราคาของแท่งเสมอ) หรือ **Weak** (ดูดเฉพาะตอนเข้าใกล้)',
      'วาดตามปกติ จุดจะกระโดดไปที่ราคาของแท่งให้',
    ],
    mistakes: ['เปิดแม่เหล็กค้างแล้วงงว่าทำไมวางเส้นตรงกลางแท่งไม่ได้'],
    demo: magnetDemo(),
    setups: ['sr-bounce', 'trendline-pullback', 'fib-golden-zone'],
    lessons: ['support-resistance'],
    doc: 'https://in.tradingview.com/support/solutions/43000722509-magnet-mode/',
  },
  {
    id: 'ema',
    name: 'เส้น EMA 20 / 50 / 200',
    tvName: 'Indicators → Moving Average Exponential',
    group: 'helper',
    summary: 'ดูว่าเทรนด์เรียงตัวไหม และราคาย่อถึงโซน 20–50 หรือยัง',
    where: 'แถบด้านบน → ปุ่ม Indicators',
    shortcut: '/ (เปิดหน้าค้น Indicators)',
    how: [
      'กด **Indicators** แล้วพิมพ์ Moving Average Exponential',
      'เพิ่มทีละเส้น แล้วเปิดตั้งค่าใส่ **Length** = 20, 50 และ 200',
      'เปลี่ยนสีให้ต่างกัน (เว็บนี้: 20 ฟ้า, 50 เหลือง, 200 ม่วง)',
      'แพ็กเกจฟรีใส่ได้ไม่ครบ 3 ตัว ให้ใช้โค้ดด้านล่างแทน',
    ],
    settings: [
      '**Length** = จำนวนแท่งที่เอามาเฉลี่ย',
      'แพ็กเกจฟรีใส่ indicator ได้ 2 ตัวต่อกราฟ (ข้อมูล ณ พ.ย. 2026 อาจเปลี่ยน)',
    ],
    mistakes: ['เข้าไม้เพราะราคาแตะเส้นอย่างเดียว ต้องรอแท่งยืนยัน', 'ใช้ตอนเส้นพันกัน ซึ่งแปลว่าไม่มีเทรนด์'],
    code: {
      title: 'รวม 3 เส้นเป็น indicator ตัวเดียว',
      intro: 'เปิด **Pine Editor** ลบโค้ดเดิม วางโค้ดนี้ แล้วกด **Add to chart** จะนับเป็น indicator ตัวเดียว',
      body: EMA_CODE,
    },
    figure: figureFrom('ema-pullback-win', 1, 'EMA 20 อยู่เหนือ 50 และ 50 อยู่เหนือ 200 = เรียงตัวแบบขาขึ้น'),
    setups: ['ema-pullback'],
    lessons: [],
  },
  {
    id: 'alert',
    name: 'ตั้งแจ้งเตือน',
    tvName: 'Alert',
    group: 'helper',
    summary: 'ให้ TradingView เตือนเมื่อราคาถึงโซน ไม่ต้องนั่งเฝ้าจอ',
    where: 'คลิกขวาที่เส้นหรือโซน หรือกดไอคอนนาฬิกาบนแถบเล็กของเครื่องมือ',
    how: [
      'วาดโซนหรือเส้นให้เสร็จก่อน',
      'คลิกขวาที่มัน แล้วเลือกเพิ่มแจ้งเตือน (Add alert)',
      'เลือกเงื่อนไข เช่น Crossing (ราคาตัดผ่าน) และช่องทางที่จะให้เตือน',
      'กด **Create**',
    ],
    settings: ['จำนวนแจ้งเตือนที่ตั้งได้ขึ้นกับแพ็กเกจ', 'ถ้าย้ายหรือแก้เส้น ให้เช็กว่าแจ้งเตือนยังตรงกับระดับที่ต้องการ'],
    mistakes: ['ได้ยินเตือนแล้วเข้าเลย ราคาถึงโซนยังไม่ใช่สัญญาณเข้า'],
    setups: ['sr-bounce', 'break-retest', 'range'],
    lessons: ['psychology'],
    doc: doc('43000520149'),
  },
  {
    id: 'manage',
    name: 'จัดการเส้นไม่ให้รก',
    tvName: 'Lock / Hide / Remove / Object tree',
    group: 'helper',
    summary: 'ล็อก ซ่อน ลบ และเลือกว่าเส้นไหนโชว์บน TF ไหน',
    where: 'ปุ่มด้านล่างของแถบเครื่องมือซ้าย และแผง Object tree ด้านขวา',
    shortcut: 'Ctrl + Z ย้อนสิ่งที่เพิ่งทำ (Mac: ⌘ + Z)',
    how: [
      '**Lock all drawings**: กันเผลอลากเส้นหลุดตำแหน่ง',
      '**Hide**: ซ่อนชั่วคราวเพื่อดูกราฟเปล่า',
      '**Remove**: ลบสิ่งที่วาด indicator หรือทั้งสองอย่าง',
      '**Keep drawing**: วาดหลายอันต่อกันโดยไม่ต้องเลือกเครื่องมือใหม่',
      '**Visibility** ในตั้งค่าของเส้น: เลือกว่าให้โชว์บน TF ไหน',
      '**Object tree**: รายการสิ่งที่วาดไว้ทั้งหมด จัดการทีละอันได้',
      '**Text**: พิมพ์เหตุผลไว้บนกราฟ เอาไว้ทบทวน',
    ],
    mistakes: ['กด Remove โดยไม่ดูว่าจะลบอะไรบ้าง', 'เก็บเส้นเก่าไว้เต็มกราฟจนไม่รู้ว่าเส้นไหนยังใช้'],
    setups: [],
    lessons: ['timeframes'],
    doc: 'https://in.tradingview.com/support/solutions/43000703396',
  },
  {
    id: 'timeframe-replay',
    name: 'เปลี่ยน TF และ Replay',
    tvName: 'Interval / Bar Replay',
    group: 'helper',
    summary: 'สลับ TF ให้เร็ว และย้อนกราฟมาฝึกแบบไม่เห็นอนาคต',
    where: 'แถบด้านบน: ช่องเลือก TF และปุ่ม Replay',
    shortcut: 'พิมพ์ตัวเลข เช่น 15 แล้วกด Enter',
    how: [
      'พิมพ์ 5, 15, 60, 240 หรือ 1D แล้วกด Enter เพื่อเปลี่ยน TF',
      'กด **Replay** แล้วคลิกบนกราฟตรงจุดที่อยากย้อนไปเริ่ม',
      'เดินกราฟทีละแท่ง และตัดสินใจก่อนเห็นแท่งถัดไป',
      'จดว่าตัดสินใจอะไร เพราะอะไร แล้วค่อยเดินต่อ',
    ],
    settings: ['ความสามารถของ Replay บางอย่าง เช่น TF ที่ย้อนได้ ขึ้นกับแพ็กเกจที่ใช้'],
    mistakes: ['เลือกช่วงที่เคยดูแล้ว จึงรู้อยู่แล้วว่าราคาจะไปทางไหน', 'ลืมออกจาก Replay แล้วคิดว่าเป็นราคาปัจจุบัน'],
    setups: [],
    lessons: ['timeframes'],
  },
];

export const findTool = (id: string) => TOOLS.find((t) => t.id === id);

/** ลำดับใช้เครื่องมือหนึ่งรอบ ตั้งแต่เปิดกราฟจนวางแผนไม้ */
export const WORKFLOW: { tool: ToolId; text: string }[] = [
  { tool: 'timeframe-replay', text: 'เปิด XAUUSD เปลี่ยนเป็น **{bias}** แล้วดูทิศ (ยอดและก้นยกขึ้นหรือต่ำลง)' },
  { tool: 'rectangle', text: 'เปลี่ยนเป็น **{zone}** ตีโซนด้วย Rectangle' },
  { tool: 'alert', text: 'ตั้งแจ้งเตือนที่ขอบโซน แล้วปิดจอไปได้' },
  { tool: 'timeframe-replay', text: 'ราคาถึงโซน เปลี่ยนเป็น **{entry}** แล้วรอแท่งยืนยัน**ปิด**' },
  { tool: 'position', text: 'วาง Long / Short position เช็กว่า R:R ถึง 1:2 และคิด lot' },
];

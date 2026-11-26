/** "เจอกราฟแบบนี้ต้องทำอะไร" — 13 สถานการณ์ตาม PLAN.md หัวข้อ 8 */
import { aggregate, closeBarOf, toView } from '@/lib/chart/aggregate';
import { firstCloseBeyond } from '@/lib/chart/detect';
import { generate } from '@/lib/chart/generate';
import { factorBetween } from '@/lib/chart/timeframe';
import type { ZoneAnnotation } from '@/lib/chart/types';
import type { FigureData, SetupId } from '@/lib/content-types';
import { STYLES } from '@/lib/styles';
import { caseById, figureFrom } from './figures';

export type Market = 'up' | 'down' | 'range' | 'messy';

export interface Sketch {
  /** จุด [x, y] ในกรอบ 100 × 60 (y มาก = ราคาต่ำ) */
  line: [number, number][];
  /** แถบโซน [y, สูง] */
  zones?: [number, number][];
  /** เส้นระดับ y */
  level?: number;
}

export interface Situation {
  id: string;
  markets: Market[];
  title: string;
  hint: string;
  sketch: Sketch;
  draw: string[];
  wait: string;
  plan: string;
  dont: string;
  setups: SetupId[];
  figure: FigureData;
}

export const MARKETS: { id: Market; title: string; hint: string; sketch: Sketch }[] = [
  { id: 'up', title: 'ขาขึ้น', hint: 'ยอดและก้นยกขึ้น', sketch: { line: [[0, 52], [15, 36], [25, 44], [45, 24], [55, 32], [75, 12], [85, 20], [100, 6]] } },
  { id: 'down', title: 'ขาลง', hint: 'ยอดและก้นต่ำลง', sketch: { line: [[0, 8], [15, 24], [25, 16], [45, 36], [55, 28], [75, 48], [85, 40], [100, 54]] } },
  { id: 'range', title: 'ไซด์เวย์', hint: 'เด้งขึ้นลงในกรอบเดิม', sketch: { line: [[0, 44], [15, 15], [30, 45], [45, 15], [60, 45], [75, 15], [90, 45], [100, 30]], zones: [[10, 8], [42, 8]] } },
  { id: 'messy', title: 'มั่ว / ไม่ชัด', hint: 'แกว่งไม่มีรูปแบบ หรือกำลังมีข่าว', sketch: { line: [[0, 30], [10, 20], [20, 38], [28, 25], [36, 34], [47, 12], [55, 46], [66, 28], [75, 36], [85, 18], [100, 33]] } },
];

const flip = (s: Sketch): Sketch => ({
  line: s.line.map(([x, y]) => [x, 60 - y]),
  zones: s.zones?.map(([y, h]) => [60 - y - h, h]),
  level: s.level === undefined ? undefined : 60 - s.level,
});

/** แท่ง base ที่ราคาไปไกลสุดก่อนย่อกลับ (ฝั่งตามเทรนด์ของเคส) */
function extremeBefore(id: string): number {
  const study = caseById(id);
  const base = generate(study.spec);
  const long = study.side === 'long';
  let best = study.decisionBar - 80;
  for (let i = best; i <= study.decisionBar; i++) {
    if (long ? base[i].h > base[best].h : base[i].l < base[best].l) best = i;
  }
  return best;
}

/** แท่ง base ที่ปิดแท่ง TF โซนซึ่งเบรกโซนของเคส */
function breakClose(id: string): number {
  const study = caseById(id);
  const zone = study.annotations.find((a): a is ZoneAnnotation => a.kind === 'zone')!;
  const factor = factorBetween(study.spec.baseTF, STYLES[study.style].zone);
  const view = aggregate(generate(study.spec), factor);
  const long = study.side === 'long';
  const index = firstCloseBeyond(view, long ? zone.top : zone.bottom, toView(Math.max(...zone.touches!), factor) + 1, long ? 'up' : 'down');
  return closeBarOf(index, factor);
}

const S01: Sketch = { line: [[0, 56], [18, 44], [28, 50], [45, 36], [56, 42], [100, 4]], zones: [[40, 6]] };
const S02: Sketch = { line: [[0, 52], [25, 22], [40, 34], [62, 8], [92, 33]], zones: [[32, 8]] };
const S03: Sketch = { line: [[0, 52], [20, 30], [32, 38], [55, 10], [66, 22], [92, 52]], level: 38 };

export const SITUATIONS: Situation[] = [
  {
    id: 's01',
    markets: ['up'],
    title: 'ราคาพุ่งขึ้นแรง ห่างจากโซน',
    hint: 'วิ่งไปไกลแล้ว อยากตามเข้า',
    sketch: S01,
    draw: ['มาร์กยอดล่าสุด', 'ตีโซนต้นขา: แนวที่เพิ่งเบรก, Demand หรือ Order Block', 'ลาก Fib ของขาล่าสุด ดูแถว 50–61.8%'],
    wait: 'รอราคาย่อกลับมาที่โซน',
    plan: 'ยังไม่มีแผนออเดอร์จนกว่าราคาจะกลับมา',
    dont: 'ไล่ซื้อที่ราคาสูง (SL ไกล R:R แย่)',
    setups: ['sr-bounce', 'fib-golden-zone', 'smc-bos-continuation'],
    figure: figureFrom('break-retest-win', 1, 'เบรกแล้วพุ่งห่างออกไป: โซนข้างล่างคือที่รอ', { show: ['zone'], revealTo: extremeBefore('break-retest-win') }),
  },
  {
    id: 's02',
    markets: ['up'],
    title: 'ราคาย่อลงมาถึงโซน',
    hint: 'ถึงจุดที่รอแล้ว',
    sketch: S02,
    draw: ['โซนแนวรับ / Demand / OB ที่ราคาแตะ', 'เทรนด์ไลน์หรือ EMA ที่ซ้อนอยู่', 'ยอดเดิมไว้เป็นเป้า TP'],
    wait: 'แท่งยืนยันฝั่งซื้อ "ปิด" บน TF จุดเข้า',
    plan: 'SL ใต้โซน + buffer · TP ยอดเดิม · R:R ≥ 1:2',
    dont: 'sell สวน หรือ buy ก่อนแท่งปิด',
    setups: ['sr-bounce', 'trendline-pullback', 'ema-pullback', 'fib-golden-zone', 'smc-bos-continuation'],
    figure: figureFrom('sr-bounce-win', 2, 'ราคาย่อถึงแนวรับ: ถึงเวลารอสัญญาณ'),
  },
  {
    id: 's03',
    markets: ['up'],
    title: 'ปิดหลุดก้นที่ยกขึ้น (HL)',
    hint: 'โครงสร้างขาขึ้นเพิ่งเสีย',
    sketch: S03,
    draw: ['ระดับ HL ที่ถูกปิดหลุด (CHoCH)', 'โซนที่ยอดใหม่อาจเกิด (LH)'],
    wait: 'หยุด buy แล้วรอยอดต่ำลง (LH) และ BOS ลง',
    plan: 'ยังไม่เข้าจนกว่าโครงสร้างใหม่จะชัด',
    dont: 'ช้อนซื้อเพราะ "ลงมาเยอะแล้ว"',
    setups: ['smc-bos-continuation', 'reversal-patterns'],
    figure: figureFrom('smc-sweep-choch-win', 3, 'โครงสร้างขาขึ้นบน TF เข้าถูกปิดหลุด (CHoCH)', { show: ['choch'] }),
  },
  {
    id: 's04',
    markets: ['down'],
    title: 'ราคาดิ่งแรง ห่างจากโซน',
    hint: 'ลงไปไกลแล้ว อยากตามขาย',
    sketch: flip(S01),
    draw: ['มาร์กก้นล่าสุด', 'ตีโซนต้นขา: แนวที่เพิ่งหลุด, Supply หรือ Order Block', 'ลาก Fib ของขาล่าสุด ดูแถว 50–61.8%'],
    wait: 'รอราคาเด้งกลับมาที่โซน',
    plan: 'ยังไม่มีแผนออเดอร์จนกว่าราคาจะกลับมา',
    dont: 'ไล่ขายที่ราคาต่ำ',
    setups: ['sr-bounce', 'fib-golden-zone', 'smc-bos-continuation'],
    figure: figureFrom('break-retest-loss', 1, 'หลุดแนวแล้วดิ่งห่างออกไป: โซนด้านบนคือที่รอ', { show: ['zone'], revealTo: extremeBefore('break-retest-loss') }),
  },
  {
    id: 's05',
    markets: ['down'],
    title: 'ราคาเด้งขึ้นมาถึงโซน',
    hint: 'ถึงจุดที่รอแล้ว',
    sketch: flip(S02),
    draw: ['โซนแนวต้าน / Supply / OB ที่ราคาแตะ', 'เทรนด์ไลน์หรือ EMA ที่ซ้อนอยู่', 'ก้นเดิมไว้เป็นเป้า TP'],
    wait: 'แท่งยืนยันฝั่งขาย "ปิด" บน TF จุดเข้า',
    plan: 'SL เหนือโซน + buffer · TP ก้นเดิม · R:R ≥ 1:2',
    dont: 'buy สวน หรือ sell ก่อนแท่งปิด',
    setups: ['sr-bounce', 'trendline-pullback', 'ema-pullback', 'fib-golden-zone', 'smc-bos-continuation'],
    figure: figureFrom('sr-bounce-loss', 2, 'ราคาเด้งถึงแนวต้าน: รอสัญญาณฝั่งขาย (เคสนี้สุดท้ายแพ้ ให้ดูต่อในเคส)'),
  },
  {
    id: 's06',
    markets: ['down'],
    title: 'ปิดเหนือยอดที่ต่ำลง (LH)',
    hint: 'โครงสร้างขาลงเพิ่งเสีย',
    sketch: flip(S03),
    draw: ['ระดับ LH ที่ถูกปิดทะลุ (CHoCH)', 'โซนที่ก้นใหม่อาจเกิด (HL)'],
    wait: 'หยุด sell แล้วรอก้นยกขึ้น (HL) และ BOS ขึ้น',
    plan: 'ยังไม่เข้าจนกว่าโครงสร้างใหม่จะชัด',
    dont: 'รีบ sell ต่อเพราะยังคิดว่าเป็นขาลง',
    setups: ['smc-bos-continuation', 'reversal-patterns'],
    figure: figureFrom('smc-sweep-choch-loss', 3, 'โครงสร้างขาลงบน TF เข้าถูกปิดทะลุ (CHoCH)', { show: ['choch'] }),
  },
  {
    id: 's07',
    markets: ['range'],
    title: 'ราคาชนขอบบนของกรอบ',
    hint: 'อยู่ที่แนวต้านของกรอบ',
    sketch: { line: [[0, 44], [18, 15], [36, 45], [54, 15], [72, 45], [96, 14]], zones: [[10, 8], [42, 8]] },
    draw: ['ขอบบนและขอบล่างเป็นโซน', 'เส้นกลาง 50% ของกรอบ'],
    wait: 'แท่งปฏิเสธ → sell',
    plan: 'SL เหนือกรอบ · TP ขอบล่าง',
    dont: 'buy เพราะคิดว่าเดี๋ยวก็เบรก',
    setups: ['range', 'sr-bounce'],
    figure: figureFrom('range-win', 2, 'ราคามาถึงขอบบนของกรอบ'),
  },
  {
    id: 's08',
    markets: ['range'],
    title: 'ราคาชนขอบล่างของกรอบ',
    hint: 'อยู่ที่แนวรับของกรอบ',
    sketch: { line: [[0, 15], [18, 45], [36, 15], [54, 45], [72, 15], [96, 46]], zones: [[10, 8], [42, 8]] },
    draw: ['ขอบบนและขอบล่างเป็นโซน', 'เส้นกลาง 50% ของกรอบ'],
    wait: 'แท่งปฏิเสธ → buy',
    plan: 'SL ใต้กรอบ · TP ขอบบน',
    dont: 'sell เพราะคิดว่าเดี๋ยวก็หลุด',
    setups: ['range', 'sr-bounce'],
    figure: figureFrom('range-loss', 2, 'ราคามาถึงขอบล่างของกรอบ (เคสนี้สุดท้ายกรอบแตก)'),
  },
  {
    id: 's09',
    markets: ['range'],
    title: 'ราคาอยู่กลางกรอบ',
    hint: 'ไม่ใกล้ขอบไหนเลย',
    sketch: { line: [[0, 44], [18, 15], [36, 45], [54, 15], [72, 45], [88, 28], [100, 31]], zones: [[10, 8], [42, 8]] },
    draw: ['ขอบกรอบทั้งสองฝั่ง'],
    wait: 'ไม่ทำอะไร ตั้งแจ้งเตือนราคาที่ขอบ แล้วไปทำอย่างอื่น',
    plan: 'ไม่มีออเดอร์',
    dont: 'เข้าไม้เพราะเห็นแท่งสวย',
    setups: [],
    figure: figureFrom('range-skip', 3, 'กลางกรอบ: มีแท่งปฏิเสธก็ยังไม่ใช่จุดเข้า'),
  },
  {
    id: 's10',
    markets: ['range'],
    title: 'แท่งเพิ่งปิดทะลุกรอบ / แนว',
    hint: 'ราคาเพิ่งออกจากกรอบ',
    sketch: { line: [[0, 45], [20, 22], [35, 45], [55, 22], [70, 42], [100, 6]], zones: [[18, 8]] },
    draw: ['โซนที่เพิ่งถูกเบรก (เปลี่ยนบทบาทแล้ว)', 'ความสูงของกรอบเดิม ไว้คิดเป้า'],
    wait: 'รอราคากลับมาทดสอบ (retest) แล้วได้แท่งยืนยัน',
    plan: 'SL อีกฝั่งของโซน · TP swing ถัดไปหรือความสูงกรอบ',
    dont: 'ไล่ตามแท่งเบรก',
    setups: ['break-retest'],
    figure: figureFrom('break-retest-loss', 1, 'แท่งปิดหลุดแนวรับ (เคสนี้สุดท้ายเป็นเบรกหลอก)', { show: ['zone'], revealTo: breakClose('break-retest-loss') }),
  },
  {
    id: 's11',
    markets: ['up', 'down', 'range'],
    title: 'ไส้ยาวกวาด High / Low แล้วดึงกลับ',
    hint: 'ทะลุไปแป๊บเดียวแล้วปิดกลับ',
    sketch: { line: [[0, 18], [20, 42], [35, 28], [55, 40], [64, 56], [70, 36], [100, 18]], level: 43 },
    draw: ['ระดับ liquidity ที่ถูกกวาด', 'แท่ง sweep', 'ระดับที่ต้องปิดเลยจึงเป็น CHoCH บน TF เข้า'],
    wait: 'รอ CHoCH บน TF จุดเข้า แล้วรอย่อกลับเข้า FVG / OB',
    plan: 'SL เลยปลาย sweep · TP liquidity ฝั่งตรงข้าม',
    dont: 'เข้าทันทีที่เห็นไส้',
    setups: ['smc-sweep-choch'],
    figure: figureFrom('smc-sweep-choch-skip', 2, 'ไส้กวาดใต้ก้นเดิมแล้วปิดกลับ — ยังต้องรอ CHoCH'),
  },
  {
    id: 's12',
    markets: ['up', 'down'],
    title: 'สองยอด / สองก้น หรือ Head & Shoulders',
    hint: 'รูปแบบกลับตัวที่โซนของ TF ใหญ่',
    sketch: { line: [[0, 56], [28, 12], [44, 32], [60, 13], [80, 40], [100, 50]], level: 32 },
    draw: ['จุดของรูปแบบ (ยอด/ก้น หรือไหล่–หัว–ไหล่)', 'neckline'],
    wait: 'แท่งปิดทะลุ neckline แล้วย่อทดสอบ',
    plan: 'SL เลยจุดสุดของการทดสอบ · TP ความสูงรูปแบบ',
    dont: 'เดาว่าจะกลับตัวก่อน neckline แตก',
    setups: ['reversal-patterns'],
    figure: figureFrom('reversal-patterns-loss', 1, 'ไหล่–หัว–ไหล่ กับ neckline'),
  },
  {
    id: 's13',
    markets: ['messy'],
    title: 'โครงสร้างมั่ว หรือมีข่าวแรงใน 30 นาที',
    hint: 'อ่านไม่ออกว่าทิศไหน',
    sketch: MARKETS[3].sketch,
    draw: ['ไม่ต้องตีอะไร'],
    wait: 'อยู่เฉย ๆ รอให้ตลาดมีรูปทรง หรือรอข่าวผ่านไปแล้ว spread กลับปกติ',
    plan: 'ไม่มีออเดอร์',
    dont: 'เข้าไม้เพราะอยากมีอะไรทำ',
    setups: [],
    figure: figureFrom('ema-pullback-skip', 1, 'เส้นค่าเฉลี่ยพันกัน ไม่มีทิศให้ตาม'),
  },
];

export const findSituation = (id: string) => SITUATIONS.find((s) => s.id === id);
export const situationsFor = (market: Market) => SITUATIONS.filter((s) => s.markets.includes(market));

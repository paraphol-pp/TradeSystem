/** รายชื่อบทเรียนและท่า (ใช้ในเมนู ค้นหา และหน้ารวม) ไม่มีข้อมูลกราฟ */
import type { CommonChecklistId, LessonId, SetupId } from '@/lib/content-types';

export interface LessonMeta {
  id: LessonId;
  title: string;
  short: string;
  /** มีเนื้อหาแล้ว */
  ready: boolean;
}

export const LESSONS: LessonMeta[] = [
  { id: 'basics', title: 'พื้นฐานก่อนเทรด', short: 'ทองคำ/Forex, buy/sell, lot, spread, leverage, บัญชี demo', ready: true },
  { id: 'candles', title: 'แท่งเทียน', short: 'อ่าน OHLC, pin bar, engulfing, inside bar', ready: true },
  { id: 'structure', title: 'โครงสร้างตลาด', short: 'HH / HL / LH / LL ขาขึ้น ขาลง ไซด์เวย์', ready: true },
  { id: 'timeframes', title: 'Time Frame และ Top-down', short: 'ดูทิศ → หาโซน → หาจุดเข้า', ready: true },
  { id: 'support-resistance', title: 'แนวรับแนวต้าน', short: 'ตีโซนยังไง ตีตรงไหน ใช้ตอนไหน', ready: true },
  { id: 'trendline', title: 'เทรนด์ไลน์และ Channel', short: 'ลากเส้นแนวโน้มให้ถูก', ready: true },
  { id: 'fibonacci', title: 'Fibonacci', short: 'ลากจากไหนไปไหน และใช้ระดับใด', ready: true },
  { id: 'risk', title: 'บริหารความเสี่ยง', short: 'R, R:R, ขนาดไม้, ห้ามขยับ SL หนี', ready: true },
  { id: 'sessions-news', title: 'ช่วงเวลาและข่าว', short: 'ตลาดลอนดอน/นิวยอร์ก และข่าวแรง', ready: true },
  { id: 'psychology', title: 'จิตวิทยาและวินัย', short: 'FOMO, เอาคืน, overtrade', ready: true },
  { id: 'smc', title: 'SMC พื้นฐาน', short: 'BOS, CHoCH, Liquidity, OB, FVG', ready: true },
];

export interface SetupMeta {
  id: SetupId;
  name: string;
  level: 1 | 2 | 3;
  short: string;
  ready: boolean;
}

export const SETUPS: SetupMeta[] = [
  { id: 'sr-bounce', name: 'เด้งแนวรับ / แนวต้าน', level: 1, short: 'รอราคาถึงโซน แล้วเข้าตามแท่งยืนยัน', ready: true },
  { id: 'break-retest', name: 'เบรกแล้วย่อทดสอบ', level: 1, short: 'ปิดทะลุแนว แล้วรอกลับมาแตะ', ready: true },
  { id: 'trendline-pullback', name: 'ย่อแตะเทรนด์ไลน์', level: 2, short: 'เข้าตามเทรนด์ที่จุดแตะครั้งที่ 3', ready: true },
  { id: 'range', name: 'เล่นในกรอบ', level: 2, short: 'ซื้อขอบล่าง ขายขอบบน', ready: true },
  { id: 'supply-demand', name: 'Supply & Demand', level: 2, short: 'โซนต้นขาที่ราคาออกแรง', ready: true },
  { id: 'fib-golden-zone', name: 'Fibonacci Golden Zone', level: 2, short: 'รอย่อ 50–61.8% ที่มีเหตุผลซ้อน', ready: true },
  { id: 'ema-pullback', name: 'EMA Pullback', level: 2, short: 'ย่อเข้า EMA 20–50 ในเทรนด์', ready: true },
  { id: 'reversal-patterns', name: 'Double Top / Head & Shoulders', level: 2, short: 'รอเบรก neckline ก่อนกลับตัว', ready: true },
  { id: 'smc-bos-continuation', name: 'SMC ตามเทรนด์ (BOS)', level: 3, short: 'กลับเข้า OB/FVG ในโซน discount', ready: true },
  { id: 'smc-sweep-choch', name: 'SMC กวาดสภาพคล่อง (CHoCH)', level: 3, short: 'sweep → CHoCH → FVG/OB', ready: true },
];

export const findLesson = (id: string) => LESSONS.find((l) => l.id === id);
export const findSetup = (id: string) => SETUPS.find((s) => s.id === id);

export const LEVEL_LABEL: Record<SetupMeta['level'], string> = { 1: 'เริ่มต้น', 2: 'กลาง', 3: 'ยาก' };

export const CHECKLIST_LABEL: Record<CommonChecklistId, string> = {
  'bias-clear': 'ทิศ TF ใหญ่ชัด',
  'at-zone': 'ราคาอยู่ที่โซนสำคัญ',
  confirm: 'แท่งยืนยันปิดแล้ว',
  'sl-logic': 'SL อยู่หลังจุดที่ "ถ้าไปถึง = คิดผิด"',
  rr: 'R:R อย่างน้อย 1:2',
  size: 'คิดขนาดไม้แล้ว',
  news: 'ไม่มีข่าวแรงใน 30 นาที',
  'daily-limit': 'ยังไม่ชนลิมิตแพ้ของวัน',
  emotion: 'ไม่ได้เข้าเพราะ FOMO / อยากเอาคืน',
};

export const VERDICT_LABEL = { win: 'ชนะ', loss: 'แพ้', 'no-trade': 'ไม่ควรเข้า' } as const;

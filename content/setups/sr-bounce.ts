/** ท่า: เด้งแนวรับ/แนวต้าน — กราฟประกอบใช้ข้อมูลเดียวกับเคสชนะ */
import type { Setup } from '@/lib/content-types';
import { SR_BOUNCE_CASES } from '../cases/sr-bounce';

const win = SR_BOUNCE_CASES[0];

/** ภาพนิ่งจากขั้นที่ n ของเคสชนะ */
const fromStep = (n: number, caption: string, window = 90) => {
  const step = win.steps[n];
  return {
    spec: win.spec,
    annotations: win.annotations.filter((a) => step.show.includes(a.id)),
    view: step.view,
    role: (['bias', 'zone', 'entry', 'entry'] as const)[n],
    revealTo: step.revealTo,
    caption,
    window,
  };
};

export const SR_BOUNCE: Setup = {
  id: 'sr-bounce',
  summary: 'รอราคากลับมาที่โซน แล้วเข้าเมื่อมีแท่งยืนยันปิด',
  market: 'ใช้ได้ทั้งตลาดมีเทรนด์ (เด้งตามเทรนด์) และไซด์เวย์ — ห้ามเข้าสวนทิศของ {bias}',
  steps: [
    { title: 'ดูทิศบน {bias}', text: 'HH + HL = หา buy ที่แนวรับ · LH + LL = หา sell ที่แนวต้าน', figure: fromStep(0, 'ยอดและก้นยกขึ้น = ขาขึ้น', 60) },
    { title: 'ตีโซนบน {zone}', text: 'หา swing อย่างน้อย 2 จุดที่ระดับใกล้กัน แล้วตีเป็นโซนจากไส้ถึงขอบเนื้อ', figure: fromStep(1, 'โซนแนวรับจากการกลับตัว 2 ครั้ง') },
    { title: 'รอราคามาถึงโซน', text: 'ยังไม่เข้า ลงไปดู {entry} แล้วรอ', figure: fromStep(2, 'ราคาแตะโซนแล้ว แต่ยังไม่มีสัญญาณ', 40) },
    { title: 'แท่งยืนยันปิด → วางออเดอร์', text: 'เข้าที่ราคาปิดของแท่งยืนยัน พร้อม SL และ TP ตั้งแต่แรก', figure: fromStep(3, 'pin bar + กล่อง Entry / SL / TP', 40) },
  ],
  conditions: [
    { id: 'bias-clear', label: 'ทิศของ {bias} ไม่สวนกับไม้ที่จะเข้า' },
    { id: 'sr-bounce:zone', label: 'มีโซนที่ถูกแตะมาแล้วอย่างน้อย 2 ครั้ง และยังไม่ถูกปิดทะลุ' },
    { id: 'at-zone', label: 'ราคาอยู่ที่โซนตอนนี้' },
    { id: 'confirm', label: 'มีแท่งยืนยันบน {entry} ที่ปิดแล้ว: pin bar, engulfing หรือปิดเหนือ/ใต้ swing ล่าสุด' },
    { id: 'rr', label: 'R:R ถึง TP อย่างน้อย 1:2' },
  ],
  entry: 'ราคาปิดของแท่งยืนยันบน {entry}',
  sl: 'เลยไส้ต่ำสุดของโซนหรือของแท่งสัญญาณ (อันที่ต่ำกว่า) บวก buffer 0.2×ATR และ spread — ฝั่ง sell กลับด้าน',
  tp: 'swing high ก่อนหน้าบน {zone} (ฝั่ง sell: swing low ก่อนหน้า)',
  cancel: 'แท่ง {zone} ปิดทะลุโซน = แผนนี้จบ',
  mistakes: ['ตีเป็นเส้นเดียวแล้วโดนไส้แทงออก', 'ซื้อตอนแตะโดยไม่รอแท่งปิด', 'ใช้โซนที่ถูกแตะถี่ ๆ ติดกันจนอ่อนแรง', 'วาง SL ไว้ในโซน'],
  dos: ['วาง SL / TP ก่อนกดเข้า', 'ข้ามไม้ที่ R:R ไม่ถึง 1:2', 'ยอมรับว่าแพ้ได้ แม้ทำครบทุกข้อ'],
  donts: ['เข้าสวนทิศใหญ่เพราะ "ลงมาเยอะแล้ว"', 'เลื่อน SL ออกไปเมื่อราคาใกล้โดน', 'เข้าช่วงข่าวแรง'],
};

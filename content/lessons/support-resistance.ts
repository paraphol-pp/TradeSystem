/** บทเรียน: แนวรับแนวต้าน — ข้อความใช้ {bias} {zone} {entry} ให้เปลี่ยนตามสไตล์ */
import { generate } from '@/lib/chart/generate';
import type { ScenarioSpec } from '@/lib/chart/types';
import type { Lesson } from '@/lib/content-types';
import { price, srZone } from '../helpers';
import { WIN_SPEC } from '../cases/sr-bounce';

/** แนวต้านถูกเบรกแล้วกลายเป็นแนวรับ */
export const FLIP_SPEC: ScenarioSpec = {
  id: 'sr-flip',
  seed: 41,
  baseTF: 'M15',
  bars: 448,
  noise: 1.2,
  anchors: [
    { at: 0, price: 3940 },
    { at: 60, price: 3975 },
    { at: 96, price: 3955 },
    { at: 150, price: 4000 },
    { at: 190, price: 3975 },
    { at: 240, price: 3999 },
    { at: 285, price: 3978 },
    { at: 350, price: 4030 },
    { at: 390, price: 4000.5 },
    { at: 440, price: 4045 },
    { at: 447, price: 4042 },
  ],
  overrides: {
    147: { c: 3997 },
    151: { c: 3996.5 },
    239: { c: 3996.8 },
    243: { c: 3996 },
  },
};

const base = generate(WIN_SPEC);
const zone = srZone({ id: 'zone', tf: 'H1', base, baseTF: WIN_SPEC.baseTF, touches: [600, 696], role: 'support' });
const dots = { ...zone, id: 'dots', dotsOnly: true };

const flipBase = generate(FLIP_SPEC);
const resistance = srZone({ id: 'resistance', tf: 'H1', base: flipBase, baseTF: FLIP_SPEC.baseTF, touches: [150, 240], role: 'resistance' });
const flipped = srZone({ id: 'flipped', tf: 'H1', base: flipBase, baseTF: FLIP_SPEC.baseTF, touches: [150, 240], role: 'support', flipped: true });

export const SUPPORT_RESISTANCE: Lesson = {
  id: 'support-resistance',
  summary: 'แนวรับ/แนวต้านคือ "โซน" ที่ราคาเคยกลับตัวซ้ำ ใช้เป็นที่รอ ไม่ใช่ที่รีบเข้า',
  sections: [
    {
      id: 'what',
      title: 'มันคืออะไร',
      points: [
        '**แนวรับ (Support)** = โซนด้านล่างที่ราคาเคยลงมาแล้วเด้งขึ้น',
        '**แนวต้าน (Resistance)** = โซนด้านบนที่ราคาเคยขึ้นไปแล้วถูกกดลง',
        'ให้ตีเป็นแถบที่มีความสูง ไม่ใช่เส้นบางเส้นเดียว เพราะราคาแทบไม่เคยกลับตัวที่จุดเดิมเป๊ะ',
      ],
    },
    {
      id: 'find',
      title: 'หาจุดกลับตัว',
      intro: 'ตีบน TF {zone} โดยหา **swing** คือแท่งที่ไส้ต่ำกว่า (หรือสูงกว่า) 2 แท่งทั้งซ้ายและขวา',
      steps: [
        'เปิดกราฟ {zone} แล้วย่อให้เห็นประมาณ 80–150 แท่ง',
        'มองหาจุดที่ราคา "หักกลับ" ชัด ๆ',
        'เลือกระดับที่มี swing **อย่างน้อย 2 จุด** อยู่ใกล้กัน',
      ],
      figure: {
        spec: WIN_SPEC,
        annotations: [dots],
        view: 'H1',
        role: 'zone',
        revealTo: 760,
        caption: 'จุดกลม 2 จุดคือ swing low ที่ราคาหยุดลงที่ระดับใกล้กัน',
        window: 90,
      },
    },
    {
      id: 'draw',
      title: 'ลากขอบโซน',
      steps: [
        'แนวรับ: **ขอบล่าง = ปลายไส้ต่ำสุด** ของแท่งที่แตะ',
        'แนวรับ: **ขอบบน = ขอบเนื้อเทียนที่ต่ำสุด** ของแท่งที่แตะ',
        'แนวต้านกลับด้าน: ขอบบน = ไส้สูงสุด, ขอบล่าง = ขอบเนื้อที่สูงสุด',
        'ลากโซนยาวไปทางขวา เพื่อดูว่าราคาจะกลับมาไหม',
      ],
      figure: {
        spec: WIN_SPEC,
        annotations: [zone],
        view: 'H1',
        role: 'zone',
        revealTo: 760,
        caption: `โซนนี้คือ ${price(zone.bottom)}–${price(zone.top)}`,
        window: 90,
      },
      tip: 'ถ้าโซนสูงกว่า ATR (ความแกว่งเฉลี่ย 14 แท่ง) ของ TF นั้น แปลว่ากว้างไป ให้ซูมลง TF เล็กกว่าเพื่อตีให้แคบลง',
    },
    {
      id: 'flip',
      title: 'เบรกแล้วสลับบทบาท',
      intro: '**เบรก = แท่งปิด** เลยโซน ถ้าแค่ไส้แทงทะลุยังไม่นับ',
      points: [
        'แนวต้านที่ถูกปิดทะลุขึ้นไป มักกลายเป็นแนวรับเมื่อราคาย่อกลับมา',
        'แนวรับที่ถูกปิดทะลุลงมา มักกลายเป็นแนวต้าน',
      ],
      figure: {
        spec: FLIP_SPEC,
        annotations: [resistance],
        view: 'H1',
        role: 'zone',
        revealTo: 300,
        caption: 'ก่อนเบรก: เป็นแนวต้าน ราคาขึ้นมาแล้วถูกกดลง 2 ครั้ง',
        window: 80,
      },
      secondFigure: {
        spec: FLIP_SPEC,
        annotations: [flipped],
        view: 'H1',
        role: 'zone',
        revealTo: 447,
        caption: 'หลังแท่งปิดทะลุ: โซนเดิมกลายเป็นแนวรับ ราคาย่อกลับมาแตะแล้วไปต่อ',
        window: 100,
      },
    },
    {
      id: 'use',
      title: 'ใช้ยังไง',
      steps: [
        'ดูทิศบน {bias} ก่อน: ขาขึ้นให้หาซื้อที่แนวรับ ขาลงให้หาขายที่แนวต้าน',
        'รอราคามาถึงโซน ระหว่างทางไม่ต้องทำอะไร',
        'ลงไปดู {entry} รอ **แท่งยืนยันปิด** (pin bar, engulfing หรือปิดเหนือยอดล่าสุด)',
        'วาง SL เลยโซนออกไปเล็กน้อย และเข้าเฉพาะเมื่อ R:R ถึง 1:2',
      ],
      warn: 'ราคาแตะโซน ≠ สัญญาณเข้า โซนพังได้เสมอ',
    },
  ],
  dos: ['ตีเฉพาะโซนที่เด่นและใกล้ราคาตอนนี้ ฝั่งละไม่เกิน 2–3 โซน', 'ตีจาก TF {zone} ขึ้นไป แล้วค่อยลง TF {entry} เพื่อหาจุดเข้า', 'ลบโซนที่ถูกปิดทะลุและใช้ไม่ได้แล้ว'],
  donts: ['ตีเส้นเต็มจอจนทุกราคากลายเป็นแนว', 'รีบซื้อทันทีที่ราคาแตะแนวรับ', 'ขยับโซนตามราคาเพื่อให้ตัวเองยังดูถูก'],
};

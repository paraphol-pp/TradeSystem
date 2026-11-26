/** ด่านฝึกตีเส้น — เฉลยคำนวณจากข้อมูลและผ่านตัวตรวจเดียวกับเคส */
import { generate } from '@/lib/chart/generate';
import type { ScenarioSpec } from '@/lib/chart/types';
import type { PracticeDrill } from '@/lib/content-types';
import { srZone } from '../helpers';

const DRILL_SPEC: ScenarioSpec = {
  id: 'drill-support-1',
  seed: 53,
  baseTF: 'M15',
  bars: 400,
  noise: 1.3,
  anchors: [
    { at: 0, price: 4060 },
    { at: 50, price: 4095 },
    { at: 90, price: 4075 },
    { at: 150, price: 4120 },
    { at: 200, price: 4098 },
    { at: 250, price: 4128 },
    { at: 300, price: 4099 },
    { at: 350, price: 4136 },
    { at: 392, price: 4112 },
    { at: 399, price: 4115 },
  ],
  overrides: {
    199: { c: 4101.5 },
    203: { c: 4102 },
    299: { c: 4101.8 },
    303: { c: 4102.5 },
  },
};

const base = generate(DRILL_SPEC);

export const DRILLS: PracticeDrill[] = [
  {
    id: 'support-1',
    tool: 'zone',
    title: 'ตีแนวรับ',
    task: 'ลากโซนแนวรับที่คุณคิดว่าสำคัญที่สุดใต้ราคาตอนนี้ (ลากจากขอบหนึ่งไปอีกขอบ)',
    hint: 'หาจุดที่ราคาลงมาแล้วเด้งขึ้น 2 ครั้งที่ระดับใกล้กัน ขอบล่าง = ไส้ต่ำสุด ขอบบน = ขอบเนื้อต่ำสุด',
    spec: DRILL_SPEC,
    view: 'H1',
    askAt: 399,
    answer: srZone({ id: 'answer', tf: 'H1', base, baseTF: DRILL_SPEC.baseTF, touches: [200, 300], role: 'support', caption: 'เฉลย' }),
    explanation: 'ราคากลับตัวขึ้นจากบริเวณนี้ 2 ครั้ง จึงเป็นโซนที่น่ารอเมื่อราคาย่อกลับมาอีก',
    lessonHref: '/learn/support-resistance',
  },
];

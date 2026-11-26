/** เส้นทางเรียน (PLAN.md หัวข้อ 9) ไม่ล็อกหน้า ผู้ใช้ติ๊กผ่านเอง */
import type { LessonId, SetupId } from '@/lib/content-types';

export interface RoadmapStep {
  title: string;
  todo: string;
  done: string;
  lessons: LessonId[];
  setups: SetupId[];
  links: { href: string; label: string }[];
}

export const ROADMAP: RoadmapStep[] = [
  {
    title: 'รู้จักของ',
    todo: 'อ่านพื้นฐาน แท่งเทียน และบริหารความเสี่ยง',
    done: 'อ่านครบ 3 บท และบอกได้ว่าไม้หนึ่งจะเสียได้มากสุดกี่ดอลลาร์',
    lessons: ['basics', 'candles', 'risk'],
    setups: [],
    links: [],
  },
  { title: 'อ่านทิศ', todo: 'โครงสร้างตลาดและ Time Frame', done: 'เปิดกราฟแล้วบอก HH/HL หรือ LH/LL ได้', lessons: ['structure', 'timeframes'], setups: [], links: [] },
  { title: 'ตีโซน', todo: 'บทแนวรับแนวต้าน แล้วฝึกตี', done: 'ฝึกตีโซนผ่าน', lessons: ['support-resistance'], setups: [], links: [{ href: '/practice/support', label: 'ฝึกตีแนวรับ' }, { href: '/practice/resistance', label: 'ฝึกตีแนวต้าน' }] },
  { title: 'ท่าแรก', todo: 'เด้งแนวรับ/ต้าน และเบรกแล้วย่อทดสอบ', done: 'ดูครบ 6 เคส และตัดสินใจเองได้ถูก', lessons: [], setups: ['sr-bounce', 'break-retest'], links: [{ href: '/quiz', label: 'แบบทดสอบ' }] },
  { title: 'ลงสนาม demo', todo: 'ใช้ท่าเดียว พร้อมแผนและบันทึกทุกไม้', done: 'บันทึกอย่างน้อย 30 ไม้', lessons: ['sessions-news', 'psychology'], setups: [], links: [{ href: '/finder', label: 'เจอกราฟแบบนี้' }] },
  {
    title: 'ต่อยอด',
    todo: 'เพิ่มทีละท่า: เทรนด์ไลน์, Fibonacci, EMA, ไซด์เวย์, รูปแบบกลับตัว',
    done: 'เลือกท่าที่เหมาะกับตัวเอง',
    lessons: ['trendline', 'fibonacci'],
    setups: ['trendline-pullback', 'fib-golden-zone', 'ema-pullback', 'range', 'reversal-patterns'],
    links: [],
  },
  { title: 'SMC', todo: 'บท SMC, Supply & Demand และ SMC สองท่า', done: 'ทำหลังจบขั้นที่ 5', lessons: ['smc'], setups: ['supply-demand', 'smc-bos-continuation', 'smc-sweep-choch'], links: [] },
];

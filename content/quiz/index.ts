/** แบบทดสอบจากกราฟ — คำตอบทุกข้อถูกตรวจกับข้อมูลใน lib/content.test.ts */
import type { ZoneAnnotation } from '@/lib/chart/types';
import type { QuizQuestion } from '@/lib/content-types';
import { SR_BOUNCE_CASES, WIN_SPEC } from '../cases/sr-bounce';

const [win, , skip] = SR_BOUNCE_CASES;
const byId = <T extends { id: string }>(list: T[], id: string) => list.find((x) => x.id === id)!;
const winZone = byId(win.annotations, 'zone') as ZoneAnnotation;
const skipZone = byId(skip.annotations, 'zone') as ZoneAnnotation;

const candidate = (id: string, caption: string, bottom: number, top: number): ZoneAnnotation => ({
  id,
  tf: 'H1',
  kind: 'zone',
  role: 'support',
  from: 600,
  bottom,
  top,
  caption,
});

export const QUIZ: QuizQuestion[] = [
  {
    id: 'zone-pick-1',
    category: 'zones',
    prompt: 'ขาขึ้น ราคากำลังย่อลง โซน A, B, C อันไหนคือแนวรับที่ตีถูกต้อง?',
    spec: WIN_SPEC,
    annotations: [
      candidate('a', 'A', 4015, 4019),
      candidate('b', 'B', winZone.bottom, winZone.top),
      candidate('c', 'C', 4006, 4010),
      { ...winZone, id: 'answer' },
    ],
    view: 'H1',
    askAt: 760,
    shownAtAsk: ['a', 'b', 'c'],
    shownAtReveal: ['answer'],
    revealTo: 839,
    choices: [
      { id: 'a', label: 'โซน A', annotationId: 'a' },
      { id: 'b', label: 'โซน B', annotationId: 'b' },
      { id: 'c', label: 'โซน C', annotationId: 'c' },
    ],
    answer: 'b',
    explanation: 'โซน B มี swing low 2 จุดกลับตัวขึ้นอยู่ข้างใน ส่วน A อยู่แถวยอดที่ราคาถูกกดลง (ไม่ใช่แนวรับจากการเด้ง) และ C ราคาแค่วิ่งผ่าน',
    lessonHref: '/learn/support-resistance',
  },
  {
    id: 'candle-1',
    category: 'candles',
    prompt: 'ราคาย่อมาที่แนวรับ แท่งล่าสุดที่เพิ่งปิดคือรูปแบบไหน?',
    spec: WIN_SPEC,
    annotations: [winZone, byId(win.annotations, 'pin')],
    view: 'M15',
    askAt: 778,
    shownAtAsk: ['zone'],
    shownAtReveal: ['pin'],
    revealTo: 839,
    choices: [
      { id: 'pin', label: 'Bullish pin bar' },
      { id: 'engulfing', label: 'Bullish engulfing' },
      { id: 'inside', label: 'Inside bar' },
    ],
    answer: 'pin',
    explanation: 'ไส้ล่างยาวกว่าเนื้อ 2 เท่าขึ้นไป และยาวเกิน 60% ของทั้งแท่ง = แรงขายดันลงไปแล้วถูกซื้อกลับ',
    lessonHref: '/learn/support-resistance',
  },
  {
    id: 'decision-1',
    category: 'decision',
    prompt: 'ราคาเพิ่งแตะแนวรับ ตอนนี้คุณควรทำอะไร?',
    spec: skip.spec,
    annotations: [skipZone],
    view: 'M5',
    askAt: 497,
    shownAtAsk: ['zone'],
    shownAtReveal: ['zone'],
    revealTo: skip.spec.bars - 1,
    choices: [
      { id: 'enter', label: 'เข้า buy เลย' },
      { id: 'wait', label: 'รอแท่งยืนยัน' },
      { id: 'skip', label: 'ยกเลิกแผน โซนพังแล้ว' },
    ],
    answer: 'wait',
    explanation: 'โซนยังไม่ถูกปิดทะลุ แต่ยังไม่มีแท่งยืนยัน จึงต้องรอ — ในกราฟนี้สุดท้ายโซนพัง ใครรีบซื้อจะโดน SL',
    lessonHref: '/setups/sr-bounce',
  },
];

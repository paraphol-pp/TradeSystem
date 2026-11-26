import type { Annotation, ScenarioSpec, Side, TF } from './chart/types';
import type { Style } from './styles';

export type SetupId =
  | 'sr-bounce'
  | 'break-retest'
  | 'trendline-pullback'
  | 'range'
  | 'supply-demand'
  | 'fib-golden-zone'
  | 'ema-pullback'
  | 'reversal-patterns'
  | 'smc-bos-continuation'
  | 'smc-sweep-choch';

export type LessonId =
  | 'basics'
  | 'candles'
  | 'structure'
  | 'timeframes'
  | 'support-resistance'
  | 'trendline'
  | 'fibonacci'
  | 'risk'
  | 'sessions-news'
  | 'psychology'
  | 'smc';

/** ข้อร่วมของทุกท่า */
export type CommonChecklistId =
  | 'bias-clear'
  | 'at-zone'
  | 'confirm'
  | 'sl-logic'
  | 'rr'
  | 'size'
  | 'news'
  | 'daily-limit'
  | 'emotion';

/** ข้อร่วม หรือเงื่อนไขเฉพาะท่า เช่น 'break-retest:close' */
export type ChecklistItemId = CommonChecklistId | `${SetupId}:${string}`;

export interface Step {
  title: string;
  text: string;
  /** TF ที่ขั้นนี้ให้ดู */
  view: TF;
  /** เปิดข้อมูลถึงแท่ง base นี้ (รวม) */
  revealTo: number;
  /** id ของ annotation ที่แสดง */
  show: string[];
  /** จำนวนแท่งสูงสุดบนจอ (ซูมเข้าเพื่อดูแท่งยืนยัน) */
  window?: number;
}

export type Verdict = 'win' | 'loss' | 'no-trade';

export interface CaseStudy {
  id: string;
  setupId: SetupId;
  style: Style;
  side: Side;
  title: string;
  summary: string;
  spec: ScenarioSpec;
  annotations: Annotation[];
  steps: Step[];
  verdict: Verdict;
  /** แท่ง base ที่ต้องตัดสินใจ (= แท่งยืนยันในเคสที่เข้าไม้) */
  decisionBar: number;
  missing?: ChecklistItemId[];
  takeaway: string;
}

/** กราฟประกอบบทเรียน/ท่า: ภาพนิ่งหนึ่งภาพ */
export interface FigureData {
  spec: ScenarioSpec;
  annotations: Annotation[];
  view: TF;
  /** บทบาทของ TF: ป้ายจะเปลี่ยนชื่อ TF ตามสไตล์ที่ผู้ใช้เลือก */
  role?: 'bias' | 'zone' | 'entry';
  revealTo: number;
  caption: string;
  /** จำนวนแท่งที่แสดงบนจอกว้าง */
  window?: number;
}

export interface LessonSection {
  id: string;
  title: string;
  intro?: string;
  steps?: string[];
  points?: string[];
  figure?: FigureData;
  secondFigure?: FigureData;
  /** ส่วนประกอบสดที่ฝังในบท */
  widget?: 'sessions';
  tip?: string;
  warn?: string;
}

export interface Lesson {
  id: LessonId;
  summary: string;
  sections: LessonSection[];
  dos: string[];
  donts: string[];
}

export interface SetupStep {
  title: string;
  text: string;
  figure: FigureData;
}

export interface Setup {
  id: SetupId;
  summary: string;
  market: string;
  steps: SetupStep[];
  /** เงื่อนไขเข้า (ใช้เป็นรายการเช็กลิสต์ในภายหลัง) */
  conditions: { id: ChecklistItemId; label: string }[];
  entry: string;
  sl: string;
  tp: string;
  cancel: string;
  mistakes: string[];
  dos: string[];
  donts: string[];
}

export type ToolId =
  | 'rectangle'
  | 'horizontal-line'
  | 'trend-line'
  | 'parallel-channel'
  | 'fib'
  | 'position'
  | 'measure'
  | 'magnet'
  | 'ema'
  | 'alert'
  | 'manage'
  | 'timeframe-replay';

export type ToolGroup = 'draw' | 'plan' | 'helper';

export interface ClickStep {
  text: string;
  /** แท่ง base ที่คลิก */
  bar: number;
  price: number;
  /** annotation ที่เห็นหลังคลิกนี้ */
  show: string[];
  /** จุดคลิกต้องตรงค่านี้ของแท่งบน TF ที่ดู (test ตรวจ) */
  snap?: 'high' | 'low' | 'close';
  badge?: 'right';
}

/** สาธิตการใช้เครื่องมือทีละคลิก */
export interface ToolDemo {
  spec: ScenarioSpec;
  annotations: Annotation[];
  view: TF;
  role: 'bias' | 'zone' | 'entry';
  revealTo: number;
  window?: number;
  intro: { text: string; show: string[] };
  clicks: ClickStep[];
  /** แสดงไม้บรรทัดจากคลิกแรกถึงคลิกที่สอง */
  ruler?: boolean;
  /** ข้อความเมื่อคลิกครบ */
  done: string;
}

export interface Tool {
  id: ToolId;
  name: string;
  /** ชื่อในเมนู TradingView */
  tvName: string;
  group: ToolGroup;
  summary: string;
  where: string;
  shortcut?: string;
  how: string[];
  settings?: string[];
  mistakes: string[];
  demo?: ToolDemo;
  figure?: FigureData;
  /** โค้ดให้ก็อปไปวาง (Pine Script) */
  code?: { title: string; intro: string; body: string };
  setups: SetupId[];
  lessons: LessonId[];
  /** หน้าช่วยเหลือทางการของ TradingView */
  doc?: string;
}

export type Decision = 'enter' | 'wait' | 'skip';

export type QuizCategory = 'trend' | 'structure' | 'zones' | 'candles' | 'decision';

export interface QuizChoice {
  id: string;
  label: string;
  /** annotation ที่เป็นของตัวเลือกนี้ (แสดงตั้งแต่ตอนถาม) */
  annotationId?: string;
}

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  prompt: string;
  spec: ScenarioSpec;
  annotations: Annotation[];
  view: TF;
  askAt: number;
  /** แสดงตั้งแต่ตอนถาม */
  shownAtAsk: string[];
  /** แสดงเพิ่มตอนเฉลย */
  shownAtReveal: string[];
  revealTo: number;
  choices: QuizChoice[];
  answer: string;
  explanation: string;
  lessonHref: string;
}

export interface PracticeDrill {
  id: string;
  tool: 'zone';
  title: string;
  task: string;
  hint: string;
  spec: ScenarioSpec;
  view: TF;
  askAt: number;
  /** เฉลย (ต้องผ่านตัวตรวจ) */
  answer: Annotation;
  explanation: string;
  lessonHref: string;
}

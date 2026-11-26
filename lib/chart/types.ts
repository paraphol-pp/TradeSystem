/**
 * ชนิดข้อมูลของกราฟ
 * ตำแหน่งทุกตัว (bar, from, atBar ...) เป็น index ของแท่ง "base" (TF เล็กสุดของเคส)
 * `tf` บอกว่า annotation นั้นแสดงและถูกตรวจบน TF ไหน
 */
export type TF = 'M5' | 'M15' | 'H1' | 'H4' | 'D1' | 'W1';
export type Dir = 'up' | 'down';
export type Side = 'long' | 'short';

export interface Candle {
  o: number;
  h: number;
  l: number;
  c: number;
}

export interface Anchor {
  at: number;
  price: number;
}

export interface ScenarioSpec {
  id: string;
  seed: number;
  baseTF: TF;
  bars: number;
  /** จุดหักเหที่ต้องแม่นเป๊ะ: เรียงตาม at, ตัวแรก at = 0, ตัวสุดท้าย at = bars - 1 */
  anchors: Anchor[];
  /** แท่งพิเศษ: ค่าที่ไม่ได้ระบุใช้ค่าที่สร้างขึ้น (open = close แท่งก่อนหน้า) */
  overrides?: Record<number, Partial<Candle>>;
  noise: number;
  /** กลับกราฟแนวตั้ง: ราคาใหม่ = mirror - ราคาเดิม (ใช้ทำฝั่ง sell จากโครงฝั่ง buy) */
  mirror?: number;
}

export interface Point {
  bar: number;
  price: number;
}

export type SwingLabel = 'HH' | 'HL' | 'LH' | 'LL';
export type ZoneRole = 'support' | 'resistance' | 'demand' | 'supply' | 'ob' | 'fvg';
export type CandlePattern = 'pin' | 'engulfing' | 'inside';

interface Base {
  id: string;
  tf: TF;
  /** ข้อความบนกราฟ ถ้าไม่ใส่จะใช้ชื่อมาตรฐาน */
  caption?: string;
}

export type SwingAnnotation = Base & { kind: 'swing'; label: SwingLabel; bar: number };

/** ป้ายชื่อบนจุดกลับตัว (ก้น 1, ไหล่ซ้าย ...) */
export type PivotAnnotation = Base & { kind: 'pivot'; side: 'high' | 'low'; bar: number; caption: string };

export type ZoneAnnotation = Base & {
  kind: 'zone';
  role: ZoneRole;
  from: number;
  to?: number;
  top: number;
  bottom: number;
  /** support/resistance: แท่ง base ของจุดสัมผัสที่ใช้ตีโซน */
  touches?: number[];
  /** แนวที่ถูกเบรกแล้วสลับบทบาท */
  flipped?: boolean;
  /** แสดงเฉพาะจุดสัมผัส ยังไม่ระบายโซน (ใช้สอนขั้น "หาจุดกลับตัว") */
  dotsOnly?: boolean;
  /** fvg / ob / demand / supply */
  dir?: Dir;
  /** ob: แท่งที่ปิดเบรกโครงสร้าง */
  breakBar?: number;
  /** demand/supply: ช่วงแท่ง base */
  baseRange?: [number, number];
  legIn?: number;
  legOutEnd?: number;
};

export type HLineAnnotation = Base & {
  kind: 'hline';
  role: 'liquidity' | 'neckline' | 'equilibrium';
  price: number;
  from: number;
  /** equilibrium: แท่งของ swing สองฝั่งของขา */
  range?: [number, number];
};

export type TrendlineAnnotation = Base & {
  kind: 'trendline';
  side: 'low' | 'high';
  a: Point;
  b: Point;
  /** แท่งที่แตะเส้นตั้งแต่ครั้งที่ 3 */
  touches?: number[];
};

/** เส้นฐาน a-b (แบบเทรนด์ไลน์) + เส้นขนานที่ผ่านจุด c ฝั่งตรงข้าม */
export type ChannelAnnotation = Base & { kind: 'channel'; side: 'low' | 'high'; a: Point; b: Point; c: Point };

export type BreakAnnotation = Base & { kind: 'break'; type: 'BOS' | 'CHoCH'; dir: Dir; level: number; fromBar: number; atBar: number };
export type SweepAnnotation = Base & { kind: 'sweep'; dir: Dir; level: number; fromBar: number; atBar: number };
export type FibAnnotation = Base & { kind: 'fib'; start: Point; end: Point };
export type EmaAnnotation = Base & { kind: 'ema'; period: 20 | 50 | 200 };
export type CandleAnnotation = Base & { kind: 'candle'; pattern: CandlePattern; side: Side; bar: number };
export type PositionAnnotation = Base & {
  kind: 'position';
  side: Side;
  triggerBar: number;
  entry: number;
  sl: number;
  tp: number;
  invalidation: number;
};

export type Annotation =
  | SwingAnnotation
  | PivotAnnotation
  | ZoneAnnotation
  | HLineAnnotation
  | TrendlineAnnotation
  | ChannelAnnotation
  | BreakAnnotation
  | SweepAnnotation
  | FibAnnotation
  | EmaAnnotation
  | CandleAnnotation
  | PositionAnnotation;

/**
 * เกณฑ์ตรวจสนามฝึก (PLAN.md หัวข้อ 10)
 * ตำแหน่งแท่งทุกตัวในไฟล์นี้เป็น index ของแท่งบน TF ที่ผู้ฝึกกำลังดู
 */
export interface ZoneShape {
  top: number;
  bottom: number;
}

export interface Spot {
  index: number;
  price: number;
}

export type Grade = 'pass' | 'near' | 'fail';

export interface Score {
  grade: Grade;
  messages: string[];
}

const EPS = 1e-9;
const worst = (...grades: Grade[]): Grade => (grades.includes('fail') ? 'fail' : grades.includes('near') ? 'near' : 'pass');
const done = (grade: Grade, messages: string[], good: string): Score => ({ grade, messages: messages.length ? messages : [good] });

/**
 * ผ่าน: จุดกลางต่างจากเฉลย <= 0.5×ATR และความสูง <= 2×max(ความสูงเฉลย, 0.5×ATR)
 * เกือบถูก: จุดกลางต่าง <= 1×ATR (ความสูงยังต้องไม่เกินเกณฑ์)
 */
export function scoreZone(user: ZoneShape, answer: ZoneShape, atr: number): Score {
  const mid = (z: ZoneShape) => (z.top + z.bottom) / 2;
  const height = (z: ZoneShape) => z.top - z.bottom;
  const offset = mid(user) - mid(answer);
  const maxHeight = 2 * Math.max(height(answer), 0.5 * atr);

  const tooWide = height(user) > maxHeight + EPS;
  const distance = Math.abs(offset);
  const grade: Grade = tooWide || distance > atr + EPS ? 'fail' : distance > 0.5 * atr + EPS ? 'near' : 'pass';

  const messages: string[] = [];
  if (tooWide) messages.push('โซนกว้างเกินไป — ตีเฉพาะช่วงตามวิธีวัด ไม่ต้องครอบทั้งแท่งยาว');
  if (distance > 0.5 * atr + EPS) messages.push(offset > 0 ? 'โซนอยู่สูงกว่าตำแหน่งจริง' : 'โซนอยู่ต่ำกว่าตำแหน่งจริง');
  return done(grade, messages, 'ตำแหน่งและความกว้างใช้ได้');
}

/** ขอบคลาดเกิน 0.25×ATR: บอกว่าขอบไหนยังไม่ตรง (ไม่เปลี่ยนคะแนน) */
export function edgeNotes(user: ZoneShape, answer: ZoneShape, atr: number, topName: string, bottomName: string): string[] {
  const notes: string[] = [];
  if (Math.abs(user.top - answer.top) > 0.25 * atr) notes.push(`ขอบบนยังไม่ตรง: ขอบบนคือ${topName}`);
  if (Math.abs(user.bottom - answer.bottom) > 0.25 * atr) notes.push(`ขอบล่างยังไม่ตรง: ขอบล่างคือ${bottomName}`);
  return notes;
}

/** เทรนด์ไลน์: ที่ทุกแท่งจุดสัมผัสของเฉลย เส้นของผู้ใช้ห่าง <= 0.5×ATR */
export function scoreLine(user: [Spot, Spot], answer: [Spot, Spot], touches: number[], atr: number): Score {
  const lineAt = ([a, b]: [Spot, Spot], i: number) => a.price + ((b.price - a.price) / (b.index - a.index)) * (i - a.index);
  if (user[0].index === user[1].index) return { grade: 'fail', messages: ['สองจุดต้องอยู่คนละแท่ง'] };
  const gap = Math.max(...[answer[0].index, answer[1].index, ...touches].map((i) => Math.abs(lineAt(user, i) - lineAt(answer, i))));
  const grade: Grade = gap <= 0.5 * atr + EPS ? 'pass' : gap <= atr + EPS ? 'near' : 'fail';
  return done(grade, grade === 'pass' ? [] : ['เส้นยังไม่ผ่านปลายไส้ของจุดกลับตัว ลากจากปลายไส้จุดที่ 1 ไปปลายไส้จุดที่ 2'], 'เส้นผ่านจุดกลับตัวถูกต้อง');
}

const endGrade = (user: Spot, answer: Spot, atr: number): Grade => {
  const bars = Math.abs(user.index - answer.index);
  const price = Math.abs(user.price - answer.price);
  if (bars <= 1 && price <= 0.25 * atr + EPS) return 'pass';
  return bars <= 3 && price <= 0.75 * atr + EPS ? 'near' : 'fail';
};

/** Fib: ปลายคลาด <= 1 แท่ง และ <= 0.25×ATR ทิศต้องถูก (คลิกต้นขาก่อน) */
export function scoreFib(user: [Spot, Spot], answer: [Spot, Spot], atr: number): Score {
  const reversed = endGrade(user[0], answer[1], atr) !== 'fail' && endGrade(user[1], answer[0], atr) !== 'fail';
  if (reversed) return { grade: 'fail', messages: ['ลาก Fib กลับหัว: ต้องคลิกต้นขาก่อน แล้วค่อยคลิกปลายขา'] };
  const start = endGrade(user[0], answer[0], atr);
  const end = endGrade(user[1], answer[1], atr);
  const messages: string[] = [];
  if (start !== 'pass') messages.push('จุดที่ 1 ยังไม่ตรงปลายไส้ของต้นขา');
  if (end !== 'pass') messages.push('จุดที่ 2 ยังไม่ตรงปลายไส้ของปลายขา');
  return done(worst(start, end), messages, 'ลากจากต้นขาถึงปลายขาถูกต้อง');
}

/** สองปลายของขา (ใช้หาเส้น 50%) คลิกอันไหนก่อนก็ได้ */
export function scoreEnds(user: [Spot, Spot], answer: [Spot, Spot], atr: number): Score {
  const sorted = (pair: [Spot, Spot]) => [...pair].sort((a, b) => a.price - b.price) as [Spot, Spot];
  const [u, a] = [sorted(user), sorted(answer)];
  const low = endGrade(u[0], a[0], atr);
  const high = endGrade(u[1], a[1], atr);
  const messages: string[] = [];
  if (low !== 'pass') messages.push('ปลายล่างของขายังไม่ตรง');
  if (high !== 'pass') messages.push('ปลายบนของขายังไม่ตรง');
  return done(worst(low, high), messages, 'วัดจากสองปลายของขาถูกต้อง');
}

/** BOS / CHoCH / sweep: คลิกที่ 1 = ปลายไส้ของระดับ, คลิกที่ 2 = แท่งที่เบรก/กวาด */
export function scoreBreak(user: [Spot, Spot], answer: { fromIndex: number; level: number; atIndex: number }, atr: number, kind: 'break' | 'sweep'): Score {
  const level = endGrade(user[0], { index: answer.fromIndex, price: answer.level }, atr);
  const off = Math.abs(user[1].index - answer.atIndex);
  const candle: Grade = off === 0 ? 'pass' : off === 1 ? 'near' : 'fail';
  const messages: string[] = [];
  if (level !== 'pass') messages.push('จุดที่ 1 ยังไม่ใช่ปลายไส้ของ swing ที่เป็นระดับ');
  if (candle !== 'pass') {
    messages.push(kind === 'break' ? 'จุดที่ 2 ต้องเป็นแท่งแรกที่ราคา "ปิด" เลยระดับ (ไส้ทะลุไม่นับ)' : 'จุดที่ 2 ต้องเป็นแท่งที่ไส้ทะลุระดับแล้วปิดกลับเข้ามาในแท่งเดียว');
  }
  return done(worst(level, candle), messages, 'เลือกระดับและแท่งถูกต้อง');
}

export function scoreLevel(price: number, answer: number, atr: number): Score {
  const gap = Math.abs(price - answer);
  const grade: Grade = gap <= 0.25 * atr + EPS ? 'pass' : gap <= 0.5 * atr + EPS ? 'near' : 'fail';
  return done(grade, grade === 'pass' ? [] : [price > answer ? 'เส้นสูงกว่าระดับจริง' : 'เส้นต่ำกว่าระดับจริง'], 'วางเส้นถูกระดับ');
}

export function scoreSwing(user: { index: number; label: string }, answer: { index: number; label: string }): Score {
  const where = Math.abs(user.index - answer.index) <= 1;
  const label = user.label === answer.label;
  const messages: string[] = [];
  if (!where) messages.push('ยังไม่ใช่แท่งที่เป็นจุดกลับตัวล่าสุด (ไส้ต้องสูงหรือต่ำกว่า 2 แท่งทั้งซ้ายและขวา)');
  if (!label) messages.push(`ชื่อยังไม่ถูก: เทียบกับจุดกลับตัวชนิดเดียวกันก่อนหน้า คำตอบคือ ${answer.label}`);
  return done(where && label ? 'pass' : where ? 'near' : 'fail', messages, 'เลือกแท่งและชื่อถูกต้อง');
}

/** Entry / SL / TP: entry ที่ราคาปิดแท่งยืนยัน, SL เลยจุดยกเลิก, TP ถูกฝั่ง และ R:R >= 2 */
export function scorePlan(user: { entry: number; sl: number; tp: number }, answer: { side: 'long' | 'short'; entry: number; invalidation: number }, atr: number): Score {
  const long = answer.side === 'long';
  const messages: string[] = [];
  if (Math.abs(user.entry - answer.entry) > 0.5 * atr + EPS) messages.push('Entry ต้องอยู่ที่ราคาปิดของแท่งยืนยัน');
  if (long ? user.sl >= answer.invalidation : user.sl <= answer.invalidation) messages.push('SL ยังไม่เลยจุดยกเลิก ถ้าราคาไปถึงตรงนั้นแผนยังไม่ผิดจริง');
  const rightSide = long ? user.tp > user.entry && user.sl < user.entry : user.tp < user.entry && user.sl > user.entry;
  if (!rightSide) messages.push(long ? 'ฝั่ง buy: SL ต้องอยู่ใต้ Entry และ TP อยู่เหนือ' : 'ฝั่ง sell: SL ต้องอยู่เหนือ Entry และ TP อยู่ใต้');
  const risk = Math.abs(user.entry - user.sl);
  const ratio = risk > 0 ? Math.abs(user.tp - user.entry) / risk : 0;
  if (rightSide && ratio < 2 - EPS) messages.push(`R:R ได้ 1:${ratio.toFixed(1)} ยังไม่ถึง 1:2`);
  return done(messages.length ? 'fail' : 'pass', messages, `แผนครบ R:R 1:${ratio.toFixed(1)}`);
}

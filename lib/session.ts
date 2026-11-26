/**
 * ช่วงเวลาตลาด อ้างอิงเวลานิวยอร์ก (รองรับ DST อัตโนมัติผ่าน Intl) แสดงเป็นเวลาไทย
 */
const NY = 'America/New_York';
const TH = 'Asia/Bangkok';

export interface Window {
  id: 'asia' | 'london' | 'newyork' | 'london-close';
  label: string;
  /** [ชั่วโมง, นาที] เวลานิวยอร์ก */
  start: [number, number];
  end: [number, number];
}

export const KILLZONES: Window[] = [
  { id: 'asia', label: 'Asia', start: [20, 0], end: [22, 0] },
  { id: 'london', label: 'London open', start: [2, 0], end: [5, 0] },
  { id: 'newyork', label: 'New York AM', start: [7, 0], end: [10, 0] },
  { id: 'london-close', label: 'London close', start: [10, 0], end: [12, 0] },
];

export const NEWS_TIMES: { id: string; label: string; at: [number, number] }[] = [
  { id: 'nfp-cpi', label: 'ข่าว NFP / CPI', at: [8, 30] },
  { id: 'fomc', label: 'ผลประชุม FOMC', at: [14, 0] },
];

interface Parts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  /** 0 = อาทิตย์ */
  weekday: number;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function partsIn(timeZone: string, date: Date): Parts {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    weekday: 'short',
    hourCycle: 'h23',
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return {
    year: Number(get('year')),
    month: Number(get('month')),
    day: Number(get('day')),
    hour: Number(get('hour')),
    minute: Number(get('minute')),
    weekday: WEEKDAYS.indexOf(get('weekday')),
  };
}

const minutesOf = (h: number, m: number) => h * 60 + m;

/** เวลานาฬิกานิวยอร์ก h:m ของวันที่ (ตามปฏิทินนิวยอร์ก) ของ ref → เวลาจริง */
export function nyWallTime(ref: Date, hour: number, minute: number): Date {
  const day = partsIn(NY, ref);
  const wanted = Date.UTC(day.year, day.month - 1, day.day, hour, minute);
  const offsetAt = (utc: number) => {
    const p = partsIn(NY, new Date(utc));
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - utc;
  };
  // วนสองรอบ เผื่อวันเปลี่ยน DST
  const first = wanted - offsetAt(wanted);
  return new Date(wanted - offsetAt(first));
}

export function thaiClock(date: Date): string {
  const p = partsIn(TH, date);
  return `${String(p.hour).padStart(2, '0')}:${String(p.minute).padStart(2, '0')}`;
}

export const nyToThai = (ref: Date, hour: number, minute: number) => thaiClock(nyWallTime(ref, hour, minute));

/** ตลาดปิด ศุกร์ 17:00 – อาทิตย์ 17:00 (นิวยอร์ก) */
export function isMarketClosed(date: Date): boolean {
  const p = partsIn(NY, date);
  const now = minutesOf(p.hour, p.minute);
  if (p.weekday === 6) return true;
  if (p.weekday === 5) return now >= minutesOf(17, 0);
  if (p.weekday === 0) return now < minutesOf(17, 0);
  return false;
}

export function activeWindows(date: Date): Window[] {
  if (isMarketClosed(date)) return [];
  const p = partsIn(NY, date);
  const now = minutesOf(p.hour, p.minute);
  return KILLZONES.filter((w) => now >= minutesOf(...w.start) && now < minutesOf(...w.end));
}

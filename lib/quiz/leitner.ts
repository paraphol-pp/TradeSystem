/**
 * ทบทวนแบบ Leitner 3 กล่อง (PLAN.md หัวข้อ 10)
 * กลับมาใน 0 / 2 / 7 วัน · ตอบผิดกลับกล่องแรก
 */
export type Box = 1 | 2 | 3;

export interface Card {
  box: Box;
  /** เวลา (ms) ที่ถึงกำหนดทบทวน */
  due: number;
  right: number;
  wrong: number;
}

export type Deck = Record<string, Card>;

export const INTERVAL_DAYS: Record<Box, number> = { 1: 0, 2: 2, 3: 7 };
const DAY = 86_400_000;

export function review(deck: Deck, id: string, correct: boolean, now: number): Deck {
  const card = deck[id];
  const box: Box = correct ? (Math.min(3, (card?.box ?? 1) + 1) as Box) : 1;
  return {
    ...deck,
    [id]: { box, due: now + INTERVAL_DAYS[box] * DAY, right: (card?.right ?? 0) + (correct ? 1 : 0), wrong: (card?.wrong ?? 0) + (correct ? 0 : 1) },
  };
}

export const dueIds = (deck: Deck, ids: string[], now: number) => ids.filter((id) => deck[id] && deck[id].due <= now);

const shuffle = <T>(list: T[], random: () => number) => {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

/** ชุดหนึ่งรอบ: ข้อที่ถึงกำหนด (กล่องต่ำก่อน) → ข้อใหม่ → ข้อที่ยังไม่ถึงกำหนด จนครบ size */
export function pickRound(deck: Deck, ids: string[], now: number, size: number, random: () => number = Math.random): string[] {
  const due = shuffle(dueIds(deck, ids, now), random).sort((a, b) => deck[a].box - deck[b].box);
  const fresh = shuffle(ids.filter((id) => !deck[id]), random);
  const later = ids.filter((id) => deck[id] && deck[id].due > now).sort((a, b) => deck[a].due - deck[b].due);
  return [...due, ...fresh, ...later].slice(0, size);
}

export interface Accuracy {
  right: number;
  total: number;
}

export function accuracyBy<T extends string>(deck: Deck, items: { id: string; category: T }[]): Partial<Record<T, Accuracy>> {
  const out: Partial<Record<T, Accuracy>> = {};
  for (const { id, category } of items) {
    const card = deck[id];
    if (!card) continue;
    const sum = (out[category] ??= { right: 0, total: 0 });
    sum.right += card.right;
    sum.total += card.right + card.wrong;
  }
  return out;
}

/** หมวดที่ตอบแล้วอย่างน้อย 3 ครั้งและถูกต่ำกว่า 80% */
export const weakSpots = <T extends string>(accuracy: Partial<Record<T, Accuracy>>) =>
  (Object.entries(accuracy) as [T, Accuracy][])
    .filter(([, a]) => a.total >= 3 && a.right / a.total < 0.8)
    .sort(([, a], [, b]) => a.right / a.total - b.right / b.total);

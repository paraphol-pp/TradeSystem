'use client';

/** ผลฝึกและผลแบบทดสอบ เก็บในเบราว์เซอร์นี้ */
import { createLocalStore } from './local-store';
import { review, type Card, type Deck } from './quiz/leitner';

const isCard = (value: unknown): value is Card => {
  const c = value as Partial<Card> | null;
  return !!c && (c.box === 1 || c.box === 2 || c.box === 3) && typeof c.due === 'number' && typeof c.right === 'number' && typeof c.wrong === 'number';
};

const quiz = createLocalStore<Deck>('ts.v1.quiz', {}, (value) =>
  Object.fromEntries(Object.entries((value ?? {}) as Record<string, unknown>).filter(([, card]) => isCard(card))) as Deck,
);

const practice = createLocalStore<string[]>('ts.v1.practice', [], (value) => (Array.isArray(value) ? value.filter((x): x is string => typeof x === 'string') : []));

export const useDeck = () => quiz.use();
export const readDeck = () => quiz.get();
export const recordAnswer = (id: string, correct: boolean) => quiz.set(review(quiz.get(), id, correct, Date.now()));

/** id ของด่านที่เคยผ่านแล้ว */
export const usePassed = () => practice.use();
export const markPassed = (id: string) => {
  if (!practice.get().includes(id)) practice.set([...practice.get(), id]);
};

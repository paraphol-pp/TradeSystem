import assert from 'node:assert/strict';
import { test } from 'node:test';
import { scoreBreak, scoreFib, scoreLine, scorePlan, scoreSwing, type Spot } from './practice/score';
import { accuracyBy, pickRound, review, weakSpots, type Deck } from './quiz/leitner';

const at = (index: number, price: number): Spot => ({ index, price });
const DAY = 86_400_000;

test('fib: small misses pass, upside-down fails with that reason', () => {
  const answer: [Spot, Spot] = [at(10, 100), at(20, 130)];
  assert.equal(scoreFib([at(11, 100.5), at(19, 129.5)], answer, 4).grade, 'pass');
  assert.match(scoreFib([at(20, 130), at(10, 100)], answer, 4).messages[0], /กลับหัว/);
  assert.equal(scoreFib([at(2, 100), at(20, 130)], answer, 4).grade, 'fail');
});

test('trendline is judged at every touch, not only the two anchors', () => {
  const answer: [Spot, Spot] = [at(0, 100), at(10, 110)];
  assert.equal(scoreLine([at(0, 100.5), at(10, 110.5)], answer, [20], 4).grade, 'pass');
  // ผ่านจุดยึดใกล้ ๆ แต่ชันกว่า จึงห่างมากที่จุดแตะครั้งที่ 3
  assert.equal(scoreLine([at(0, 99), at(10, 111)], answer, [40], 4).grade, 'fail');
});

test('BOS needs the first closing candle, one candle off is only near', () => {
  const answer = { fromIndex: 5, level: 100, atIndex: 12 };
  assert.equal(scoreBreak([at(5, 100), at(12, 101)], answer, 4, 'break').grade, 'pass');
  assert.equal(scoreBreak([at(5, 100), at(13, 101)], answer, 4, 'break').grade, 'near');
  assert.equal(scoreBreak([at(5, 106), at(12, 101)], answer, 4, 'break').grade, 'fail');
});

test('swing needs both the candle and the name', () => {
  assert.equal(scoreSwing({ index: 9, label: 'HL' }, { index: 10, label: 'HL' }).grade, 'pass');
  assert.equal(scoreSwing({ index: 10, label: 'LL' }, { index: 10, label: 'HL' }).grade, 'near');
  assert.equal(scoreSwing({ index: 3, label: 'HL' }, { index: 10, label: 'HL' }).grade, 'fail');
});

test('a plan fails when SL is not beyond invalidation or R:R is under 2', () => {
  const answer = { side: 'long' as const, entry: 100, invalidation: 96 };
  assert.equal(scorePlan({ entry: 100, sl: 95, tp: 112 }, answer, 4).grade, 'pass');
  assert.match(scorePlan({ entry: 100, sl: 97, tp: 112 }, answer, 4).messages.join(), /จุดยกเลิก/);
  assert.match(scorePlan({ entry: 100, sl: 95, tp: 106 }, answer, 4).messages.join(), /R:R/);
  assert.match(scorePlan({ entry: 100, sl: 105, tp: 90 }, answer, 4).messages.join(), /buy/);
});

test('Leitner: right answers come back after 2 then 7 days, a wrong one returns to box 1', () => {
  let deck: Deck = review({}, 'q', true, 0);
  assert.deepEqual([deck.q.box, deck.q.due], [2, 2 * DAY]);
  deck = review(deck, 'q', true, 2 * DAY);
  assert.deepEqual([deck.q.box, deck.q.due], [3, 9 * DAY]);
  deck = review(deck, 'q', false, 9 * DAY);
  assert.deepEqual([deck.q.box, deck.q.due, deck.q.right, deck.q.wrong], [1, 9 * DAY, 2, 1]);
});

test('a round takes due questions first, then new ones, then the rest', () => {
  const deck: Deck = { later: { box: 3, due: 100, right: 1, wrong: 0 }, due: { box: 1, due: 0, right: 0, wrong: 1 } };
  assert.deepEqual(pickRound(deck, ['later', 'new', 'due'], 10, 3, () => 0), ['due', 'new', 'later']);
  assert.equal(pickRound(deck, ['later', 'new', 'due'], 10, 2, () => 0).length, 2);
});

test('weak spots are categories under 80% with at least three answers', () => {
  const deck: Deck = { a: { box: 1, due: 0, right: 1, wrong: 2 }, b: { box: 3, due: 0, right: 5, wrong: 0 }, c: { box: 1, due: 0, right: 0, wrong: 1 } };
  const accuracy = accuracyBy(deck, [{ id: 'a', category: 'x' }, { id: 'b', category: 'y' }, { id: 'c', category: 'z' }]);
  assert.deepEqual(weakSpots(accuracy).map(([name]) => name), ['x']);
});

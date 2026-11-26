'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Check, X } from 'lucide-react';
import ChartLegend from '@/components/chart/ChartLegend';
import TfBadge from '@/components/chart/TfBadge';
import TradeChart, { type Shape } from '@/components/chart/TradeChart';
import { Button } from '@/components/ui/button';
import { CATEGORY_LABEL } from '@/content/quiz';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween, visibleOn } from '@/lib/chart/timeframe';
import type { QuizCategory, QuizQuestion } from '@/lib/content-types';
import { accuracyBy, dueIds, pickRound } from '@/lib/quiz/leitner';
import { readDeck, recordAnswer, useDeck } from '@/lib/study-store';
import { useNow } from '@/lib/use-now';
import { cn } from '@/lib/utils';

const ROUND = 10;
type Filter = QuizCategory | 'all';

const idsOf = (questions: QuizQuestion[], filter: Filter) => questions.filter((q) => filter === 'all' || q.category === filter).map((q) => q.id);
/** เรียกจากการกดปุ่มเท่านั้น (ใช้เวลาปัจจุบันและการสุ่ม) */
const newRound = (questions: QuizQuestion[], filter: Filter) => ({ ids: pickRound(readDeck(), idsOf(questions, filter), Date.now(), ROUND), filter });

/** หน้าเลือกหมวด → ทำทีละรอบ รอบละไม่เกิน 10 ข้อ ข้อที่ถึงกำหนดทบทวนมาก่อน */
export default function QuizRunner({ questions }: { questions: QuizQuestion[] }) {
  const [round, setRound] = useState<{ ids: string[]; filter: Filter } | null>(null);
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const deck = useDeck();
  const now = useNow();

  const start = (filter: Filter) => {
    setRound(newRound(questions, filter));
    setIndex(0);
    setScore(0);
  };

  if (!round) {
    const accuracy = accuracyBy(deck, questions);
    const filters: { id: Filter; label: string }[] = [{ id: 'all', label: 'คละทุกหมวด' }, ...(Object.keys(CATEGORY_LABEL) as QuizCategory[]).map((id) => ({ id, label: CATEGORY_LABEL[id] }))];
    return (
      <ul className="grid gap-3 sm:grid-cols-2">
        {filters.map(({ id, label }) => {
          const ids = idsOf(questions, id);
          // นาฬิกานี้ปัดลงเป็นนาที จึงบวกเผื่อหนึ่งนาที
          const due = now ? dueIds(deck, ids, now.getTime() + 60_000).length : 0;
          const stat = id === 'all' ? undefined : accuracy[id];
          return (
            <li key={id}>
              <button type="button" onClick={() => start(id)} className="flex h-full w-full flex-col gap-1 rounded-xl border border-(--hair) bg-white/[0.02] p-4 text-left transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
                <span className="text-sm font-semibold">{label}</span>
                <span className="tabular text-xs text-muted-foreground">
                  {ids.length} ข้อ · ตอบแล้ว {ids.filter((q) => deck[q]).length}
                  {due > 0 && <span className="text-amber-200"> · ถึงกำหนดทบทวน {due}</span>}
                </span>
                {stat && <span className={cn('tabular text-xs', stat.right / stat.total >= 0.8 ? 'text-emerald-300' : 'text-rose-300')}>ถูก {Math.round((stat.right / stat.total) * 100)}%</span>}
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  const back = (
    <button type="button" onClick={() => setRound(null)} className="inline-flex min-h-11 items-center gap-1.5 text-[13px] text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> เลือกหมวดอื่น
    </button>
  );

  if (index >= round.ids.length) {
    return (
      <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-8 text-center">
        <div className="mono-label">ผลรอบนี้</div>
        <p className="tabular mt-3 text-4xl font-semibold">{score} / {round.ids.length}</p>
        <p className="mt-2 text-[13px] text-muted-foreground">ข้อที่ผิดจะกลับมาให้ทบทวนก่อน ข้อที่ถูกเว้นไป 2 แล้ว 7 วัน</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3">
          <Button className="pointer-coarse:h-11" onClick={() => start(round.filter)}>ทำอีกรอบ</Button>
          <Button variant="outline" className="pointer-coarse:h-11" onClick={() => setRound(null)}>เลือกหมวดอื่น</Button>
        </div>
      </div>
    );
  }

  const question = questions.find((q) => q.id === round.ids[index])!;
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
        {back}
        <span className="tabular">{CATEGORY_LABEL[question.category]} · ข้อ {index + 1} / {round.ids.length} · ถูก {score}</span>
      </div>
      <Question
        key={question.id}
        question={question}
        last={index === round.ids.length - 1}
        onAnswer={(correct) => {
          recordAnswer(question.id, correct);
          if (correct) setScore((s) => s + 1);
        }}
        onNext={() => setIndex(index + 1)}
      />
    </div>
  );
}

function Question({ question: q, last, onAnswer, onNext }: { question: QuizQuestion; last: boolean; onAnswer: (correct: boolean) => void; onNext: () => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const [preview, setPreview] = useState(q.preview ? q.choices[0].id : null);

  const base = useMemo(() => generate(q.spec), [q.spec]);
  const factor = factorBetween(q.spec.baseTF, q.view);
  const revealTo = picked ? q.revealTo : q.askAt;
  const candles = useMemo(() => aggregate(base.slice(0, revealTo + 1), factor), [base, revealTo, factor]);

  const ids = picked ? [...q.shownAtAsk, ...q.shownAtReveal] : [...q.shownAtAsk];
  // ข้อเลือกกล่อง: โชว์ทีละกล่อง หลังตอบแล้วซ้อนกล่องที่เลือกกับเฉลย
  const previewId = preview ? q.choices.find((c) => c.id === preview)?.annotationId : undefined;
  if (previewId && !(picked && preview === q.answer)) ids.push(previewId);
  const annotations = q.annotations.filter((a) => ids.includes(a.id) && visibleOn(a, q.view));
  const level: Shape[] = q.mark?.level && !picked ? [{ type: 'level', tone: 'ask', price: q.mark.level.price, from: q.mark.level.bar, label: 'ระดับ' }] : [];

  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    if (q.preview) setPreview(id);
    onAnswer(id === q.answer);
  };

  return (
    <div className="min-w-0 space-y-3" data-question={q.id}>
      <p className="text-[15px] font-semibold leading-snug">{q.prompt}</p>
      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <TfBadge tf={q.view} />
          <ChartLegend annotations={annotations} />
          {q.preview && (
            <div className="ml-auto flex gap-1" role="group" aria-label="ดูทีละกล่อง">
              {q.choices.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={preview === c.id}
                  onClick={() => setPreview(c.id)}
                  className={cn('h-8 min-w-9 rounded-lg border px-2 text-xs font-semibold pointer-coarse:h-11 pointer-coarse:min-w-11', preview === c.id ? 'border-white bg-white text-black' : 'border-(--hair-strong)')}
                >
                  {c.id.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="px-1 py-1">
          <TradeChart candles={candles} factor={factor} annotations={annotations} sketch={level} spotlight={q.mark?.spotlight} window={q.window} label={q.prompt} wheel="always" />
        </div>
      </div>

      <div className="grid gap-2 sm:grid-cols-3">
        {q.choices.map((choice) => {
          const isAnswer = picked && choice.id === q.answer;
          const isWrong = picked === choice.id && choice.id !== q.answer;
          return (
            <button
              key={choice.id}
              type="button"
              data-choice={choice.id}
              onClick={() => choose(choice.id)}
              disabled={!!picked}
              className={cn(
                'flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm transition-colors disabled:cursor-default',
                !picked && 'border-(--hair-strong) hover:bg-white/[0.06]',
                picked && !isAnswer && !isWrong && 'border-(--hair) text-muted-foreground',
                isAnswer && 'border-emerald-400/60 bg-emerald-400/10 text-emerald-200',
                isWrong && 'border-rose-400/60 bg-rose-400/10 text-rose-200',
              )}
            >
              {isAnswer && <Check className="size-4 shrink-0" />}
              {isWrong && <X className="size-4 shrink-0" />}
              {choice.label}
            </button>
          );
        })}
      </div>

      <div aria-live="polite">
        {picked && (
          <div className="space-y-3 rounded-xl border border-(--hair) bg-white/[0.02] p-4">
            <p className={cn('text-sm font-semibold', picked === q.answer ? 'text-emerald-300' : 'text-rose-300')}>{picked === q.answer ? 'ถูกต้อง' : 'ยังไม่ถูก'}</p>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">{q.explanation}</p>
            <div className="flex flex-wrap items-center gap-3">
              <Button className="pointer-coarse:h-11" onClick={onNext}>{last ? 'ดูคะแนน' : 'ข้อต่อไป'}</Button>
              <Link href={q.lessonHref} className="text-[13px] underline underline-offset-2">ทบทวนบทเรียน</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

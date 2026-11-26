'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Check, X } from 'lucide-react';
import ChartLegend from '@/components/chart/ChartLegend';
import TfBadge from '@/components/chart/TfBadge';
import TradeChart from '@/components/chart/TradeChart';
import { Button } from '@/components/ui/button';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween, visibleOn } from '@/lib/chart/timeframe';
import type { QuizQuestion } from '@/lib/content-types';
import { cn } from '@/lib/utils';

export default function QuizRunner({ questions }: { questions: QuizQuestion[] }) {
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);

  const q = questions[index];
  const base = useMemo(() => generate(q.spec), [q.spec]);
  const factor = factorBetween(q.spec.baseTF, q.view);
  const revealTo = picked ? q.revealTo : q.askAt;
  const candles = useMemo(() => aggregate(base.slice(0, revealTo + 1), factor), [base, revealTo, factor]);
  const ids = picked ? [...q.shownAtAsk, ...q.shownAtReveal] : q.shownAtAsk;
  const annotations = q.annotations.filter((a) => ids.includes(a.id) && visibleOn(a, q.view));

  const choose = (id: string) => {
    if (picked) return;
    setPicked(id);
    if (id === q.answer) setScore((s) => s + 1);
  };
  const next = () => {
    if (index === questions.length - 1) return setDone(true);
    setIndex(index + 1);
    setPicked(null);
  };
  const restart = () => {
    setIndex(0);
    setPicked(null);
    setScore(0);
    setDone(false);
  };

  if (done) {
    return (
      <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-8 text-center">
        <div className="mono-label">ผลรอบนี้</div>
        <p className="tabular mt-3 text-4xl font-semibold">{score} / {questions.length}</p>
        <Button className="mt-5 pointer-coarse:h-11" onClick={restart}>ทำใหม่อีกรอบ</Button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="tabular">ข้อ {index + 1} / {questions.length}</span>
        <span className="tabular">ถูก {score}</span>
      </div>
      <p className="text-[15px] font-semibold leading-snug">{q.prompt}</p>
      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <TfBadge tf={q.view} />
          <ChartLegend annotations={annotations} />
        </div>
        <div className="px-1 py-1">
          <TradeChart candles={candles} factor={factor} annotations={annotations} label={q.prompt} wheel="always" />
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
              {isAnswer && <Check className="size-4" />}
              {isWrong && <X className="size-4" />}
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
              <Button className="pointer-coarse:h-11" onClick={next}>{index === questions.length - 1 ? 'ดูคะแนน' : 'ข้อต่อไป'}</Button>
              <Link href={q.lessonHref} className="text-[13px] underline underline-offset-2">ทบทวนบทเรียน</Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

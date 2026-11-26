'use client';

import { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import ChartLegend from '@/components/chart/ChartLegend';
import TfBadge, { type TfRole } from '@/components/chart/TfBadge';
import TradeChart from '@/components/chart/TradeChart';
import { Button } from '@/components/ui/button';
import { VERDICT_LABEL } from '@/content/meta';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween, visibleOn } from '@/lib/chart/timeframe';
import type { TF } from '@/lib/chart/types';
import type { CaseStudy } from '@/lib/content-types';
import { STYLES } from '@/lib/styles';
import { cn } from '@/lib/utils';

type Mode = 'walk' | 'predict';

/** เล่นเคสทีละขั้น หรือซ่อนอนาคตให้ตัดสินใจเองก่อน */
export default function CasePlayer({ study }: { study: CaseStudy }) {
  const [mode, setMode] = useState<Mode>('walk');
  const [index, setIndex] = useState(0);
  const [tab, setTab] = useState<TF | null>(null);
  const [answer, setAnswer] = useState<'enter' | 'wait' | null>(null);
  const [outcome, setOutcome] = useState(false);

  const info = STYLES[study.style];
  const base = useMemo(() => generate(study.spec), [study.spec]);
  const step = study.steps[index];

  // โหมดตัดสินใจ: ก่อนตอบเห็นเฉพาะโซน, หลังตอบเห็นแผน, กดดูผลจึงเปิดอนาคต
  const predictIds = study.annotations
    .filter((a) => (answer ? a.kind === 'zone' || a.kind === 'candle' || a.kind === 'position' : a.kind === 'zone'))
    .map((a) => a.id);
  const view: TF = tab ?? (mode === 'walk' ? step.view : info.entry);
  const revealTo = mode === 'walk' ? step.revealTo : outcome ? study.spec.bars - 1 : study.decisionBar;
  const show = mode === 'walk' ? step.show : predictIds;

  const factor = factorBetween(study.spec.baseTF, view);
  const candles = useMemo(() => aggregate(base.slice(0, revealTo + 1), factor), [base, revealTo, factor]);
  const annotations = study.annotations.filter((a) => show.includes(a.id) && visibleOn(a, view));

  const tabs: { tf: TF; role: TfRole }[] = [
    { tf: info.bias, role: 'bias' },
    { tf: info.zone, role: 'zone' },
    { tf: info.entry, role: 'entry' },
  ];

  const go = (next: number) => {
    setIndex(Math.max(0, Math.min(study.steps.length - 1, next)));
    setTab(null);
  };
  const switchMode = (next: Mode) => {
    setMode(next);
    setTab(null);
    setIndex(0);
    setAnswer(null);
    setOutcome(false);
  };

  const shouldEnter = study.verdict !== 'no-trade';
  const correct = answer === (shouldEnter ? 'enter' : 'wait');
  const sideWord = study.side === 'long' ? 'buy' : 'sell';

  return (
    <div className="min-w-0 space-y-3">
      <div role="group" aria-label="โหมด" className="flex w-fit rounded-xl border border-(--hair) p-0.5">
        {([['walk', 'ดูทีละขั้น'], ['predict', 'ลองตัดสินใจเอง']] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => switchMode(id)}
            className={cn('h-8 rounded-[10px] px-3 text-[13px] pointer-coarse:h-11', mode === id ? 'bg-white font-semibold text-black' : 'text-muted-foreground')}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="เลือก Time Frame">
            {tabs.map(({ tf, role }) => (
              <button
                key={tf}
                type="button"
                aria-pressed={view === tf}
                onClick={() => setTab(tf)}
                className="flex rounded-md"
              >
                <TfBadge tf={tf} role={role} className={cn('transition-opacity pointer-coarse:min-h-11', view === tf ? 'border-white/70 bg-white/10' : 'opacity-50 hover:opacity-90')} />
              </button>
            ))}
          </div>
          <ChartLegend annotations={annotations} />
        </div>
        <div className="px-1 py-1">
          {/* ซูมตามที่ขั้นกำหนด ถ้าผู้ใช้สลับ TF เองใช้ระยะปกติ */}
          <TradeChart candles={candles} factor={factor} annotations={annotations} window={tab ? undefined : mode === 'walk' ? step.window : 60} label={study.title} wheel="always" />
        </div>
      </div>

      {mode === 'walk' ? (
        <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-4">
          <div className="flex items-start gap-2.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-black">{index + 1}</span>
            <div className="min-w-0">
              <h3 className="text-[15px] font-semibold leading-snug">{step.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{step.text}</p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <Button variant="outline" className="pointer-coarse:h-11" onClick={() => go(index - 1)} disabled={index === 0}>
              <ChevronLeft /> ก่อนหน้า
            </Button>
            <span className="tabular text-xs text-muted-foreground">ขั้น {index + 1} / {study.steps.length}</span>
            <Button className="pointer-coarse:h-11" onClick={() => go(index + 1)} disabled={index === study.steps.length - 1}>
              ถัดไป <ChevronRight />
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-3 rounded-xl border border-(--hair) bg-white/[0.02] p-4" aria-live="polite">
          {!answer ? (
            <>
              <p className="text-sm font-medium">ณ แท่งล่าสุดนี้ คุณจะทำอะไร? (ลองสลับดูได้ทุก TF)</p>
              <div className="flex flex-wrap gap-2">
                <Button className="pointer-coarse:h-11" onClick={() => setAnswer('enter')}>เข้า {sideWord}</Button>
                <Button variant="outline" className="pointer-coarse:h-11" onClick={() => setAnswer('wait')}>ยังไม่เข้า รอก่อน</Button>
              </div>
            </>
          ) : (
            <>
              <p className={cn('flex items-center gap-2 text-sm font-semibold', correct ? 'text-emerald-300' : 'text-rose-300')}>
                {correct ? <Check className="size-4" /> : <X className="size-4" />}
                {correct ? 'ตัดสินใจถูกตามกฎ' : shouldEnter ? 'ตามกฎแล้วควรเข้า เพราะเงื่อนไขครบ' : 'ตามกฎแล้วยังไม่ควรเข้า'}
              </p>
              <p className="text-[13.5px] leading-relaxed text-muted-foreground">
                {shouldEnter ? 'มีโซน ราคาอยู่ที่โซน และแท่งยืนยันปิดแล้ว' : 'ยังไม่มีแท่งยืนยัน'}
                {outcome && ` — ผลของเคสนี้: ${VERDICT_LABEL[study.verdict]}. ${study.takeaway}`}
              </p>
              <div className="flex flex-wrap gap-2">
                {!outcome && <Button className="pointer-coarse:h-11" onClick={() => setOutcome(true)}>ดูผลลัพธ์</Button>}
                <Button variant="outline" className="pointer-coarse:h-11" onClick={() => switchMode('predict')}>เริ่มใหม่</Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}

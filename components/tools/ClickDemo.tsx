'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, MousePointerClick, RotateCcw } from 'lucide-react';
import ChartLegend from '@/components/chart/ChartLegend';
import TfBadge from '@/components/chart/TfBadge';
import TradeChart from '@/components/chart/TradeChart';
import { Button } from '@/components/ui/button';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween } from '@/lib/chart/timeframe';
import type { ToolDemo } from '@/lib/content-types';
import { useSettings } from '@/lib/settings';
import { STYLES } from '@/lib/styles';

/** สาธิตเครื่องมือทีละคลิก: จุดส้มคือตำแหน่งที่ต้องคลิกตามลำดับ */
export default function ClickDemo({ demo, label }: { demo: ToolDemo; label: string }) {
  const [step, setStep] = useState(0);
  const { style } = useSettings();
  const base = useMemo(() => generate(demo.spec), [demo.spec]);
  const factor = factorBetween(demo.spec.baseTF, demo.view);
  const candles = useMemo(() => aggregate(base.slice(0, demo.revealTo + 1), factor), [base, demo.revealTo, factor]);

  const total = demo.clicks.length;
  const click = step > 0 ? demo.clicks[step - 1] : null;
  const shown = click ? click.show : demo.intro.show;
  const annotations = demo.annotations.filter((a) => shown.includes(a.id));
  const markers = demo.clicks.slice(0, step).map((c, i) => ({ bar: c.bar, price: c.price, badge: c.badge, n: i + 1 }));
  const ruler = demo.ruler && step >= 2 ? { from: demo.clicks[0], to: demo.clicks[1] } : undefined;
  const include = useMemo(() => demo.clicks.map((c) => c.price), [demo.clicks]);

  return (
    <div className="min-w-0 space-y-3">
      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <TfBadge tf={STYLES[style][demo.role]} role={demo.role} />
          <ChartLegend annotations={annotations} />
        </div>
        <div className="px-1 py-1">
          <TradeChart
            candles={candles}
            factor={factor}
            annotations={annotations}
            markers={markers}
            ruler={ruler}
            include={include}
            reservePosition={demo.annotations.some((a) => a.kind === 'position')}
            window={demo.window}
            label={label}
          />
        </div>
      </div>

      <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-4" aria-live="polite">
        <div className="flex items-start gap-2.5">
          {click ? (
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#ff9f43] text-xs font-bold text-black">{step}</span>
          ) : (
            <MousePointerClick className="mt-0.5 size-5 shrink-0 text-[#ff9f43]" aria-hidden />
          )}
          <div className="min-w-0 space-y-1.5">
            <p className="text-[13.5px] leading-relaxed">{click ? click.text : demo.intro.text}</p>
            {step === total && <p className="text-[13.5px] leading-relaxed text-emerald-300">{demo.done}</p>}
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <Button variant="outline" className="pointer-coarse:h-11" onClick={() => setStep(step - 1)} disabled={step === 0}>
            <ChevronLeft /> ก่อนหน้า
          </Button>
          <span className="tabular text-xs text-muted-foreground">คลิก {step} / {total}</span>
          {step < total ? (
            <Button className="pointer-coarse:h-11" onClick={() => setStep(step + 1)}>
              คลิกถัดไป <ChevronRight />
            </Button>
          ) : (
            <Button variant="outline" className="pointer-coarse:h-11" onClick={() => setStep(0)}>
              <RotateCcw /> เริ่มใหม่
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

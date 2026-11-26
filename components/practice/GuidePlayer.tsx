'use client';

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import ChartLegend from '@/components/chart/ChartLegend';
import TfBadge from '@/components/chart/TfBadge';
import TradeChart from '@/components/chart/TradeChart';
import { Button } from '@/components/ui/button';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween, visibleOn } from '@/lib/chart/timeframe';
import type { Drill } from '@/lib/content-types';

/** เฉลยทีละขั้น: กรอบส้ม = แท่งที่ต้องดู, จุดส้ม = จุดที่วัดตามลำดับ */
export default function GuidePlayer({ drill }: { drill: Drill }) {
  const [index, setIndex] = useState(0);
  const factor = factorBetween(drill.spec.baseTF, drill.view);
  const candles = useMemo(() => aggregate(generate(drill.spec).slice(0, drill.askAt + 1), factor), [drill, factor]);
  // สเกลราคาครอบทุกจุดตั้งแต่ขั้นแรก กราฟจึงไม่กระโดดระหว่างขั้น
  const include = useMemo(() => drill.guide.flatMap((g) => (g.marks ?? []).map((m) => m.price)), [drill]);

  const step = drill.guide[index];
  const annotations = drill.annotations.filter((a) => step.show.includes(a.id) && visibleOn(a, drill.view));
  const markers = step.marks?.map((m, i) => ({ ...m, n: i + 1 }));
  const last = index === drill.guide.length - 1;

  return (
    <div className="min-w-0 space-y-3" data-guide={drill.id}>
      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <TfBadge tf={drill.view} />
          <ChartLegend annotations={annotations} />
        </div>
        <div className="px-1 py-1">
          <TradeChart
            candles={candles}
            factor={factor}
            annotations={annotations}
            markers={markers}
            spotlight={step.spotlight}
            ruler={step.ruler}
            include={include}
            reservePosition={drill.tool === 'plan'}
            window={drill.window}
            label={step.text}
          />
        </div>
      </div>
      <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-4" aria-live="polite">
        <div className="flex items-start gap-2.5">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-black">{index + 1}</span>
          <p className="min-w-0 text-[13.5px] leading-relaxed">{step.text}</p>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <Button variant="outline" className="pointer-coarse:h-11" onClick={() => setIndex(index - 1)} disabled={index === 0}>
            <ChevronLeft /> ก่อนหน้า
          </Button>
          <span className="tabular text-xs text-muted-foreground">ขั้น {index + 1} / {drill.guide.length}</span>
          {last ? (
            <Button variant="outline" className="pointer-coarse:h-11" onClick={() => setIndex(0)}>
              <RotateCcw /> เริ่มใหม่
            </Button>
          ) : (
            <Button className="pointer-coarse:h-11" onClick={() => setIndex(index + 1)}>
              ถัดไป <ChevronRight />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

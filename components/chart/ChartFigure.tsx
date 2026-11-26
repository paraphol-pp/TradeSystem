'use client';

import { useMemo } from 'react';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween } from '@/lib/chart/timeframe';
import type { FigureData } from '@/lib/content-types';
import { useSettings } from '@/lib/settings';
import { STYLES } from '@/lib/styles';
import ChartLegend from './ChartLegend';
import TfBadge from './TfBadge';
import TradeChart from './TradeChart';

/**
 * ภาพกราฟประกอบบทเรียน/ท่า
 * รูปแบบราคาใช้ได้ทุก TF จึงเปลี่ยนป้าย TF ตามสไตล์ที่เลือก (เมื่อภาพระบุบทบาทของ TF)
 */
export default function ChartFigure({ figure }: { figure: FigureData }) {
  const { style } = useSettings();
  const base = useMemo(() => generate(figure.spec), [figure.spec]);
  const factor = factorBetween(figure.spec.baseTF, figure.view);
  const candles = useMemo(() => aggregate(base.slice(0, figure.revealTo + 1), factor), [base, figure.revealTo, factor]);

  const role = figure.role;
  const tf = role ? STYLES[style][role] : figure.view;

  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border border-(--hair) bg-black/40">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
        <TfBadge tf={tf} role={role} />
        <ChartLegend annotations={figure.annotations} />
      </div>
      <div className="px-1 py-1">
        <TradeChart candles={candles} factor={factor} annotations={figure.annotations} window={figure.window} label={figure.caption} />
      </div>
      <figcaption className="border-t border-(--hair) px-3 py-2 text-[13px] leading-relaxed text-muted-foreground">{figure.caption}</figcaption>
    </figure>
  );
}

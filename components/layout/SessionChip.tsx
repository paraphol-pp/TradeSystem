'use client';

import { activeWindows, isMarketClosed, thaiClock } from '@/lib/session';
import { useNow } from '@/lib/use-now';
import { cn } from '@/lib/utils';

/** เวลาไทยและช่วงตลาดตอนนี้ */
export default function SessionChip() {
  const now = useNow();
  const closed = now ? isMarketClosed(now) : false;
  const active = now ? activeWindows(now) : [];
  const label = !now ? '' : closed ? 'ตลาดปิด' : active.length ? active.map((w) => w.label).join(' · ') : 'นอกช่วงหลัก';

  return (
    <div className="flex h-8 shrink-0 items-center gap-2 rounded-xl border border-(--hair) bg-white/[0.02] px-2.5 text-xs pointer-coarse:h-11" title="เวลาไทย · ช่วงตลาด (อิงเวลานิวยอร์ก)">
      <i className={cn('size-1.5 shrink-0 rounded-full', closed ? 'bg-rose-400' : active.length ? 'status-dot bg-emerald-400 text-emerald-400' : 'bg-white/35')} />
      <span className="tabular w-10 font-medium">{now ? thaiClock(now) : '--:--'}</span>
      <span className="whitespace-nowrap text-muted-foreground">{label}</span>
    </div>
  );
}

'use client';

import { KILLZONES, NEWS_TIMES, activeWindows, nyToThai } from '@/lib/session';
import { useNow } from '@/lib/use-now';
import { cn } from '@/lib/utils';

/** ช่วงเวลาตลาดของวันนี้เป็นเวลาไทย (คำนวณจากเวลานิวยอร์ก จึงตาม DST เอง) */
export default function SessionTable() {
  const now = useNow();
  const active = new Set(now ? activeWindows(now).map((w) => w.id) : []);
  const at = (h: number, m: number) => (now ? nyToThai(now, h, m) : '--:--');

  return (
    <div>
      <ul className="divide-y divide-white/10">
        {KILLZONES.map((w) => (
          <li key={w.id} className="flex items-center justify-between gap-3 py-2 text-[13px]">
            <span className={cn('flex items-center gap-2', active.has(w.id) ? 'font-medium text-foreground' : 'text-muted-foreground')}>
              <i className={cn('size-1.5 rounded-full', active.has(w.id) ? 'status-dot bg-emerald-400 text-emerald-400' : 'bg-white/20')} />
              {w.label}
            </span>
            <span className="tabular">{at(...w.start)}–{at(...w.end)}</span>
          </li>
        ))}
        {NEWS_TIMES.map((n) => (
          <li key={n.id} className="flex items-center justify-between gap-3 py-2 text-[13px] text-amber-200">
            <span>{n.label} (เฉพาะวันที่มีประกาศ)</span>
            <span className="tabular">{at(...n.at)}</span>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        เวลาไทย · ช่วงเหล่านี้เป็นธรรมเนียมของสาย ICT แต่ละแหล่งให้เวลาต่างกันเล็กน้อย · เช็กวันประกาศที่{' '}
        <a className="underline underline-offset-2" href="https://www.bls.gov/schedule/" target="_blank" rel="noreferrer">BLS</a> และ{' '}
        <a className="underline underline-offset-2" href="https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm" target="_blank" rel="noreferrer">FOMC</a>
      </p>
    </div>
  );
}

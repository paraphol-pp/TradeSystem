'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { Market, Sketch } from '@/content/situations';
import { cn } from '@/lib/utils';
import SketchArt from './SketchArt';

interface MarketCard {
  id: Market;
  title: string;
  hint: string;
  sketch: Sketch;
  situations: { id: string; title: string; hint: string; sketch: Sketch }[];
}

const card = 'flex h-full w-full min-w-0 flex-col gap-2 rounded-xl border p-3 text-left transition-colors';

function Heading({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <h2 className="mb-2 flex items-center gap-2.5 text-[15px] font-semibold">
      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-black">{n}</span>
      {children}
    </h2>
  );
}

/** คลิก 1: รูปทรง TF ใหญ่ → คลิก 2: ราคาอยู่ตรงไหน → คลิก 3: การ์ดคำตอบ */
export default function FinderFlow({ markets }: { markets: MarketCard[] }) {
  const [selected, setSelected] = useState<Market | null>(null);
  const market = markets.find((m) => m.id === selected);

  return (
    <div className="space-y-5">
      <section>
        <Heading n={1}>ดู TF ใหญ่ กราฟหน้าตาแบบไหน?</Heading>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {markets.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={selected === m.id}
              onClick={() => setSelected(m.id)}
              className={cn(card, selected === m.id ? 'border-white/60 bg-white/[0.08]' : 'border-(--hair) bg-white/[0.02] hover:border-(--hair-strong)')}
            >
              <SketchArt sketch={m.sketch} className="h-20 w-full" />
              <span className="text-sm font-semibold">{m.title}</span>
              <span className="text-xs text-muted-foreground">{m.hint}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-live="polite">
        <Heading n={2}>ตอนนี้ราคาอยู่ตรงไหน?</Heading>
        {!market ? (
          <p className="hatch rounded-xl border border-(--hair) p-6 text-center text-sm text-muted-foreground">เลือกรูปกราฟในข้อ 1 ก่อน</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-5">
            {market.situations.map((s) => (
              <li key={s.id}>
                <Link href={`/finder/${s.id}`} className={cn(card, 'group border-(--hair) bg-white/[0.02] hover:border-(--hair-strong) hover:bg-white/[0.05]')}>
                  <SketchArt sketch={s.sketch} className="h-20 w-full" />
                  <span className="text-sm font-semibold leading-snug">{s.title}</span>
                  <span className="flex flex-1 items-end justify-between gap-2 text-xs text-muted-foreground">
                    {s.hint}
                    <ArrowRight className="size-4 shrink-0 group-hover:text-foreground" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

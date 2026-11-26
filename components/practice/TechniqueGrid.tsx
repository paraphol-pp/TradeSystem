'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { usePassed } from '@/lib/study-store';

export interface TechniqueCard {
  id: string;
  name: string;
  summary: string;
  drills: string[];
}

export default function TechniqueGrid({ cards }: { cards: TechniqueCard[] }) {
  const passed = usePassed();
  return (
    <ul className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((c) => {
        const done = c.drills.filter((id) => passed.includes(id)).length;
        return (
          <li key={c.id} className="min-w-0">
            <Link href={`/practice/${c.id}`} className="group flex h-full flex-col gap-1.5 rounded-xl border border-(--hair) bg-white/[0.02] p-4 transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
              <span className="flex items-start justify-between gap-2">
                <span className="text-sm font-semibold">{c.name}</span>
                <ArrowRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
              </span>
              <span className="text-[13px] leading-relaxed text-muted-foreground">{c.summary}</span>
              <span className={`tabular mt-auto pt-1 text-[11px] ${done === c.drills.length ? 'text-emerald-300' : 'text-muted-foreground'}`}>ผ่านแล้ว {done} / {c.drills.length} ด่าน</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

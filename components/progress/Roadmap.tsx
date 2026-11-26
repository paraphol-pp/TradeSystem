'use client';

import Link from 'next/link';
import { Check } from 'lucide-react';
import { findLesson, findSetup } from '@/content/meta';
import { ROADMAP } from '@/content/roadmap';
import { toggleStep, useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

const chip = 'flex min-h-9 items-center gap-1.5 rounded-lg border border-(--hair) px-2.5 text-xs transition-colors hover:border-(--hair-strong) hover:text-foreground pointer-coarse:min-h-11';

export default function Roadmap() {
  const { steps, lessons } = useProgress();
  const current = ROADMAP.findIndex((_, i) => !steps.includes(i));

  return (
    <div className="space-y-2.5">
      <p className="tabular text-xs text-muted-foreground">ผ่านแล้ว {steps.length} จาก {ROADMAP.length} ขั้น</p>
      <ol className="space-y-2.5">
        {ROADMAP.map((step, i) => {
          const done = steps.includes(i);
          return (
            <li key={step.title} className={cn('flex gap-3 rounded-xl border p-4', i === current ? 'border-white/40 bg-white/[0.05]' : 'border-(--hair) bg-white/[0.02]')}>
              <button
                type="button"
                aria-pressed={done}
                aria-label={`ขั้น ${i + 1} ${done ? 'ผ่านแล้ว' : 'ยังไม่ผ่าน'}`}
                onClick={() => toggleStep(i)}
                className={cn('tabular grid size-8 shrink-0 place-items-center rounded-full border text-xs font-bold pointer-coarse:size-11', done ? 'border-emerald-400 bg-emerald-400 text-black' : 'border-white/40')}
              >
                {done ? <Check className="size-4" /> : i + 1}
              </button>
              <div className="min-w-0 flex-1">
                <h2 className="text-[15px] font-semibold leading-snug">
                  {step.title}
                  {i === current && <span className="ml-2 rounded-full border border-white/30 px-2 py-0.5 text-[11px] font-normal">ตอนนี้</span>}
                </h2>
                <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{step.todo}</p>
                <p className="mt-1 text-xs text-muted-foreground">ผ่านเมื่อ: <span className="text-foreground">{step.done}</span></p>
                <div className="mt-2 flex flex-wrap gap-2 text-muted-foreground">
                  {step.lessons.map((id) => (
                    <Link key={id} href={`/learn/${id}`} className={chip}>
                      {lessons.includes(id) && <Check className="size-3.5 text-emerald-300" aria-label="อ่านแล้ว" />}
                      บท: {findLesson(id)!.title}
                    </Link>
                  ))}
                  {step.setups.map((id) => (
                    <Link key={id} href={`/setups/${id}`} className={chip}>ท่า: {findSetup(id)!.name}</Link>
                  ))}
                  {step.links.map((link) => (
                    <Link key={link.href} href={link.href} className={chip}>{link.label}</Link>
                  ))}
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <p className="text-xs text-muted-foreground">กดวงกลมเพื่อติ๊กว่าผ่านขั้นนั้น (เก็บในเบราว์เซอร์นี้เท่านั้น)</p>
    </div>
  );
}

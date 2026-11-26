'use client';

import { useState } from 'react';
import { Check } from 'lucide-react';
import type { Drill } from '@/lib/content-types';
import { usePassed } from '@/lib/study-store';
import { cn } from '@/lib/utils';
import PracticeBoard from './PracticeBoard';

/** เลือกด่านของวิชาเดียวกัน ด่านที่เคยผ่านมีเครื่องหมายถูก */
export default function DrillTabs({ drills }: { drills: Drill[] }) {
  const [index, setIndex] = useState(0);
  const passed = usePassed();
  const drill = drills[index];
  return (
    <div className="min-w-0 space-y-3">
      <div className="flex flex-wrap gap-2" role="group" aria-label="เลือกด่าน">
        {drills.map((d, i) => (
          <button
            key={d.id}
            type="button"
            aria-pressed={i === index}
            onClick={() => setIndex(i)}
            className={cn('flex min-h-11 items-center gap-1.5 rounded-xl border px-3 text-[13px]', i === index ? 'border-white bg-white font-semibold text-black' : 'border-(--hair-strong) hover:bg-white/[0.06]')}
          >
            ด่าน {i + 1}
            {passed.includes(d.id) && <Check className={cn('size-3.5', i === index ? 'text-emerald-600' : 'text-emerald-300')} aria-label="เคยผ่านแล้ว" />}
          </button>
        ))}
      </div>
      <PracticeBoard key={drill.id} drill={drill} />
    </div>
  );
}

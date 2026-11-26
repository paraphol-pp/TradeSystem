'use client';

import { Check } from 'lucide-react';
import { toggleLesson, useProgress } from '@/lib/progress';
import { cn } from '@/lib/utils';

export default function LessonDone({ id }: { id: string }) {
  const done = useProgress().lessons.includes(id);
  return (
    <button
      type="button"
      aria-pressed={done}
      onClick={() => toggleLesson(id)}
      className={cn('flex min-h-12 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors', done ? 'border-emerald-400/50 bg-emerald-400/10 text-emerald-200' : 'border-white/40 bg-white text-black')}
    >
      <Check className="size-4" /> {done ? 'อ่านแล้ว' : 'ติ๊กว่าอ่านจบแล้ว'}
    </button>
  );
}

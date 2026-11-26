'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { findLesson, findSetup } from '@/content/meta';
import { ROADMAP } from '@/content/roadmap';
import { useProgress } from '@/lib/progress';

/** ขั้นถัดไปของ roadmap บน Dashboard */
export default function NextStep() {
  const { steps, lessons } = useProgress();
  const index = ROADMAP.findIndex((_, i) => !steps.includes(i));
  if (index < 0) return <p className="text-sm text-muted-foreground">ผ่านครบทุกขั้นแล้ว กลับมาทบทวนจากหน้า “เจอกราฟแบบนี้” และเคสได้ตลอด</p>;

  const step = ROADMAP[index];
  const unread = step.lessons.find((id) => !lessons.includes(id));
  const next = unread
    ? { href: `/learn/${unread}`, label: `อ่านบท: ${findLesson(unread)!.title}` }
    : step.setups[0]
      ? { href: `/setups/${step.setups[0]}`, label: `ดูท่า: ${findSetup(step.setups[0])!.name}` }
      : step.links[0] ?? { href: '/start', label: 'ติ๊กว่าผ่านขั้นนี้' };

  return (
    <div>
      <div className="mono-label">ขั้นที่ {index + 1} จาก {ROADMAP.length}</div>
      <h2 className="mt-2 text-xl font-semibold">{step.title}</h2>
      <p className="mt-1 text-[13.5px] leading-relaxed text-muted-foreground">{step.todo}</p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link href={next.href} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black">
          {next.label} <ArrowRight className="size-4" />
        </Link>
        <Link href="/start" className="inline-flex min-h-11 items-center text-[13px] underline underline-offset-2">ดูทั้งเส้นทาง</Link>
      </div>
    </div>
  );
}

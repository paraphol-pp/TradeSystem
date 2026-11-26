import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { PageHeader } from './blocks';

/** หน้าที่ยังไม่ถึงเฟสทำ: บอกว่าจะมีอะไร และพาไปส่วนที่ใช้ได้แล้ว */
export default function ComingSoon({ label, title, phase, items, back }: { label: string; title: string; phase: number; items: string[]; back?: { href: string; label: string } }) {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label={label} title={title} back={back} />
      <div className="hatch rounded-2xl border border-white/10 p-6 sm:p-10">
        <div className="mx-auto max-w-lg rounded-xl border border-(--hair-strong) bg-black/80 p-5">
          <div className="mono-label">กำลังจัดทำ · Phase {phase}</div>
          <ul className="mt-3 space-y-2">
            {items.map((item) => (
              <li key={item} className="flex gap-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-white/40" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <Link href="/start" className="mt-4 inline-flex min-h-11 items-center gap-2 text-[13px] font-medium underline-offset-2 hover:underline">
            ตอนนี้เรียนตามเส้นทางได้แล้ว <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

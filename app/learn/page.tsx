import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Callout, PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { LESSONS } from '@/content/meta';

export const metadata: Metadata = { title: 'บทเรียน' };

export default function LearnPage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ความรู้" title="บทเรียนพื้นฐาน" summary="อ่านเรียงตามเลขได้เลย แต่ละบทมีกราฟและขั้นตอนการตี" />
      <Callout tone="tip">คำศัพท์และวิธีตีในเว็บนี้เป็น &quot;นิยามที่เว็บนี้ใช้&quot; ให้ตรงกันทั้งเว็บ ที่อื่นอาจสอนต่างออกไป</Callout>
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {LESSONS.map((lesson, i) => {
          const body = (
            <>
              <span className="tabular grid size-9 place-items-center rounded-xl border border-(--hair-strong) bg-white/[0.05] text-sm font-semibold">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold tracking-tight">{lesson.title}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{lesson.short}</span>
              </span>
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                {lesson.ready ? 'พร้อมอ่าน' : 'กำลังจัดทำ'}
                {lesson.ready && <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />}
              </span>
            </>
          );
          return (
            <li key={lesson.id}>
              {lesson.ready ? (
                <Link href={`/learn/${lesson.id}`} className="group flex h-full flex-col gap-3 rounded-xl border border-white/30 bg-white/[0.04] p-4 transition-colors hover:bg-white/[0.08]">{body}</Link>
              ) : (
                <div className="flex h-full flex-col gap-3 rounded-xl border border-(--hair) bg-white/[0.01] p-4 opacity-55">{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

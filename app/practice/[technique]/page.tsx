import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PageHeader, Points, SectionCard } from '@/components/guide/blocks';
import TfText from '@/components/guide/TfText';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import DrillTabs from '@/components/practice/DrillTabs';
import GuidePlayer from '@/components/practice/GuidePlayer';
import { drillsOf } from '@/content/practice';
import { TECHNIQUES, findTechnique } from '@/content/techniques';
import { findTool } from '@/content/tools';

export const generateStaticParams = () => TECHNIQUES.map((t) => ({ technique: t.id }));

export async function generateMetadata({ params }: { params: Promise<{ technique: string }> }): Promise<Metadata> {
  return { title: findTechnique((await params).technique)?.name };
}

const chip = 'inline-flex min-h-11 items-center rounded-xl border border-(--hair) px-3 text-[13px] transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]';

export default async function TechniquePage({ params }: { params: Promise<{ technique: string }> }) {
  const technique = findTechnique((await params).technique);
  if (!technique) notFound();
  const drills = drillsOf(technique.id);
  const position = TECHNIQUES.indexOf(technique);
  const prev = TECHNIQUES[position - 1];
  const next = TECHNIQUES[position + 1];
  const tool = findTool(technique.tool)!;
  const rows = [
    ['ดูอะไรก่อน', technique.look],
    ['วัดจากไหนถึงไหน', technique.measure],
    ['ลากไปถึงไหน', technique.extend],
    ['ตีกี่อัน', technique.count],
    ['เลิกใช้เมื่อไร', technique.remove],
  ];

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="สนามฝึก" title={technique.name} summary={technique.summary} back={{ href: '/practice', label: 'วิชาทั้งหมด' }} />

      <div className="max-w-4xl space-y-4">
        <SectionCard title="วิธีตี">
          <dl className="space-y-2">
            {rows.map(([term, value]) => (
              <div key={term} className="grid gap-1 rounded-xl border border-(--hair) bg-black/30 p-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-3">
                <dt className="text-[13px] font-semibold">{term}</dt>
                <dd className="text-[13.5px] leading-relaxed text-muted-foreground"><TfText text={value} /></dd>
              </div>
            ))}
          </dl>
        </SectionCard>

        {/* ใช้ด่านสุดท้ายเป็นตัวอย่าง จะได้ไม่เฉลยด่านแรกที่กำลังจะฝึก */}
        <SectionCard title="ตัวอย่างทีละขั้น">
          <GuidePlayer drill={drills[drills.length - 1]} />
        </SectionCard>

        <SectionCard title="ลองตีเอง">
          <DrillTabs key={technique.id} drills={drills} />
        </SectionCard>

        <SectionCard title="พลาดบ่อย">
          <Points items={technique.mistakes} />
        </SectionCard>

        <SectionCard title="เรียนต่อ">
          <ul className="flex flex-wrap gap-2">
            <li><Link href={`/tools/${tool.id}`} className={chip}>วิธีใช้ใน TradingView: {tool.name}</Link></li>
            <li><Link href={technique.lessonHref} className={chip}>อ่านเนื้อหาที่เกี่ยวข้อง</Link></li>
            <li><Link href="/quiz" className={chip}>ทำแบบทดสอบ</Link></li>
          </ul>
        </SectionCard>

        <div className="flex flex-wrap items-stretch justify-between gap-3 pt-1">
          {prev ? <PageLink href={`/practice/${prev.id}`} hint="ก่อนหน้า" title={prev.name} /> : <span />}
          {next ? <PageLink href={`/practice/${next.id}`} hint="ถัดไป" title={next.name} forward /> : <span />}
        </div>
      </div>
    </div>
  );
}

function PageLink({ href, hint, title, forward = false }: { href: string; hint: string; title: string; forward?: boolean }) {
  return (
    <Link href={href} className="group flex min-h-12 min-w-0 items-center gap-3 rounded-xl border border-(--hair) bg-white/[0.02] px-4 py-2 transition-colors hover:bg-white/[0.05]">
      {!forward && <ChevronLeft className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />}
      <span className="min-w-0">
        <span className="mono-label block">{hint}</span>
        <span className="block truncate text-sm font-medium">{title}</span>
      </span>
      {forward && <ChevronRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />}
    </Link>
  );
}

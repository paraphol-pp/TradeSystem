import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import ChartFigure from '@/components/chart/ChartFigure';
import { Callout, DoDont, PageHeader, Points, Prose, SectionCard, Steps, Toc } from '@/components/guide/blocks';
import ComingSoon from '@/components/guide/ComingSoon';
import TfText from '@/components/guide/TfText';
import SessionTable from '@/components/home/SessionTable';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import LessonDone from '@/components/progress/LessonDone';
import ToolLinks from '@/components/tools/ToolLinks';
import { LESSON_CONTENT } from '@/content/lessons';
import { findLesson, LESSONS } from '@/content/meta';

export const generateStaticParams = () => LESSONS.map((l) => ({ topic: l.id }));

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }): Promise<Metadata> {
  return { title: findLesson((await params).topic)?.title };
}

export default async function LessonPage({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const meta = findLesson(topic);
  if (!meta) notFound();
  const lesson = LESSON_CONTENT[meta.id];
  const back = { href: '/learn', label: 'บทเรียนทั้งหมด' };
  if (!lesson) return <ComingSoon label="บทเรียน" title={meta.title} phase={2} back={back} items={[meta.short]} />;
  const position = LESSONS.findIndex((l) => l.id === meta.id);
  const prev = LESSONS[position - 1];
  const next = LESSONS[position + 1];

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="บทเรียน" title={meta.title} summary={<TfText text={lesson.summary} />} back={back} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <Toc items={[...lesson.sections.map((s) => ({ id: s.id, title: s.title })), { id: 'do-dont', title: 'ควรทำ / อย่าทำ' }]} />
        <div className="min-w-0 max-w-4xl space-y-4">
          {lesson.sections.map((section, i) => (
            <SectionCard key={section.id} n={i + 1} id={section.id} title={section.title}>
              {section.intro && <Prose text={section.intro} />}
              {section.figure && <ChartFigure figure={section.figure} />}
              {section.secondFigure && <ChartFigure figure={section.secondFigure} />}
              {section.widget === 'sessions' && <SessionTable />}
              {section.steps && <Steps items={section.steps} />}
              {section.points && <Points items={section.points} />}
              {section.tip && <Callout tone="tip"><TfText text={section.tip} /></Callout>}
              {section.warn && <Callout tone="warn"><TfText text={section.warn} /></Callout>}
            </SectionCard>
          ))}

          <div id="do-dont" className="scroll-mt-28">
            <DoDont dos={lesson.dos} donts={lesson.donts} />
          </div>

          <ToolLinks lesson={meta.id} />

          <div className="flex flex-wrap items-stretch justify-between gap-3 pt-1">
            {prev ? <PageLink href={`/learn/${prev.id}`} hint="บทก่อนหน้า" title={prev.title} /> : <span />}
            <LessonDone id={meta.id} />
            {next ? <PageLink href={`/learn/${next.id}`} hint="บทถัดไป" title={next.title} forward /> : <span />}
          </div>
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

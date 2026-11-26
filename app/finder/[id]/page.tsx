import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, Ban, ClipboardCheck, Clock, Target } from 'lucide-react';
import ChartFigure from '@/components/chart/ChartFigure';
import { PageHeader, SectionCard, Steps } from '@/components/guide/blocks';
import TfTable from '@/components/guide/TfTable';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { casesOf } from '@/content/cases';
import { findSetup, VERDICT_LABEL } from '@/content/meta';
import { findSituation, SITUATIONS } from '@/content/situations';

export const generateStaticParams = () => SITUATIONS.map((s) => ({ id: s.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: findSituation((await params).id)?.title };
}

export default async function SituationPage({ params }: { params: Promise<{ id: string }> }) {
  const situation = findSituation((await params).id);
  if (!situation) notFound();

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="เจอกราฟแบบนี้" title={situation.title} summary={situation.hint} back={{ href: '/finder', label: 'เลือกสถานการณ์ใหม่' }} />
      <div className="max-w-4xl space-y-4">
        <ChartFigure figure={situation.figure} />

        <SectionCard title="ดู TF ไหน">
          <TfTable />
        </SectionCard>

        <SectionCard title="ตีอะไร ตามลำดับ">
          <Steps items={situation.draw} />
        </SectionCard>

        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Clock className="size-4" /> รออะไร / ทำอะไร</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{situation.wait}</p>
          </div>
          <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold"><Target className="size-4" /> SL / TP</h2>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{situation.plan}</p>
          </div>
        </div>

        <div className="rounded-xl border border-rose-400/30 bg-rose-400/5 p-4">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-rose-300"><Ban className="size-4" /> ห้าม</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-rose-100">{situation.dont}</p>
        </div>

        {situation.setups.length > 0 && (
          <SectionCard title="ท่าที่ใช้ได้ และเคสตัวอย่าง">
            <ul className="space-y-2">
              {situation.setups.map((id) => (
                <li key={id} className="rounded-xl border border-(--hair) bg-white/[0.02] p-3">
                  <Link href={`/setups/${id}`} className="group flex min-h-11 items-center justify-between gap-3 text-sm font-semibold">
                    {findSetup(id)!.name}
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                  </Link>
                  <div className="flex flex-wrap gap-2">
                    {casesOf(id).map((c) => (
                      <Link key={c.id} href={`/cases/${c.id}`} className="flex min-h-9 items-center rounded-lg border border-(--hair) px-2.5 text-xs text-muted-foreground hover:text-foreground pointer-coarse:min-h-11">
                        เคส{VERDICT_LABEL[c.verdict]}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>
        )}

        <Link href="/checklist" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-(--hair-strong) px-4 text-sm font-medium hover:bg-white/[0.06]">
          <ClipboardCheck className="size-4" /> ไปเช็กลิสต์ก่อนเข้า
        </Link>
      </div>
    </div>
  );
}

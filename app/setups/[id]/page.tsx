import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, PencilRuler } from 'lucide-react';
import ChartFigure from '@/components/chart/ChartFigure';
import { Callout, DoDont, PageHeader, Points, Prose, SectionCard, Toc } from '@/components/guide/blocks';
import ComingSoon from '@/components/guide/ComingSoon';
import TfTable from '@/components/guide/TfTable';
import TfText from '@/components/guide/TfText';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import ToolLinks from '@/components/tools/ToolLinks';
import { casesOf } from '@/content/cases';
import { findSetup, LEVEL_LABEL, SETUPS, VERDICT_LABEL } from '@/content/meta';
import { SETUP_CONTENT } from '@/content/setups';
import { SETUP_TECHNIQUES, findTechnique } from '@/content/techniques';
import { STYLES } from '@/lib/styles';

export const generateStaticParams = () => SETUPS.map((s) => ({ id: s.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: findSetup((await params).id)?.name };
}

const SECTIONS = [
  { id: 'tf', title: 'ดู TF ไหน' },
  { id: 'steps', title: 'วิธีตีทีละขั้น' },
  { id: 'plan', title: 'เข้า / SL / TP' },
  { id: 'mistakes', title: 'พลาดบ่อย' },
  { id: 'cases', title: 'เคสตัวอย่าง' },
];

export default async function SetupPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const meta = findSetup(id);
  if (!meta) notFound();
  const setup = SETUP_CONTENT[meta.id];
  const back = { href: '/setups', label: 'ท่าทั้งหมด' };
  if (!setup) return <ComingSoon label="ท่าเทรด" title={meta.name} phase={2} back={back} items={[meta.short, 'วิธีตีทีละขั้นพร้อมกราฟ', 'เคสชนะ แพ้ และไม่ควรเข้า']} />;

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ท่าเทรด" title={meta.name} summary={<TfText text={setup.summary} />} back={back}>
        <p className="mt-2 text-xs text-muted-foreground">ระดับ: {LEVEL_LABEL[meta.level]} · <TfText text={setup.market} /></p>
      </PageHeader>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <Toc items={SECTIONS} />
        <div className="min-w-0 max-w-4xl space-y-4">
          <SectionCard id="tf" title="ดู TF ไหน">
            <TfTable />
          </SectionCard>

          <div id="steps" className="scroll-mt-28 space-y-4">
            {setup.steps.map((step, i) => (
              <SectionCard key={step.title} n={i + 1} title={step.title}>
                <Prose text={step.text} />
                <ChartFigure figure={step.figure} />
              </SectionCard>
            ))}
          </div>

          <SectionCard id="plan" title="เงื่อนไขเข้า และแผนออเดอร์">
            <Points items={setup.conditions.map((c) => c.label)} />
            <dl className="grid gap-2 sm:grid-cols-2">
              {[
                { term: 'Entry', value: setup.entry },
                { term: 'Stop Loss', value: setup.sl },
                { term: 'Take Profit', value: setup.tp },
                { term: 'ยกเลิกแผนเมื่อ', value: setup.cancel },
              ].map(({ term, value }) => (
                <div key={term} className="rounded-xl border border-(--hair) bg-black/30 p-3">
                  <dt className="mono-label">{term}</dt>
                  <dd className="mt-2 text-[13.5px] leading-relaxed"><TfText text={value} /></dd>
                </div>
              ))}
            </dl>
            <Callout tone="warn">เงื่อนไขไม่ครบแม้ข้อเดียว = ไม่เข้า</Callout>
          </SectionCard>

          <div id="mistakes" className="scroll-mt-28 space-y-3">
            <SectionCard title="พลาดบ่อย">
              <Points items={setup.mistakes} />
            </SectionCard>
            <DoDont dos={setup.dos} donts={setup.donts} />
          </div>

          <ToolLinks setup={meta.id} />

          <SectionCard id="cases" title="เคสตัวอย่าง">
            <ul className="space-y-2">
              {casesOf(meta.id).map((c) => (
                <li key={c.id}>
                  <Link href={`/cases/${c.id}`} className="group flex min-h-14 items-center gap-3 rounded-xl border border-(--hair) bg-white/[0.02] px-3 py-2.5 transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium">{c.title}</span>
                      <span className="block text-xs text-muted-foreground">{STYLES[c.style].label} · {c.side === 'long' ? 'buy' : 'sell'} · {VERDICT_LABEL[c.verdict]}</span>
                    </span>
                    <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex flex-wrap gap-2">
              {SETUP_TECHNIQUES[meta.id].map((t) => (
                <Link key={t} href={`/practice/${t}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-black">
                  <PencilRuler className="size-4" /> ฝึก {findTechnique(t)!.name}
                </Link>
              ))}
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

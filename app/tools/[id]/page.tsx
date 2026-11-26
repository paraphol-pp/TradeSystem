import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react';
import ChartFigure from '@/components/chart/ChartFigure';
import { PageHeader, Points, Prose, SectionCard, Steps } from '@/components/guide/blocks';
import TfText from '@/components/guide/TfText';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import ClickDemo from '@/components/tools/ClickDemo';
import CopyCode from '@/components/tools/CopyCode';
import { LESSONS, SETUPS } from '@/content/meta';
import { TOOLS, findTool } from '@/content/tools';

export const generateStaticParams = () => TOOLS.map((t) => ({ id: t.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: findTool((await params).id)?.name };
}

const chip = 'inline-flex min-h-11 items-center rounded-xl border border-(--hair) px-3 text-[13px] transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]';

export default async function ToolPage({ params }: { params: Promise<{ id: string }> }) {
  const tool = findTool((await params).id);
  if (!tool) notFound();
  const position = TOOLS.indexOf(tool);
  const prev = TOOLS[position - 1];
  const next = TOOLS[position + 1];
  const everySetup = tool.setups.length === SETUPS.length;
  const lessons = LESSONS.filter((l) => tool.lessons.includes(l.id));
  const setups = everySetup ? [] : SETUPS.filter((s) => tool.setups.includes(s.id));

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="เครื่องมือ TradingView" title={tool.name} summary={<TfText text={tool.summary} />} back={{ href: '/tools', label: 'เครื่องมือทั้งหมด' }}>
        <p className="mono-label mt-2">{tool.tvName}</p>
      </PageHeader>

      <div className="max-w-4xl space-y-4">
        <SectionCard title="อยู่ตรงไหน">
          <Prose text={tool.where} />
          {tool.shortcut && (
            <p className="text-[13.5px]">
              ปุ่มลัด <kbd className="ml-1 rounded-md border border-(--hair-strong) bg-white/[0.06] px-2 py-1 font-mono text-xs">{tool.shortcut}</kbd>
            </p>
          )}
        </SectionCard>

        {tool.demo && (
          <SectionCard title="ดูทีละคลิก">
            <Prose text="จุดสีส้มคือตำแหน่งที่ต้องคลิกตามลำดับ กดปุ่ม **คลิกถัดไป** เพื่อดูทีละจุด" />
            <ClickDemo key={tool.id} demo={tool.demo} label={`ตัวอย่างการใช้ ${tool.tvName}`} />
          </SectionCard>
        )}

        {tool.figure && (
          <SectionCard title="หน้าตาบนกราฟ">
            <ChartFigure figure={tool.figure} />
          </SectionCard>
        )}

        <SectionCard title="วิธีใช้ใน TradingView">
          <Steps items={tool.how} />
        </SectionCard>

        {tool.code && (
          <SectionCard title={tool.code.title}>
            <Prose text={tool.code.intro} />
            <CopyCode code={tool.code.body} />
          </SectionCard>
        )}

        {tool.settings && (
          <SectionCard title="ตั้งค่าและเคล็ดลับ">
            <Points items={tool.settings} />
          </SectionCard>
        )}

        <SectionCard title="พลาดบ่อย">
          <Points items={tool.mistakes} />
        </SectionCard>

        {(everySetup || setups.length > 0 || lessons.length > 0) && (
          <SectionCard title="ใช้กับ">
            <ul className="flex flex-wrap gap-2">
              {everySetup && <li><Link href="/setups" className={chip}>ทุกท่าเทรด</Link></li>}
              {setups.map((s) => <li key={s.id}><Link href={`/setups/${s.id}`} className={chip}>ท่า {s.name}</Link></li>)}
              {lessons.map((l) => <li key={l.id}><Link href={`/learn/${l.id}`} className={chip}>บท {l.title}</Link></li>)}
            </ul>
          </SectionCard>
        )}

        <p className="text-xs leading-relaxed text-muted-foreground">
          ชื่อเมนูอ้างอิง TradingView บนคอมพิวเตอร์ อาจเปลี่ยนตามเวอร์ชัน
          {tool.doc && (
            <>
              {' · '}
              <a href={tool.doc} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4 hover:text-foreground">
                หน้าช่วยเหลือของ TradingView <ExternalLink className="size-3" aria-hidden />
              </a>
            </>
          )}
        </p>

        <div className="flex flex-wrap items-stretch justify-between gap-3 pt-1">
          {prev ? <PageLink href={`/tools/${prev.id}`} hint="ก่อนหน้า" title={prev.name} /> : <span />}
          {next ? <PageLink href={`/tools/${next.id}`} hint="ถัดไป" title={next.name} forward /> : <span />}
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

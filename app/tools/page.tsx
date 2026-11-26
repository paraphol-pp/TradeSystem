import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight, MousePointerClick } from 'lucide-react';
import { Callout, PageHeader, SectionCard } from '@/components/guide/blocks';
import TfText from '@/components/guide/TfText';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import ScreenMap from '@/components/tools/ScreenMap';
import { TOOL_GROUPS, TOOLS, WORKFLOW, findTool } from '@/content/tools';

export const metadata: Metadata = { title: 'เครื่องมือ TradingView' };

export default function ToolsPage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="เครื่องมือ TradingView" title="เครื่องมือไหน ใช้ยังไง" summary="อยู่ตรงไหน คลิกจุดไหนบนกราฟ ตั้งค่าอะไร และใช้กับท่าอะไร" />

      <div className="max-w-5xl space-y-4">
        <SectionCard title="หน้าจอ TradingView มีอะไรอยู่ตรงไหน">
          <ScreenMap />
        </SectionCard>

        <SectionCard title="ตีกราฟหนึ่งรอบ ใช้ตามลำดับนี้">
          <ol className="space-y-2">
            {WORKFLOW.map((step, i) => (
              <li key={step.text}>
                <Link href={`/tools/${step.tool}`} className="group flex min-h-12 items-center gap-3 rounded-xl border border-(--hair) bg-black/30 px-3 py-2 transition-colors hover:border-(--hair-strong)">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-black">{i + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13.5px] leading-relaxed"><TfText text={step.text} /></span>
                    <span className="block text-xs text-muted-foreground">{findTool(step.tool)!.tvName}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground group-hover:text-foreground" />
                </Link>
              </li>
            ))}
          </ol>
        </SectionCard>

        {TOOL_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <h2 id={`group-${group.id}`} className="text-[15px] font-semibold">{group.title}</h2>
            <p className="text-xs text-muted-foreground">{group.hint}</p>
            <ul className="mt-2 grid gap-3 sm:grid-cols-2">
              {TOOLS.filter((t) => t.group === group.id).map((t) => (
                <li key={t.id} className="min-w-0">
                  <Link href={`/tools/${t.id}`} className="group flex h-full flex-col gap-1.5 rounded-xl border border-(--hair) bg-white/[0.02] p-4 transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
                    <span className="text-sm font-semibold">{t.name}</span>
                    <span className="mono-label">{t.tvName}</span>
                    <span className="text-[13px] leading-relaxed text-muted-foreground"><TfText text={t.summary.replace(/\[\[[a-z0-9-]+\|([^\]]+)\]\]/g, '$1')} /></span>
                    <span className="mt-auto flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                      {t.demo && (
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#ff9f43]/40 px-1.5 py-0.5 text-[#ffbd7a]">
                          <MousePointerClick className="size-3" aria-hidden /> ดูทีละคลิก
                        </span>
                      )}
                      {t.shortcut && <span className="rounded-md border border-(--hair) px-1.5 py-0.5">{t.shortcut}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <Callout tone="tip">
          กด <b>Ctrl + /</b> (Mac: ⌘ + /) ใน TradingView เพื่อดูปุ่มลัดทั้งหมด · ขั้นตอนในหน้านี้อ้างอิงเว็บบนคอมพิวเตอร์ แอปมือถือและเวอร์ชันใหม่อาจต่างออกไป เว็บนี้ไม่เกี่ยวข้องกับ TradingView
        </Callout>
      </div>
    </div>
  );
}

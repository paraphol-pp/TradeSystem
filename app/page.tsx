import Link from 'next/link';
import { ArrowRight, CandlestickChart, ClipboardCheck, Compass, Library, PencilRuler, PenTool } from 'lucide-react';
import { PageHeader } from '@/components/guide/blocks';
import SessionTable from '@/components/home/SessionTable';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import NextStep from '@/components/progress/NextStep';
import WeakSpots from '@/components/progress/WeakSpots';
import { Panel } from '@/components/ui/Panel';

const SHORTCUTS = [
  { href: '/finder', icon: Compass, title: 'เจอกราฟแบบนี้', hint: 'ดู TF ไหน ตีอะไร รออะไร' },
  { href: '/checklist', icon: ClipboardCheck, title: 'เช็กก่อนเข้า', hint: 'มาในเฟสถัดไป' },
  { href: '/cases', icon: Library, title: 'เคสตัวอย่าง', hint: '30 เคส ชนะ แพ้ ไม่ควรเข้า' },
  { href: '/tools', icon: PenTool, title: 'เครื่องมือ TradingView', hint: 'อยู่ตรงไหน คลิกตรงไหน' },
  { href: '/practice', icon: PencilRuler, title: 'ฝึกตีเส้น', hint: 'แนวรับ, SMC, FVG, OB และอื่น ๆ' },
  { href: '/quiz', icon: CandlestickChart, title: 'แบบทดสอบ', hint: '44 ข้อ 5 หมวด' },
];

export default function HomePage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ภาพรวม" title="วันนี้จะทบทวนอะไร" />

      <div className="grid gap-4 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <Panel title="ขั้นถัดไปของคุณ">
            <NextStep />
          </Panel>

          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SHORTCUTS.map(({ href, icon: Icon, title, hint }) => (
              <li key={href}>
                <Link href={href} className="group flex h-full min-h-20 items-center gap-3 rounded-xl border border-(--hair) bg-white/[0.02] p-3 transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-(--hair-strong) bg-white/[0.05]"><Icon className="size-[18px]" /></span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold">{title}</span>
                    <span className="block text-xs text-muted-foreground">{hint}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4 self-start xl:col-span-4">
          <Panel title="จุดอ่อนจากแบบทดสอบ">
            <WeakSpots />
          </Panel>
          <Panel title="ช่วงตลาดวันนี้">
            <SessionTable />
          </Panel>
        </div>
      </div>
    </div>
  );
}

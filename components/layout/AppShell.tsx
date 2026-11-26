'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, PanelLeft, Search, TriangleAlert, X } from 'lucide-react';
import { useSettings } from '@/lib/settings';
import CommandPalette from './CommandPalette';
import { activeItem } from './nav';
import SessionChip from './SessionChip';
import Sidebar from './Sidebar';
import StyleSwitcher from './StyleSwitcher';

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { style } = useSettings();
  const [collapsed, setCollapsed] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [palette, setPalette] = useState(false);
  const current = activeItem(pathname);

  return (
    <div className="flex min-h-dvh">
      {/* เมนูจอใหญ่ */}
      <motion.aside
        animate={{ width: collapsed ? 56 : 232 }}
        transition={{ type: 'spring', stiffness: 400, damping: 40 }}
        className="sticky top-0 hidden h-dvh shrink-0 overflow-hidden border-r border-white/10 bg-black/60 backdrop-blur-xl lg:block"
      >
        <Sidebar collapsed={collapsed} />
      </motion.aside>

      {/* เมนูมือถือ */}
      <AnimatePresence>
        {drawer && (
          <>
            <motion.div key="ov" className="fixed inset-0 z-50 bg-black/70 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.aside
              key="dr"
              className="fixed inset-y-0 left-0 z-50 w-64 border-r border-white/10 bg-black/90 backdrop-blur-xl lg:hidden"
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 420, damping: 40 }}
            >
              <button type="button" onClick={() => setDrawer(false)} className="absolute right-1 top-0.5 z-10 grid size-11 place-items-center text-muted-foreground hover:text-foreground" aria-label="ปิดเมนู">
                <X className="size-4" />
              </button>
              <Sidebar onNavigate={() => setDrawer(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-40 border-b border-white/10 bg-black/60 backdrop-blur-xl">
          <div className="flex h-12 items-center gap-2 px-3">
            <button type="button" onClick={() => setDrawer(true)} className="grid size-8 place-items-center text-muted-foreground hover:text-foreground pointer-coarse:size-11 lg:hidden" aria-label="เปิดเมนู">
              <Menu className="size-4" />
            </button>
            <button type="button" onClick={() => setCollapsed((c) => !c)} className="hidden size-8 place-items-center rounded-lg text-muted-foreground hover:bg-white/[0.06] hover:text-foreground lg:grid" aria-label="พับ/ขยายเมนู">
              <PanelLeft className="size-4" />
            </button>
            <span className="hidden h-4 w-px bg-(--hair-strong) lg:block" />
            <nav className="flex min-w-0 items-center gap-2 text-[13px]" aria-label="ตำแหน่งปัจจุบัน">
              {current && (
                <>
                  <span className="hidden text-muted-foreground sm:inline">{current.group}</span>
                  <span className="hidden text-white/25 sm:inline">/</span>
                  <Link href={current.href} className="truncate font-medium text-foreground">{current.label}</Link>
                </>
              )}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <div className="hidden items-center gap-2 md:flex">
                <StyleSwitcher />
                <SessionChip />
              </div>
              <button
                type="button"
                onClick={() => setPalette(true)}
                aria-label="ค้นหา"
                className="flex h-8 items-center gap-2 rounded-xl border border-(--hair) bg-white/[0.02] px-2.5 text-xs text-muted-foreground transition-colors hover:border-(--hair-strong) hover:text-foreground pointer-coarse:h-11 pointer-coarse:min-w-11"
              >
                <Search className="size-3.5" />
                <span className="hidden xl:inline">ค้นหา</span>
                <kbd className="mono-label hidden border border-(--hair) px-1.5 py-0.5 text-[9px] xl:inline">⌘K</kbd>
              </button>
            </div>
          </div>
          {/* มือถือ: สลับสไตล์และเวลาอยู่แถวที่สอง */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 pb-2 md:hidden">
            <StyleSwitcher />
            <SessionChip />
          </div>
        </header>

        {style === 'scalp' && (
          <div role="status" className="flex items-center gap-2.5 border-b border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs text-amber-200">
            <TriangleAlert className="size-3.5 shrink-0" />
            <span>Scalp ยากที่สุดสำหรับมือใหม่ ตัดสินใจเร็ว และ spread กินสัดส่วนของกำไร/ขาดทุนมาก</span>
          </div>
        )}

        <main className="min-w-0 flex-1">{children}</main>

        <footer className="border-t border-white/10 px-4 py-4 text-xs leading-relaxed text-muted-foreground sm:px-6">
          เว็บเพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุน · กราฟทั้งหมดเป็นข้อมูลจำลอง ·{' '}
          <Link href="/start#risk" className="underline underline-offset-2 hover:text-foreground">อ่านคำเตือนเรื่องความเสี่ยงและกฎหมาย</Link>
        </footer>
      </div>

      <CommandPalette open={palette} onOpenChange={setPalette} />
    </div>
  );
}

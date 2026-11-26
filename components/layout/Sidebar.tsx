'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useId } from 'react';
import { LayoutGroup, motion } from 'motion/react';
import { CandlestickChart } from 'lucide-react';
import { cn } from '@/lib/utils';
import { activeItem, NAV } from './nav';

export default function Sidebar({ collapsed = false, onNavigate }: { collapsed?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  const group = useId(); // เมนูจอใหญ่กับ drawer มือถือต้องไม่ใช้ layoutId ร่วมกัน
  const current = activeItem(pathname)?.href;

  return (
    <LayoutGroup id={group}>
      <div className="flex h-full flex-col">
        <Link href="/" onClick={onNavigate} className={cn('flex h-12 shrink-0 items-center gap-2.5 border-b border-(--hair) px-3.5', collapsed && 'justify-center px-0')}>
          <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-white text-black">
            <CandlestickChart className="size-4" strokeWidth={2.4} />
          </span>
          {!collapsed && <span className="truncate text-[13px] font-semibold leading-none tracking-tight">TradeSystem</span>}
        </Link>

        <nav className="flex-1 space-y-5 overflow-y-auto p-2.5" aria-label="เมนูหลัก">
          {NAV.map((g) => (
            <div key={g.label}>
              {!collapsed && <div className="mono-label mb-2 px-2.5">{g.label}</div>}
              <ul className="space-y-0.5">
                {g.items.map(({ href, label, icon: Icon }) => {
                  const active = current === href;
                  return (
                    <li key={href}>
                      <Link
                        href={href}
                        onClick={onNavigate}
                        title={collapsed ? label : undefined}
                        aria-current={active ? 'page' : undefined}
                        className={cn(
                          'relative flex h-9 items-center gap-3 rounded-xl px-2.5 text-[13px] transition-colors pointer-coarse:h-11',
                          collapsed && 'justify-center px-0',
                          active ? 'text-white' : 'text-muted-foreground hover:text-foreground',
                        )}
                      >
                        {active && (
                          <motion.span
                            layoutId="active-nav"
                            className="absolute inset-0 rounded-xl border border-white/10 bg-white/[0.08] shadow-[inset_0_1px_0_rgba(255,255,255,.08)]"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                          >
                            <span className="absolute inset-y-2.5 left-0 w-[2px] rounded-full bg-white" />
                          </motion.span>
                        )}
                        <Icon className="relative size-4 shrink-0" />
                        {!collapsed && <span className="relative min-w-0 truncate">{label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </div>
    </LayoutGroup>
  );
}

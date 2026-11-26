import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { LEVEL_LABEL, SETUPS } from '@/content/meta';

export const metadata: Metadata = { title: 'ท่าเทรด' };

export default function SetupsPage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ความรู้" title="ท่าเทรด" summary="เริ่มจากท่าระดับเริ่มต้นท่าเดียวก่อน ใช้ให้คล่องแล้วค่อยเพิ่ม" />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {SETUPS.map((setup) => {
          const body = (
            <>
              <span className="mono-label">{LEVEL_LABEL[setup.level]}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold tracking-tight">{setup.name}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{setup.short}</span>
              </span>
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                {setup.ready ? 'พร้อมดู' : 'กำลังจัดทำ'}
                {setup.ready && <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />}
              </span>
            </>
          );
          return (
            <li key={setup.id}>
              {setup.ready ? (
                <Link href={`/setups/${setup.id}`} className="group flex h-full flex-col gap-3 rounded-xl border border-white/30 bg-white/[0.04] p-4 transition-colors hover:bg-white/[0.08]">{body}</Link>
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

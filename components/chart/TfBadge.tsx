import type { TF } from '@/lib/chart/types';
import { cn } from '@/lib/utils';

const ROLE_NAME = { bias: 'ดูทิศ', zone: 'หาโซน', entry: 'จุดเข้า' } as const;

export type TfRole = keyof typeof ROLE_NAME;

export default function TfBadge({ tf, role, className }: { tf: TF; role?: TfRole; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-md border border-(--hair-strong) bg-white/[0.04] px-2 py-1 text-xs', className)}>
      <b className="font-semibold">{tf}</b>
      {role && <span className="text-muted-foreground">{ROLE_NAME[role]}</span>}
    </span>
  );
}

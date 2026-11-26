import { cn } from '@/lib/utils';
import { SpotlightCard, type BorderBeamProps } from './aniq-primitives';

/** Glass card with an optional mono header row — the basic building block of every dashboard page. */
export function Panel({
  title, action, children, className, bodyClassName, beam, lift = false,
}: {
  title?: React.ReactNode; action?: React.ReactNode; children: React.ReactNode;
  className?: string; bodyClassName?: string;
  beam?: boolean | BorderBeamProps;
  lift?: boolean;
}) {
  return (
    <SpotlightCard beam={beam} lift={lift} className={cn('flex min-w-0 flex-col', className)}>
      {(title || action) && (
        <header className="relative flex min-h-11 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-white/10 px-4 py-2">
          <h2 className="mono-label flex items-center gap-2">{title}</h2>
          {action}
        </header>
      )}
      <div className={cn('relative min-h-0 flex-1', bodyClassName ?? 'p-4')}>{children}</div>
    </SpotlightCard>
  );
}

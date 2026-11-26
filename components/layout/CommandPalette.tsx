'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CornerDownLeft, Search } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { search, type SearchItem } from '@/lib/search';
import { cn } from '@/lib/utils';

/** ⌘K / Ctrl+K — ค้นหาหน้า บทเรียน ท่า และเคส */
export default function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const router = useRouter();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const items = search(q);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        onOpenChange(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onOpenChange]);

  useEffect(() => {
    listRef.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setQ('');
      setActive(0);
    }
  };
  const go = (item: SearchItem) => {
    close(false);
    router.push(item.href);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(a + 1, items.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === 'Enter' && items[active]) {
      e.preventDefault();
      go(items[active]);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent showCloseButton={false} className="top-[22%] translate-y-0 gap-0 rounded-md border border-(--hair-strong) bg-[#070707] p-0 sm:max-w-xl">
        <DialogTitle className="sr-only">ค้นหา</DialogTitle>
        <div className="flex items-center gap-3 border-b border-(--hair) px-4">
          <Search className="size-4 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
            placeholder="ค้นหาบทเรียน ท่า สถานการณ์ เคส หรือศัพท์"
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="mono-label border border-(--hair) px-1.5 py-1">ESC</kbd>
        </div>
        <div ref={listRef} className="max-h-80 overflow-y-auto p-1.5">
          {items.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">ไม่พบสิ่งที่ค้นหา</p>}
          {items.map((item, i) => (
            <button
              key={item.href}
              type="button"
              data-active={i === active}
              onMouseMove={() => setActive(i)}
              onClick={() => go(item)}
              className={cn('flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm pointer-coarse:min-h-11', i === active && 'bg-white/[0.07]')}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{item.label}</span>
                <span className="block truncate text-xs text-muted-foreground">{item.hint}</span>
              </span>
              {i === active && <CornerDownLeft className="size-4 shrink-0 text-muted-foreground" />}
            </button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

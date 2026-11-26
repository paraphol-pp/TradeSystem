'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { GLOSSARY } from '@/content/glossary';
import { cn } from '@/lib/utils';

export default function GlossaryList() {
  const [query, setQuery] = useState('');
  const [target, setTarget] = useState('');

  // เปิดจากลิงก์ /glossary#id: เลื่อนไปหาคำนั้นและเน้นให้เห็น
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      setTarget(id);
      if (id) document.getElementById(id)?.scrollIntoView({ block: 'center' });
    };
    const timer = setTimeout(read, 0);
    window.addEventListener('hashchange', read);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('hashchange', read);
    };
  }, []);

  const q = query.trim().toLowerCase();
  const found = GLOSSARY.filter((t) => !q || `${t.term} ${t.short} ${t.id}`.toLowerCase().includes(q));
  const groups = [...new Set(found.map((t) => t.group))];

  return (
    <div className="space-y-5">
      <label className="flex h-11 max-w-md items-center gap-2.5 rounded-xl border border-(--hair-strong) bg-black/40 px-3">
        <Search className="size-4 shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ค้นหาศัพท์ เช่น FVG, แนวรับ, lot"
          aria-label="ค้นหาศัพท์"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
        />
        <span className="tabular text-xs text-muted-foreground">{found.length}</span>
      </label>
      {found.length === 0 && <p className="rounded-xl border border-(--hair) p-6 text-center text-sm text-muted-foreground">ไม่พบคำที่ค้นหา</p>}
      {groups.map((group) => (
        <section key={group}>
          <h2 className="mono-label mb-2">{group}</h2>
          <dl className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {found.filter((t) => t.group === group).map((t) => (
              <div key={t.id} id={t.id} className={cn('scroll-mt-28 rounded-xl border bg-white/[0.02] p-3', target === t.id ? 'border-white/60 bg-white/[0.07]' : 'border-(--hair)')}>
                <dt className="text-sm font-semibold">{t.term}</dt>
                <dd className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
                  {t.short}
                  {t.href && (
                    <Link href={t.href} className="ml-1.5 whitespace-nowrap text-foreground underline underline-offset-2">อ่านต่อ</Link>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

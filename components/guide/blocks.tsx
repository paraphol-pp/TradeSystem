/** ชิ้นส่วนของหน้าความรู้ (แบบเดียวกับหน้าคู่มือของเว็บต้นแบบ) */
import Link from 'next/link';
import { Check, ChevronLeft, Lightbulb, TriangleAlert, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import TfText from './TfText';

export function PageHeader({ label, title, summary, back, children }: { label: string; title: string; summary?: React.ReactNode; back?: { href: string; label: string }; children?: React.ReactNode }) {
  return (
    <div className="rise pb-1">
      {back ? (
        <Link href={back.href} className="mono-label inline-flex items-center gap-1 py-1 hover:text-foreground">
          <ChevronLeft className="size-3" /> {back.label}
        </Link>
      ) : (
        <div className="mono-label">{label}</div>
      )}
      <h1 className="mt-2 text-2xl font-semibold leading-snug tracking-tight">{title}</h1>
      {summary && <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-muted-foreground">{summary}</p>}
      {children}
    </div>
  );
}

export function SectionCard({ n, id, title, children }: { n?: number; id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="min-w-0 scroll-mt-28 rounded-xl border border-(--hair) bg-white/[0.02] p-4 sm:p-5">
      <h2 className="flex items-start gap-2.5 text-[15px] font-semibold leading-snug tracking-tight">
        {n !== undefined && <span className="mt-px grid size-6 shrink-0 place-items-center rounded-full bg-white text-xs font-bold text-black">{n}</span>}
        <span className="min-w-0"><TfText text={title} /></span>
      </h2>
      <div className={cn('mt-3 space-y-3', n !== undefined && 'sm:pl-[34px]')}>{children}</div>
    </section>
  );
}

export function Prose({ text }: { text: string }) {
  return <p className="text-[13.5px] leading-relaxed text-muted-foreground"><TfText text={text} /></p>;
}

export function Steps({ items }: { items: string[] }) {
  return (
    <ol className="space-y-2.5">
      {items.map((item, i) => (
        <li key={item} className="flex gap-3 text-[13.5px] leading-relaxed text-muted-foreground">
          <span className="tabular mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border border-white/25 text-[11px] text-foreground">{i + 1}</span>
          <span className="min-w-0"><TfText text={item} /></span>
        </li>
      ))}
    </ol>
  );
}

export function Points({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <li key={item} className="flex gap-2.5 text-[13.5px] leading-relaxed text-muted-foreground">
          <span className="mt-2 size-1.5 shrink-0 rounded-full bg-white/40" aria-hidden />
          <span className="min-w-0"><TfText text={item} /></span>
        </li>
      ))}
    </ul>
  );
}

export function Callout({ tone, children }: { tone: 'tip' | 'warn'; children: React.ReactNode }) {
  const Icon = tone === 'warn' ? TriangleAlert : Lightbulb;
  return (
    <div className={cn('flex gap-2.5 rounded-lg border px-3 py-2.5 text-[13px] leading-relaxed', tone === 'warn' ? 'border-rose-400/30 bg-rose-400/5 text-rose-200' : 'border-amber-400/30 bg-amber-400/5 text-amber-200')}>
      <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
      <span className="min-w-0">{children}</span>
    </div>
  );
}

export function DoDont({ dos, donts }: { dos: string[]; donts: string[] }) {
  const column = (title: string, items: string[], good: boolean) => (
    <div className={cn('min-w-0 rounded-xl border p-4', good ? 'border-emerald-400/30 bg-emerald-400/5' : 'border-rose-400/30 bg-rose-400/5')}>
      <h3 className={cn('text-sm font-semibold', good ? 'text-emerald-300' : 'text-rose-300')}>{title}</h3>
      <ul className="mt-2.5 space-y-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-[13.5px] leading-relaxed text-muted-foreground">
            {good ? <Check className="mt-1 size-3.5 shrink-0 text-emerald-300" aria-hidden /> : <X className="mt-1 size-3.5 shrink-0 text-rose-300" aria-hidden />}
            <span className="min-w-0"><TfText text={item} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {column('ควรทำ', dos, true)}
      {column('อย่าทำ', donts, false)}
    </div>
  );
}

/** สารบัญซ้ายของหน้าความรู้ */
export function Toc({ items }: { items: { id: string; title: string }[] }) {
  return (
    <nav aria-label="ในหน้านี้" className="hidden min-w-0 lg:sticky lg:top-16 lg:block lg:self-start">
      <div className="mono-label mb-2 px-2">ในหน้านี้</div>
      <ul className="space-y-0.5 border-l border-white/10 pl-2">
        {items.map((item) => (
          <li key={item.id}>
            <a href={`#${item.id}`} className="block rounded-md px-2 py-1.5 text-[13px] leading-snug text-muted-foreground transition-colors hover:text-foreground">
              <TfText text={item.title} />
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

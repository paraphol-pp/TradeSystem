'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { VERDICT_LABEL } from '@/content/meta';
import type { Side } from '@/lib/chart/types';
import type { Verdict } from '@/lib/content-types';
import { STYLE_ORDER, STYLES, type Style } from '@/lib/styles';
import { cn } from '@/lib/utils';

interface Row {
  id: string;
  title: string;
  summary: string;
  setup: string;
  style: Style;
  side: Side;
  verdict: Verdict;
}

const TONE: Record<Verdict, string> = {
  win: 'border-emerald-400/40 text-emerald-300',
  loss: 'border-rose-400/40 text-rose-300',
  'no-trade': 'border-amber-400/40 text-amber-200',
};

export default function CaseList({ rows }: { rows: Row[] }) {
  const [style, setStyle] = useState<Style | 'all'>('all');
  const [verdict, setVerdict] = useState<Verdict | 'all'>('all');
  const [setup, setSetup] = useState('all');
  const setups = [...new Set(rows.map((r) => r.setup))];
  const filtered = rows.filter((r) => (setup === 'all' || r.setup === setup) && (style === 'all' || r.style === style) && (verdict === 'all' || r.verdict === verdict));

  const chips = <T extends string>(label: string, value: T, set: (v: T) => void, options: [T, string][]) => (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map(([id, name]) => (
        <button
          key={id}
          type="button"
          aria-pressed={value === id}
          onClick={() => set(id)}
          className={cn('h-8 rounded-xl border px-3 text-[13px] pointer-coarse:h-11', value === id ? 'border-white/40 bg-white/[0.08]' : 'border-(--hair) text-muted-foreground')}
        >
          {name}
        </button>
      ))}
    </div>
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-5 gap-y-2">
        <label className="flex items-center gap-2 text-[13px] text-muted-foreground">
          ท่า
          <select value={setup} onChange={(e) => setSetup(e.target.value)} className="h-8 max-w-[16rem] rounded-xl border border-(--hair-strong) bg-black px-2 text-[13px] text-foreground pointer-coarse:h-11">
            <option value="all">ทุกท่า</option>
            {setups.map((name) => (
              <option key={name} value={name}>{name}</option>
            ))}
          </select>
        </label>
        {chips('สไตล์', style, setStyle, [['all', 'ทุกสไตล์'], ...STYLE_ORDER.map((s) => [s, STYLES[s].label] as [Style, string])])}
        {chips('ผลลัพธ์', verdict, setVerdict, [['all', 'ทุกผล'], ['win', VERDICT_LABEL.win], ['loss', VERDICT_LABEL.loss], ['no-trade', VERDICT_LABEL['no-trade']]])}
      </div>
      <p className="tabular text-xs text-muted-foreground">{filtered.length} จาก {rows.length} เคส</p>
      {filtered.length === 0 && <p className="rounded-xl border border-(--hair) p-6 text-center text-sm text-muted-foreground">ยังไม่มีเคสตามตัวกรองนี้</p>}
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {filtered.map((r) => (
          <li key={r.id}>
            <Link href={`/cases/${r.id}`} className="group flex h-full flex-col gap-3 rounded-xl border border-(--hair) bg-white/[0.02] p-4 transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
              <span className="flex items-center justify-between gap-2">
                <span className="mono-label">{STYLES[r.style].label} · {r.side === 'long' ? 'buy' : 'sell'}</span>
                <span className={cn('rounded-full border px-2 py-0.5 text-xs', TONE[r.verdict])}>{VERDICT_LABEL[r.verdict]}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-semibold leading-snug">{r.title}</span>
                <span className="mt-1 block text-[13px] leading-relaxed text-muted-foreground">{r.summary}</span>
              </span>
              <span className="flex items-center justify-between text-xs text-muted-foreground">
                {r.setup}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

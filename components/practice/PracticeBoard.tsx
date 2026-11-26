'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Eraser, Hand, Lightbulb, Magnet, Pencil } from 'lucide-react';
import TfBadge from '@/components/chart/TfBadge';
import TradeChart, { type ZoneShape } from '@/components/chart/TradeChart';
import { Button } from '@/components/ui/button';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { lastAtr } from '@/lib/chart/indicators';
import { factorBetween } from '@/lib/chart/timeframe';
import type { ZoneAnnotation } from '@/lib/chart/types';
import type { PracticeDrill } from '@/lib/content-types';
import { scoreZone, type Score } from '@/lib/practice/score';
import { cn } from '@/lib/utils';

const GRADE = {
  pass: { label: 'ผ่าน', tone: 'text-emerald-300 border-emerald-400/40 bg-emerald-400/5' },
  near: { label: 'เกือบถูก', tone: 'text-amber-200 border-amber-400/40 bg-amber-400/5' },
  fail: { label: 'ยังไม่ผ่าน', tone: 'text-rose-200 border-rose-400/40 bg-rose-400/5' },
} as const;

export default function PracticeBoard({ drill }: { drill: PracticeDrill }) {
  const [zone, setZone] = useState<ZoneShape | null>(null);
  const [result, setResult] = useState<Score | null>(null);
  const [magnet, setMagnet] = useState(true);
  const [hint, setHint] = useState(false);
  // วาด = ลากเพื่อสร้างโซน, เลื่อน = ลากเพื่อดูย้อนหลัง
  const [panning, setPanning] = useState(false);

  const factor = factorBetween(drill.spec.baseTF, drill.view);
  const candles = useMemo(() => aggregate(generate(drill.spec).slice(0, drill.askAt + 1), factor), [drill, factor]);
  const answer = drill.answer as ZoneAnnotation;

  const check = () => zone && setResult(scoreZone(zone, answer, lastAtr(candles)));
  const reset = () => {
    setZone(null);
    setResult(null);
  };

  return (
    <div className="min-w-0 space-y-3">
      <p className="text-[15px] font-semibold leading-snug">{drill.task}</p>
      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <TfBadge tf={drill.view} role="zone" />
          <div className="ml-auto flex rounded-lg border border-(--hair) p-0.5" role="group" aria-label="เครื่องมือ">
            {([[false, 'วาดโซน', Pencil], [true, 'เลื่อนกราฟ', Hand]] as const).map(([value, name, Icon]) => (
              <button
                key={name}
                type="button"
                aria-pressed={panning === value}
                onClick={() => setPanning(value)}
                className={cn('flex h-7 items-center gap-1.5 rounded-md px-2 text-xs pointer-coarse:h-10', panning === value ? 'bg-white font-semibold text-black' : 'text-muted-foreground')}
              >
                <Icon className="size-3.5" /> {name}
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-pressed={magnet}
            onClick={() => setMagnet((m) => !m)}
            title="ดูดเข้าราคา เปิด/สูง/ต่ำ/ปิด ของแท่ง"
            className={cn('flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs pointer-coarse:h-11', magnet ? 'border-white/40 text-foreground' : 'border-(--hair) text-muted-foreground')}
          >
            <Magnet className="size-3.5" /> แม่เหล็ก {magnet ? 'เปิด' : 'ปิด'}
          </button>
        </div>
        <div className="px-1 py-1">
          <TradeChart
            candles={candles}
            factor={factor}
            annotations={[]}
            label={drill.task}
            height={400}
            userZone={zone}
            answer={result ? answer : null}
            onZone={result || panning ? undefined : setZone}
            magnet={magnet}
            wheel="always"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="pointer-coarse:h-11" onClick={check} disabled={!zone || !!result}>ตรวจคำตอบ</Button>
        <Button variant="outline" className="pointer-coarse:h-11" onClick={reset} disabled={!zone}>
          <Eraser /> วาดใหม่
        </Button>
        <Button variant="ghost" className="pointer-coarse:h-11" aria-expanded={hint} onClick={() => setHint((h) => !h)}>
          <Lightbulb /> คำใบ้
        </Button>
      </div>
      {hint && <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2.5 text-[13px] leading-relaxed text-amber-200">{drill.hint}</p>}

      <div aria-live="polite">
        {result && (
          <div className={cn('space-y-2 rounded-xl border p-4', GRADE[result.grade].tone)}>
            <p className="text-sm font-semibold">{GRADE[result.grade].label}</p>
            <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
              {result.messages.map((m) => <li key={m}>{m}</li>)}
            </ul>
            <p className="text-[13.5px] leading-relaxed text-muted-foreground">
              เฉลย: {answer.bottom.toFixed(2)}–{answer.top.toFixed(2)} (เส้นประสีเขียว) {drill.explanation}
            </p>
            <Link href={drill.lessonHref} className="inline-block text-[13px] text-foreground underline underline-offset-2">ทบทวนบทเรียน</Link>
          </div>
        )}
      </div>
    </div>
  );
}

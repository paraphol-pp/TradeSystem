'use client';

import { useMemo, useState } from 'react';
import { BookOpen, Eraser, Hand, Lightbulb, Magnet, Pencil } from 'lucide-react';
import ChartLegend from '@/components/chart/ChartLegend';
import TfBadge from '@/components/chart/TfBadge';
import TradeChart from '@/components/chart/TradeChart';
import TfText from '@/components/guide/TfText';
import { Button } from '@/components/ui/button';
import { aggregate } from '@/lib/chart/aggregate';
import { generate } from '@/lib/chart/generate';
import { factorBetween, visibleOn } from '@/lib/chart/timeframe';
import type { Point, SwingLabel } from '@/lib/chart/types';
import type { Drill } from '@/lib/content-types';
import { POINTS_NEEDED, isReady, scoreDrill, type Attempt } from '@/lib/practice/attempt';
import type { Score } from '@/lib/practice/score';
import { markPassed } from '@/lib/study-store';
import { cn } from '@/lib/utils';
import GuidePlayer from './GuidePlayer';
import { PLAN_NAMES, answerReveal, userShapes } from './shapes';

const GRADE = {
  pass: { label: 'ผ่าน', tone: 'text-emerald-300 border-emerald-400/40 bg-emerald-400/5' },
  near: { label: 'เกือบถูก', tone: 'text-amber-200 border-amber-400/40 bg-amber-400/5' },
  fail: { label: 'ยังไม่ผ่าน', tone: 'text-rose-200 border-rose-400/40 bg-rose-400/5' },
} as const;

const SWING_LABELS: SwingLabel[] = ['HH', 'HL', 'LH', 'LL'];
const EMPTY: Attempt = { points: [] };

export default function PracticeBoard({ drill }: { drill: Drill }) {
  const [attempt, setAttempt] = useState<Attempt>(EMPTY);
  const [result, setResult] = useState<Score | null>(null);
  // ด่านวางแผนปิดแม่เหล็กไว้ก่อน เพราะ SL ต้องอยู่เลยปลายไส้ ไม่ใช่ติดปลายไส้
  const [magnet, setMagnet] = useState(drill.tool !== 'plan');
  const [hint, setHint] = useState(false);
  const [guide, setGuide] = useState(false);
  // เฉพาะเครื่องมือลากกล่อง: สลับระหว่างวาดกับเลื่อนกราฟ (เครื่องมือแตะจุดลากเลื่อนได้เสมอ)
  const [panning, setPanning] = useState(false);

  const factor = factorBetween(drill.spec.baseTF, drill.view);
  const candles = useMemo(() => aggregate(generate(drill.spec).slice(0, drill.askAt + 1), factor), [drill, factor]);
  const reveal = result ? answerReveal(drill, candles, factor) : null;
  const shown = [...drill.given, ...(reveal?.annotationIds ?? [])];
  const annotations = drill.annotations.filter((a) => shown.includes(a.id) && visibleOn(a, drill.view));
  const shapes = [...userShapes(drill, attempt, !!result), ...(reveal?.shapes ?? [])];

  const zoneTool = drill.tool === 'zone';
  const needed = POINTS_NEEDED[drill.tool];
  const placed = attempt.points.length;
  const editable = !result;

  const pick = (point: Point) =>
    setAttempt((a) => ({ ...a, points: needed === 1 ? [point] : a.points.length < needed ? [...a.points, point] : [...a.points.slice(0, needed - 1), point] }));

  const check = () => {
    const score = scoreDrill(drill, attempt, candles);
    setResult(score);
    if (score.grade === 'pass') markPassed(drill.id);
  };
  const reset = () => {
    setAttempt(EMPTY);
    setResult(null);
  };

  const instruction = result
    ? 'เส้นประสีเขียวหรือป้ายบนกราฟคือเฉลย'
    : zoneTool
      ? 'ลากบนกราฟจากขอบหนึ่งของกล่องไปอีกขอบ'
      : placed < needed
        ? `แตะจุดที่ ${placed + 1} จาก ${needed}${drill.tool === 'plan' ? ` (${PLAN_NAMES[placed]})` : ''} · ลากเพื่อเลื่อนกราฟ`
        : drill.tool === 'swing' && !attempt.label
          ? 'เลือกชื่อด้านล่างกราฟ'
          : 'พร้อมตรวจ (แตะอีกครั้งเพื่อแก้จุดสุดท้าย)';

  return (
    <div className="min-w-0 space-y-3" data-drill={drill.id}>
      <p className="text-[15px] font-semibold leading-snug">{drill.task}</p>
      <div className="overflow-hidden rounded-xl border border-(--hair) bg-black/40">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-(--hair) px-3 py-2">
          <TfBadge tf={drill.view} />
          <ChartLegend annotations={annotations} />
          {zoneTool && (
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
          )}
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
            annotations={annotations}
            sketch={shapes}
            label={drill.task}
            height={400}
            window={drill.window}
            reservePosition={drill.tool === 'plan'}
            onZone={zoneTool && editable && !panning ? (zone) => setAttempt({ points: [], zone }) : undefined}
            onPick={!zoneTool && editable ? pick : undefined}
            magnet={magnet}
            wheel="always"
          />
        </div>
      </div>

      <p className="text-xs text-muted-foreground" aria-live="polite">{instruction}</p>

      {drill.tool === 'swing' && (
        <div className="flex flex-wrap gap-2" role="group" aria-label="ชื่อของจุดกลับตัว">
          {SWING_LABELS.map((label) => (
            <button
              key={label}
              type="button"
              aria-pressed={attempt.label === label}
              disabled={!editable}
              onClick={() => setAttempt((a) => ({ ...a, label }))}
              className={cn('min-h-11 min-w-16 rounded-xl border px-3 text-sm font-semibold', attempt.label === label ? 'border-white bg-white text-black' : 'border-(--hair-strong) hover:bg-white/[0.06]')}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button className="pointer-coarse:h-11" onClick={check} disabled={!isReady(drill.tool, attempt) || !!result}>ตรวจคำตอบ</Button>
        <Button variant="outline" className="pointer-coarse:h-11" onClick={reset} disabled={!placed && !attempt.zone && !attempt.label}>
          <Eraser /> วาดใหม่
        </Button>
        <Button variant="ghost" className="pointer-coarse:h-11" aria-expanded={hint} onClick={() => setHint((h) => !h)}>
          <Lightbulb /> คำใบ้
        </Button>
        <Button variant="ghost" className="pointer-coarse:h-11" aria-expanded={guide} onClick={() => setGuide((g) => !g)}>
          <BookOpen /> {guide ? 'ซ่อนวิธีตี' : 'เฉลยทีละขั้น'}
        </Button>
      </div>
      {hint && <p className="rounded-lg border border-amber-400/30 bg-amber-400/5 px-3 py-2.5 text-[13px] leading-relaxed text-amber-200"><TfText text={drill.hint} /></p>}

      <div aria-live="polite">
        {result && (
          <div className={cn('space-y-2 rounded-xl border p-4', GRADE[result.grade].tone)} data-grade={result.grade}>
            <p className="text-sm font-semibold">{GRADE[result.grade].label}</p>
            <ul className="list-disc space-y-1 pl-5 text-[13.5px]">
              {result.messages.map((m) => <li key={m}>{m}</li>)}
            </ul>
            <p className="text-[13px] text-muted-foreground">กด “เฉลยทีละขั้น” เพื่อดูว่าวัดจากแท่งไหน</p>
          </div>
        )}
      </div>

      {guide && <GuidePlayer key={drill.id} drill={drill} />}
    </div>
  );
}

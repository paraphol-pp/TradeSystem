'use client';

/**
 * กราฟแท่งเทียน SVG ซูม/เลื่อนได้แบบ TradingView
 * รับเฉพาะแท่งที่ "เปิดแล้ว" จึงไม่มีทางเห็นอนาคต (รวมถึงสเกลราคาและการเลื่อน)
 */
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { Maximize2, Minimize2, Minus, Plus, RotateCcw } from 'lucide-react';
import { toView } from '@/lib/chart/aggregate';
import { ema } from '@/lib/chart/indicators';
import { makeScale, niceTicks } from '@/lib/chart/scale';
import type { Annotation, Candle, Point, ZoneAnnotation } from '@/lib/chart/types';
import { clampViewport, panViewport, zoomViewport, type Viewport } from '@/lib/chart/viewport';
import { cn } from '@/lib/utils';
import { CHART, PATTERN_LABEL, ZONE_STYLE } from './palette';

export interface ZoneShape {
  top: number;
  bottom: number;
  /** แท่ง base ที่เริ่มลาก */
  from?: number;
}

/** user = สิ่งที่ผู้ฝึกวาด, answer = เฉลย, ask = สิ่งที่โจทย์ชี้ให้ดู */
export type Tone = 'user' | 'answer' | 'ask';

/** รูปที่ไม่ได้มาจากเนื้อหา (ผู้ฝึกวาดเอง / เฉลยของด่าน / โจทย์) ตำแหน่งเป็นแท่ง base */
export type Shape =
  | { type: 'zone'; top: number; bottom: number; from?: number; tone: Tone; label?: string }
  | { type: 'level'; price: number; from?: number; tone: Tone; label?: string }
  | { type: 'line'; a: Point; b: Point; tone: Tone }
  | { type: 'dot'; bar: number; price: number; tone: Tone; label?: string };

const TONE: Record<Tone, { color: string; dash?: string }> = {
  user: { color: CHART.level },
  answer: { color: CHART.up, dash: '6 4' },
  ask: { color: CHART.marker, dash: '4 3' },
};

/** จุดคลิกที่มีเลขลำดับ (ใช้สอนวางเครื่องมือ) */
export interface ClickMarker extends Point {
  n: number;
  /** วางเลขไว้ขวาของจุด เมื่อด้านซ้ายมีป้ายอื่นอยู่ */
  badge?: 'right';
}

interface Props {
  /** แท่งของ TF ที่กำลังดู (ตัดถึงจุดที่เปิดแล้ว) */
  candles: Candle[];
  /** จำนวนแท่ง base ต่อ 1 แท่งที่ดู */
  factor: number;
  annotations: Annotation[];
  /** จำนวนแท่งบนจอตอนเริ่ม */
  window?: number;
  height?: number;
  label: string;
  sketch?: Shape[];
  /** แท่ง base ที่ต้องการตีกรอบให้สังเกต */
  spotlight?: number[];
  /** ใส่เมื่อต้องการให้ลากโซนได้ (ปิดการลากเลื่อน) */
  onZone?: (zone: ZoneShape) => void;
  /** ใส่เมื่อต้องการให้แตะเลือกจุด (ยังลากเลื่อนได้) */
  onPick?: (point: Point) => void;
  magnet?: boolean;
  /** always = หมุนล้อเมาส์แล้วซูมทันที; focus = ต้องคลิกกราฟก่อนหรือกด Ctrl (กันหน้ายาว ๆ เลื่อนไม่ได้) */
  wheel?: 'always' | 'focus';
  markers?: ClickMarker[];
  /** ไม้บรรทัดวัดระยะระหว่างสองจุด */
  ruler?: { from: Point; to: Point };
  /** ราคาที่ต้องอยู่ในจอเสมอ กันสเกลกระโดดระหว่างขั้น */
  include?: number[];
  /** เผื่อที่ด้านขวาสำหรับป้ายออเดอร์ไว้ก่อน กันกราฟขยับตอนป้ายโผล่ */
  reservePosition?: boolean;
}

const LEFT = 6;
const AXIS = 54;
const TOP = 22;
const BOTTOM = 18;
/** ความกว้างแท่งขั้นต่ำตอนเริ่ม: ยอมให้แคบเพื่อให้จอมือถือยังเห็นจุดกลับตัวครบ */
const MIN_SLOT = 3;
/** ซูมออกได้จนแท่งกว้างเท่านี้ */
const ZOOM_OUT_SLOT = 1.2;
/** ที่ว่างด้านขวาสำหรับป้าย Entry / SL / TP */
const POSITION_ROOM = 104;
const FIB_LEVELS = [0, 0.382, 0.5, 0.618, 0.786, 1];

const text = { paintOrder: 'stroke', stroke: '#000', strokeWidth: 3, strokeLinejoin: 'round' } as const;

interface Custom {
  key: string;
  view: Viewport;
  priceZoom: number;
  priceShift: number;
}

type XY = { x: number; y: number };

type Gesture =
  | { type: 'draw' }
  | { type: 'pick'; at: XY; from: Custom }
  | { type: 'pan'; at: XY; from: Custom }
  | { type: 'price'; at: XY; from: Custom }
  | { type: 'time'; at: XY; from: Custom }
  | { type: 'pinch'; distance: number; anchor: number; from: Custom };

const distanceOf = (a: XY, b: XY) => Math.hypot(a.x - b.x, a.y - b.y) || 1;

export default function TradeChart({ candles, factor, annotations, window: maxCandles = 90, height, label, sketch, spotlight, onZone, onPick, magnet = true, wheel = 'focus', markers, ruler, include, reservePosition }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const pointers = useRef(new Map<number, XY>());
  const gesture = useRef<Gesture | null>(null);
  const hintTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const clipId = `clip-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const [size, setSize] = useState({ w: 720, h: 380 });
  const [full, setFull] = useState(false);
  const [custom, setCustom] = useState<Custom | null>(null);
  const [cursor, setCursor] = useState<XY | null>(null);
  const [drag, setDrag] = useState<{ from: number; to: number; y: number; bar: number } | null>(null);
  const [focused, setFocused] = useState(false);
  const [hint, setHint] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const observer = new ResizeObserver(([entry]) => setSize({ w: Math.max(240, Math.round(entry.contentRect.width)), h: Math.round(entry.contentRect.height) }));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(hintTimer.current), []);

  useEffect(() => {
    if (!full) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = before;
      window.removeEventListener('keydown', onKey);
    };
  }, [full]);

  const width = size.w;
  const h = full ? Math.max(240, size.h) : (height ?? (width < 480 ? 300 : 380));
  const plotWidth = width - LEFT - AXIS;
  const plotHeight = h - TOP - BOTTOM;
  const total = candles.length;

  // ---------- ช่วงที่มองเห็น ----------
  const hasPosition = reservePosition || annotations.some((a) => a.kind === 'position');
  const hasFib = annotations.some((a) => a.kind === 'fib');
  const room = hasPosition ? POSITION_ROOM : 0;
  const initial = Math.max(1, Math.min(total, maxCandles, Math.floor((plotWidth - room) / MIN_SLOT)));
  const maxCount = Math.max(initial, Math.floor((plotWidth - room) / ZOOM_OUT_SLOT));
  // ข้อมูลหรือระยะเริ่มต้นเปลี่ยน (เปลี่ยนขั้น/TF/เปิดแท่งเพิ่ม) = กลับค่าอัตโนมัติ
  const viewKey = `${total}|${factor}|${maxCandles}`;
  const fallback: Custom = { key: viewKey, view: { count: initial, offset: 0 }, priceZoom: 1, priceShift: 0 };
  const zoomed = custom?.key === viewKey ? custom : null;
  const state = zoomed ?? fallback;
  const view = zoomed ? clampViewport(zoomed.view, total, maxCount) : fallback.view;

  const start = total - view.offset - view.count;
  const body = zoomed ? view.count : Math.max(view.count, 30);
  const pad = Math.max(Math.min(10, Math.max(4, Math.round(view.count * 0.1))), Math.ceil((room * body) / (plotWidth - room)));
  const slots = body + pad;
  /** แท่งสุดท้ายที่วาด (รวมแท่งที่อยู่ในพื้นที่ว่างด้านขวาเมื่อเลื่อนย้อน) */
  const end = Math.min(total, start + slots);
  const inView = (i: number) => i >= start && i < end;

  const indexOf = (bar: number) => toView(bar, factor);

  // ---------- สเกลราคา: จากสิ่งที่อยู่ในจอเท่านั้น ----------
  const values: number[] = [];
  for (let i = start; i < end; i++) values.push(candles[i].h, candles[i].l);
  for (const a of annotations) {
    if (a.kind === 'zone' && indexOf(a.from) < end) values.push(a.top, a.bottom);
    if (a.kind === 'position' && indexOf(a.triggerBar) < end) values.push(a.sl, a.tp, a.entry);
    if (a.kind === 'hline' && indexOf(a.from) < end) values.push(a.price);
  }
  if (include) values.push(...include);
  for (const shape of sketch ?? []) {
    if (shape.type === 'zone') values.push(shape.top, shape.bottom);
    else if (shape.type === 'line') values.push(shape.a.price, shape.b.price);
    else values.push(shape.price);
  }
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const margin = (rawMax - rawMin) * 0.07 || 1;
  const middle = (rawMin + rawMax) / 2 + state.priceShift;
  const half = ((rawMax - rawMin) / 2 + margin) * state.priceZoom;
  const min = middle - half;
  const max = middle + half;

  const s = makeScale({ min, max, top: TOP, height: plotHeight, left: LEFT, width: plotWidth, start, slots });
  const y = s.priceToY;
  const right = LEFT + plotWidth;
  const x = (bar: number) => s.barToX(indexOf(bar));
  const clampX = (value: number) => Math.max(LEFT, Math.min(right, value));
  const bodyWidth = Math.max(1, Math.min(18, s.slot * 0.68));

  // ---------- ซูม / เลื่อน ----------
  const change = (update: (current: Custom) => Partial<Custom>) =>
    setCustom((previous) => {
      const current = previous?.key === viewKey ? previous : fallback;
      return { ...current, ...update(current) };
    });
  const anchorAt = (px: number) => Math.max(0, Math.min(1, (px - LEFT) / (s.slot * view.count)));
  const zoomBy = (amount: number, anchor = 1) => change((c) => ({ view: zoomViewport(c.view, amount, anchor, total, maxCount) }));
  const panBy = (bars: number) => change((c) => ({ view: panViewport(c.view, bars, total, maxCount) }));
  const reset = () => setCustom(null);

  // ล้อเมาส์ต้องใช้ listener แบบ non-passive จึงจะกันหน้าเลื่อนได้
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const onWheel = (e: WheelEvent) => {
      if (!(wheel === 'always' || full || focused || e.ctrlKey || e.metaKey)) {
        setHint(true);
        clearTimeout(hintTimer.current);
        hintTimer.current = setTimeout(() => setHint(false), 2200);
        return;
      }
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : 1;
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        panBy(-Math.sign(e.deltaX) * Math.max(1, Math.round(Math.abs(e.deltaX * unit) / s.slot)));
        return;
      }
      const rect = svg.getBoundingClientRect();
      const px = (e.clientX - rect.left) * (width / rect.width);
      zoomBy(Math.exp(e.deltaY * unit * 0.0016), anchorAt(px));
    };
    svg.addEventListener('wheel', onWheel, { passive: false });
    return () => svg.removeEventListener('wheel', onWheel);
  });

  // ---------- เมาส์ / นิ้ว ----------
  const point = (e: PointerEvent<SVGSVGElement>): XY => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: (e.clientX - rect.left) * (width / rect.width), y: (e.clientY - rect.top) * (h / rect.height) };
  };
  const priceAt = (p: XY) => {
    const candle = candles[s.xToBar(p.x)];
    if (magnet && candle) {
      const near = [candle.o, candle.h, candle.l, candle.c]
        .map((v) => ({ v, d: Math.abs(y(v) - p.y) }))
        .sort((a, b) => a.d - b.d)[0];
      if (near.d <= 7) return near.v;
    }
    return Math.round(s.yToPrice(p.y) * 100) / 100;
  };
  const snapshot = (): Custom => ({ ...state, view });
  /** แท่ง base แรกของแท่งที่อยู่ใต้ตำแหน่ง x (เฉพาะแท่งที่เปิดแล้ว) */
  const barAt = (px: number) => Math.max(0, Math.min(total - 1, s.xToBar(px))) * factor;

  const onDown = (e: PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const p = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, p);
    setFocused(true);

    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      setDrag(null);
      gesture.current = { type: 'pinch', distance: distanceOf(a, b), anchor: anchorAt((a.x + b.x) / 2), from: snapshot() };
    } else if (p.x > right) {
      gesture.current = { type: 'price', at: p, from: snapshot() };
    } else if (p.y > h - BOTTOM - 4) {
      gesture.current = { type: 'time', at: p, from: snapshot() };
    } else if (onZone) {
      const price = priceAt(p);
      gesture.current = { type: 'draw' };
      setDrag({ from: price, to: price, y: p.y, bar: barAt(p.x) });
    } else if (onPick) {
      gesture.current = { type: 'pick', at: p, from: snapshot() };
    } else {
      gesture.current = { type: 'pan', at: p, from: snapshot() };
    }
  };

  const onMove = (e: PointerEvent<SVGSVGElement>) => {
    const p = point(e);
    if (pointers.current.has(e.pointerId)) pointers.current.set(e.pointerId, p);
    setCursor(p);
    let g = gesture.current;
    if (!g) return;
    // ขยับเกินระยะแตะ = ตั้งใจเลื่อนกราฟ ไม่ใช่เลือกจุด
    if (g.type === 'pick') {
      if (distanceOf(p, g.at) < 8) return;
      g = gesture.current = { type: 'pan', at: g.at, from: g.from };
    }
    if (g.type === 'draw') {
      if (drag) setDrag({ ...drag, to: priceAt(p) });
    } else if (g.type === 'pinch') {
      const [a, b] = [...pointers.current.values()];
      if (b) change(() => ({ ...g.from, view: zoomViewport(g.from.view, g.distance / distanceOf(a, b), g.anchor, total, maxCount) }));
    } else if (g.type === 'price') {
      change(() => ({ ...g.from, priceZoom: Math.max(0.2, Math.min(8, g.from.priceZoom * Math.exp((p.y - g.at.y) / 140))) }));
    } else if (g.type === 'time') {
      change(() => ({ ...g.from, view: zoomViewport(g.from.view, Math.exp((g.at.x - p.x) / 220), 1, total, maxCount) }));
    } else {
      const dx = p.x - g.at.x;
      const dy = p.y - g.at.y;
      if (!zoomed && Math.abs(dx) < 3) return;
      change(() => ({
        ...g.from,
        view: panViewport(g.from.view, Math.round(dx / s.slot), total, maxCount),
        // เลื่อนแนวตั้งได้เมื่อผู้ใช้ยืดแกนราคาเอง
        priceShift: g.from.priceZoom === 1 ? 0 : g.from.priceShift + (dy * (max - min)) / plotHeight,
      }));
    }
  };

  const release = (e: PointerEvent<SVGSVGElement>, finished: boolean) => {
    pointers.current.delete(e.pointerId);
    if (gesture.current?.type === 'draw' && drag && onZone && finished) {
      const p = point(e);
      const to = priceAt(p);
      // แตะเฉย ๆ ไม่นับเป็นโซน
      if (Math.abs(p.y - drag.y) >= 3 && to !== drag.from) onZone({ top: Math.max(to, drag.from), bottom: Math.min(to, drag.from), from: Math.min(drag.bar, barAt(p.x)) });
    } else if (gesture.current?.type === 'pick' && onPick && finished) {
      const p = point(e);
      onPick({ bar: barAt(p.x), price: priceAt(p) });
    }
    gesture.current = null;
    setDrag(null);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const step = Math.max(1, Math.round(view.count * 0.1));
    const action: Record<string, () => void> = {
      '+': () => zoomBy(0.8),
      '=': () => zoomBy(0.8),
      '-': () => zoomBy(1.25),
      ArrowLeft: () => panBy(step),
      ArrowRight: () => panBy(-step),
      '0': reset,
    };
    if (action[e.key]) {
      e.preventDefault();
      action[e.key]();
    }
  };

  const preview: Shape | null = drag ? { type: 'zone', tone: 'user', from: drag.bar, top: Math.max(drag.from, drag.to), bottom: Math.min(drag.from, drag.to) } : null;
  // ระหว่างลาก ซ่อนกล่องเก่าของผู้ใช้
  const shapes = [...(sketch ?? []).filter((shape) => !(preview && shape.tone === 'user' && shape.type === 'zone')), ...(preview ? [preview] : [])];
  const zones = annotations.filter((a): a is ZoneAnnotation => a.kind === 'zone');

  const touchDots = (z: ZoneAnnotation) => {
    const original = z.flipped ? (z.role === 'support' ? 'resistance' : 'support') : z.role;
    return (z.touches ?? [])
      .filter((t) => inView(indexOf(t)))
      .map((t) => {
        const candle = candles[indexOf(t)];
        const cy = original === 'support' ? y(candle.l) + 8 : y(candle.h) - 8;
        return <circle key={`${z.id}-${t}`} cx={x(t)} cy={cy} r={3.8} fill={CHART.level} stroke="#000" strokeWidth={1.5} />;
      });
  };

  const hovering = cursor && (cursor.x > right ? 'cursor-ns-resize' : cursor.y > h - BOTTOM - 4 ? 'cursor-ew-resize' : null);
  const tool = 'grid size-8 place-items-center rounded-lg border border-(--hair) text-muted-foreground transition-colors hover:border-(--hair-strong) hover:text-foreground disabled:opacity-35 pointer-coarse:size-11';

  return (
    <div className={cn('w-full min-w-0 select-none', full && 'fixed inset-0 z-[70] flex flex-col bg-black p-2')} data-full={full || undefined}>
      <div ref={boxRef} className={cn(full && 'min-h-0 flex-1 overflow-hidden')}>
        <svg
          ref={svgRef}
          role="img"
          aria-label={label}
          tabIndex={0}
          width="100%"
          height={h}
          viewBox={`0 0 ${width} ${h}`}
          data-count={view.count}
          data-offset={view.offset}
          data-scale={[min, max, TOP, plotHeight, LEFT, plotWidth, start, slots].join(',')}
          className={cn('block outline-none focus-visible:ring-1 focus-visible:ring-white/30', hovering || (onZone || onPick ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'))}
          style={{ touchAction: onZone || full ? 'none' : 'pan-y' }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={(e) => release(e, true)}
          onPointerCancel={(e) => release(e, false)}
          onPointerLeave={(e) => {
            setCursor(null);
            if (e.pointerType === 'mouse') setFocused(false);
          }}
          onDoubleClick={reset}
          onKeyDown={onKeyDown}
        >
          <defs>
            <clipPath id={clipId}>
              <rect x={LEFT} y={14} width={plotWidth} height={h - 14} />
            </clipPath>
          </defs>

          {niceTicks(min, max, full ? 9 : 5).map((tick) => (
            <g key={tick}>
              <line x1={LEFT} x2={right} y1={y(tick)} y2={y(tick)} stroke="rgb(255 255 255 / .06)" />
              <text x={right + 6} y={y(tick) + 3.5} fontSize={10} fill="#8a8a8a" className="tabular">{tick.toFixed(tick % 1 ? 1 : 0)}</text>
            </g>
          ))}
          <line x1={right} x2={right} y1={TOP - 6} y2={h - BOTTOM} stroke="rgb(255 255 255 / .1)" />
          <line x1={LEFT} x2={right} y1={h - BOTTOM + 2} y2={h - BOTTOM + 2} stroke="rgb(255 255 255 / .06)" />

          <g clipPath={`url(#${clipId})`}>
            {/* โซน (อยู่หลังแท่งเทียน) */}
            {zones.filter((z) => !z.dotsOnly && indexOf(z.from) < end).map((z) => {
              const style = ZONE_STYLE[z.role];
              const x0 = clampX(x(z.from) - s.slot / 2);
              const x1 = z.to !== undefined ? clampX(x(z.to) + s.slot / 2) : right;
              const zoneHeight = Math.max(2, y(z.bottom) - y(z.top));
              // ก่อนจุดแตะแรก ราคายังไม่มาถึงระดับโซน จึงเป็นที่ว่างสำหรับป้าย
              // ถ้าไม่มีที่: ใช้ขอบขวา เว้นแต่ขอบขวามีป้ายออเดอร์ จึงย้ายไปขอบซ้ายฝั่งนอกโซน
              const beside = (!!z.touches || hasPosition) && x0 > LEFT + 64;
              const outsideLeft = !beside && hasPosition;
              const fromAbove = z.role === 'support' || z.role === 'demand';
              const labelX = beside ? x0 - 6 : outsideLeft ? LEFT + (hasFib ? 46 : 4) : x1 - 4;
              // Order Block กับ FVG มักซ้อนกัน: วางป้ายคนละด้านของโซน
              const belowLabel = (z.role === 'ob' && z.dir !== 'down') || (z.role === 'fvg' && z.dir === 'down');
              const labelY = beside ? y(z.top) + zoneHeight / 2 + 4 : belowLabel || (outsideLeft && fromAbove) ? y(z.top) + zoneHeight + 12 : y(z.top) - 4;
              return (
                <g key={z.id}>
                  <rect x={x0} y={y(z.top)} width={Math.max(0, x1 - x0)} height={zoneHeight} fill={style.color} fillOpacity={0.13} stroke={style.color} strokeOpacity={0.45} />
                  <text x={labelX} y={labelY} textAnchor={outsideLeft ? 'start' : 'end'} fontSize={11} fontWeight={600} fill={style.color} {...text}>
                    {z.caption ?? style.label}
                  </text>
                </g>
              );
            })}

            {/* แท่งเทียน */}
            {candles.slice(start, end).map((c, k) => {
              const i = start + k;
              const color = c.c >= c.o ? CHART.up : CHART.down;
              const cx = s.barToX(i);
              return (
                <g key={i}>
                  <line x1={cx} x2={cx} y1={y(c.h)} y2={y(c.l)} stroke={color} strokeWidth={1} />
                  <rect x={cx - bodyWidth / 2} y={y(Math.max(c.o, c.c))} width={bodyWidth} height={Math.max(1, Math.abs(y(c.o) - y(c.c)))} fill={color} />
                </g>
              );
            })}

            {zones.map((z) => <g key={`dots-${z.id}`}>{touchDots(z)}</g>)}

            {annotations.map((a) => {
              switch (a.kind) {
                case 'swing':
                case 'pivot': {
                  const i = indexOf(a.bar);
                  if (!inView(i)) return null;
                  const high = a.kind === 'pivot' ? a.side === 'high' : a.label === 'HH' || a.label === 'LH';
                  return (
                    <text key={a.id} x={x(a.bar)} y={high ? y(candles[i].h) - 6 : y(candles[i].l) + 13} fontSize={11} fontWeight={700} textAnchor="middle" fill={CHART.level} {...text}>
                      {a.kind === 'pivot' ? a.caption : a.label}
                    </text>
                  );
                }
                case 'candle': {
                  const i = indexOf(a.bar);
                  if (!inView(i)) return null;
                  const first = a.pattern === 'pin' ? i : i - 1;
                  const group = candles.slice(first, i + 1);
                  const top = y(Math.max(...group.map((c) => c.h))) - 3;
                  const bottom = y(Math.min(...group.map((c) => c.l))) + 3;
                  const x0 = s.barToX(first) - s.slot / 2 - 1;
                  const x1 = s.barToX(i) + s.slot / 2 + 1;
                  return (
                    <g key={a.id}>
                      <rect x={x0} y={top} width={x1 - x0} height={bottom - top} fill="none" stroke={CHART.level} strokeDasharray="3 2" rx={3} />
                      <text x={x0 - 4} y={a.side === 'long' ? bottom - 2 : top + 10} fontSize={11} textAnchor="end" fill={CHART.level} {...text}>
                        {a.caption ?? PATTERN_LABEL[a.pattern]}
                      </text>
                    </g>
                  );
                }
                case 'break':
                case 'sweep': {
                  if (indexOf(a.atBar) < start || indexOf(a.fromBar) >= end) return null;
                  const color = a.kind === 'sweep' ? CHART.liquidity : CHART.level;
                  const x0 = clampX(x(a.fromBar));
                  const x1 = clampX(x(a.atBar));
                  return (
                    <g key={a.id}>
                      <line x1={x0} x2={x1} y1={y(a.level)} y2={y(a.level)} stroke={color} strokeDasharray={a.kind === 'sweep' ? '5 3' : undefined} />
                      <text x={(x0 + x1) / 2} y={y(a.level) + (a.dir === 'up' ? -4 : 13)} fontSize={11} fontWeight={600} textAnchor="middle" fill={color} {...text}>
                        {a.caption ?? (a.kind === 'sweep' ? 'Sweep' : a.type)}
                      </text>
                    </g>
                  );
                }
                case 'hline': {
                  if (indexOf(a.from) >= end) return null;
                  const color = a.role === 'liquidity' ? CHART.liquidity : CHART.level;
                  const name = a.role === 'liquidity' ? 'Liquidity' : a.role === 'neckline' ? 'Neckline' : '50%';
                  // ขอบขวามีป้ายออเดอร์ และเส้น 50% มักชิดขอบโซน: ย้ายป้ายไปซ้าย
                  const onLeft = hasPosition || a.role === 'equilibrium';
                  const from = clampX(x(a.from));
                  return (
                    <g key={a.id}>
                      <line x1={from} x2={right} y1={y(a.price)} y2={y(a.price)} stroke={color} strokeDasharray="5 3" />
                      <text x={onLeft ? from + 4 : right - 4} y={y(a.price) - 4} fontSize={11} textAnchor={onLeft ? 'start' : 'end'} fill={color} {...text}>{a.caption ?? name}</text>
                    </g>
                  );
                }
                case 'trendline': {
                  const ia = indexOf(a.a.bar);
                  const slope = (a.b.price - a.a.price) / (indexOf(a.b.bar) - ia);
                  const from = Math.max(start, ia);
                  const to = start + slots - 1;
                  if (from >= to) return null;
                  return <line key={a.id} x1={s.barToX(from)} y1={y(a.a.price + slope * (from - ia))} x2={s.barToX(to)} y2={y(a.a.price + slope * (to - ia))} stroke={CHART.level} strokeWidth={1.4} />;
                }
                case 'channel': {
                  const ia = indexOf(a.a.bar);
                  const slope = (a.b.price - a.a.price) / (indexOf(a.b.bar) - ia);
                  const offset = a.c.price - (a.a.price + slope * (indexOf(a.c.bar) - ia));
                  const from = Math.max(start, ia);
                  const to = start + slots - 1;
                  if (from >= to) return null;
                  const at = (i: number, shift: number) => ({ x: s.barToX(i), y: y(a.a.price + slope * (i - ia) + shift) });
                  const corners = [at(from, 0), at(to, 0), at(to, offset), at(from, offset)];
                  return (
                    <g key={a.id}>
                      <polygon points={corners.map((p) => `${p.x},${p.y}`).join(' ')} fill={CHART.level} fillOpacity={0.05} />
                      <line x1={corners[0].x} y1={corners[0].y} x2={corners[1].x} y2={corners[1].y} stroke={CHART.level} strokeWidth={1.4} />
                      <line x1={corners[3].x} y1={corners[3].y} x2={corners[2].x} y2={corners[2].y} stroke={CHART.level} strokeWidth={1.4} strokeDasharray="6 4" />
                    </g>
                  );
                }
                case 'fib': {
                  if (indexOf(a.start.bar) >= end) return null;
                  const x0 = clampX(x(a.start.bar));
                  return (
                    <g key={a.id}>
                      {FIB_LEVELS.map((level) => {
                        const price = a.end.price - (a.end.price - a.start.price) * level;
                        return (
                          <g key={level}>
                            <line x1={x0} x2={right} y1={y(price)} y2={y(price)} stroke={CHART.liquidity} strokeOpacity={level === 0.5 || level === 0.618 ? 0.9 : 0.4} />
                            <text x={x0 + 2} y={y(price) - 2} fontSize={9.5} fill={CHART.liquidity} {...text}>{(level * 100).toFixed(1)}%</text>
                          </g>
                        );
                      })}
                    </g>
                  );
                }
                case 'ema': {
                  const line = ema(candles, a.period)
                    .map((v, i) => (v === null || !inView(i) ? null : `${s.barToX(i)},${y(v)}`))
                    .filter(Boolean)
                    .join(' ');
                  return <polyline key={a.id} points={line} fill="none" stroke={CHART.ema[a.period]} strokeWidth={1.4} />;
                }
                case 'position': {
                  if (indexOf(a.triggerBar) >= end) return null;
                  const x0 = clampX(x(a.triggerBar));
                  const box = (p1: number, p2: number, color: string) => (
                    <rect x={x0} y={Math.min(y(p1), y(p2))} width={right - x0} height={Math.abs(y(p1) - y(p2))} fill={color} fillOpacity={0.16} />
                  );
                  const line = (price: number, color: string, name: string, above: boolean) => (
                    <g>
                      <line x1={x0} x2={right} y1={y(price)} y2={y(price)} stroke={color} strokeWidth={1.3} />
                      <text x={right - 3} y={y(price) + (above ? -4 : 12)} fontSize={11} fontWeight={600} textAnchor="end" fill={color} className="tabular" {...text}>
                        {name} {price.toFixed(2)}
                      </text>
                    </g>
                  );
                  const long = a.side === 'long';
                  return (
                    <g key={a.id}>
                      {box(a.entry, a.tp, CHART.up)}
                      {box(a.entry, a.sl, CHART.down)}
                      {line(a.tp, CHART.up, 'TP', long)}
                      {line(a.entry, CHART.level, 'Entry', long)}
                      {line(a.sl, CHART.down, 'SL', !long)}
                    </g>
                  );
                }
                default:
                  return null;
              }
            })}

            {spotlight?.filter((bar) => inView(indexOf(bar))).map((bar) => {
              const c = candles[indexOf(bar)];
              return <rect key={`spot-${bar}`} x={x(bar) - s.slot / 2 - 1} y={y(c.h) - 4} width={s.slot + 2} height={y(c.l) - y(c.h) + 8} rx={3} fill={CHART.marker} fillOpacity={0.12} stroke={CHART.marker} strokeWidth={1.2} />;
            })}

            {shapes.map((shape, n) => {
              const tone = TONE[shape.tone];
              const label = (lx: number, ly: number, content: string, anchor: 'start' | 'end' = 'start') => (
                <text x={lx} y={ly} fontSize={11} fontWeight={600} textAnchor={anchor} fill={tone.color} {...text}>{content}</text>
              );
              if (shape.type === 'zone') {
                const x0 = shape.from === undefined ? LEFT : clampX(x(shape.from) - s.slot / 2);
                return (
                  <g key={n} data-shape="zone" data-tone={shape.tone}>
                    <rect x={x0} y={y(shape.top)} width={Math.max(0, right - x0)} height={Math.max(2, y(shape.bottom) - y(shape.top))} fill={tone.color} fillOpacity={0.12} stroke={tone.color} strokeDasharray={tone.dash} />
                    {shape.label && label(right - 4, shape.tone === 'answer' ? y(shape.bottom) + 13 : y(shape.top) - 4, shape.label, 'end')}
                  </g>
                );
              }
              if (shape.type === 'level') {
                const x0 = shape.from === undefined ? LEFT : clampX(x(shape.from));
                return (
                  <g key={n} data-shape="level" data-tone={shape.tone}>
                    <line x1={x0} x2={right} y1={y(shape.price)} y2={y(shape.price)} stroke={tone.color} strokeWidth={1.3} strokeDasharray={tone.dash} />
                    {shape.label && label(right - 4, y(shape.price) - 4, shape.label, 'end')}
                  </g>
                );
              }
              if (shape.type === 'line') {
                const ia = indexOf(shape.a.bar);
                const ib = indexOf(shape.b.bar);
                if (ia === ib) return null;
                const slope = (shape.b.price - shape.a.price) / (ib - ia);
                const from = Math.max(start, Math.min(ia, ib));
                const to = start + slots - 1;
                if (from >= to) return null;
                return <line key={n} data-shape="line" data-tone={shape.tone} x1={s.barToX(from)} y1={y(shape.a.price + slope * (from - ia))} x2={s.barToX(to)} y2={y(shape.a.price + slope * (to - ia))} stroke={tone.color} strokeWidth={1.5} strokeDasharray={tone.dash} />;
              }
              if (!inView(indexOf(shape.bar))) return null;
              return (
                <g key={n} data-shape="dot" data-tone={shape.tone}>
                  <circle cx={x(shape.bar)} cy={y(shape.price)} r={4.5} fill={tone.color} stroke="#000" strokeWidth={1.5} />
                  {shape.label && label(x(shape.bar) + 7, y(shape.price) - 5, shape.label)}
                </g>
              );
            })}
          </g>

          {ruler && inView(indexOf(ruler.from.bar)) && inView(indexOf(ruler.to.bar)) && (() => {
            const x0 = x(ruler.from.bar);
            const x1 = x(ruler.to.bar);
            const y0 = y(ruler.from.price);
            const y1 = y(ruler.to.price);
            const diff = ruler.to.price - ruler.from.price;
            const bars = indexOf(ruler.to.bar) - indexOf(ruler.from.bar);
            const labelX = Math.max(LEFT + 80, Math.min(right - 80, (x0 + x1) / 2));
            return (
              <g pointerEvents="none">
                <rect x={Math.min(x0, x1)} y={Math.min(y0, y1)} width={Math.abs(x1 - x0)} height={Math.abs(y1 - y0)} fill={CHART.ruler} fillOpacity={0.12} />
                <line x1={x0} y1={y0} x2={x1} y2={y1} stroke={CHART.ruler} strokeDasharray="4 3" />
                <text x={labelX} y={Math.min(h - BOTTOM - 4, Math.max(y0, y1) + 22)} fontSize={11} fontWeight={600} textAnchor="middle" fill={CHART.ruler} className="tabular" {...text}>
                  {diff >= 0 ? '+' : '−'}{Math.abs(diff).toFixed(2)} ({((Math.abs(diff) / ruler.from.price) * 100).toFixed(2)}%) · {bars} แท่ง
                </text>
              </g>
            );
          })()}

          {markers?.filter((m) => inView(indexOf(m.bar))).map((m, i, shown) => {
            const px = x(m.bar);
            const py = y(m.price);
            const side = m.badge === 'right' || px - 28 < LEFT ? 1 : -1;
            return (
              <g key={m.n} pointerEvents="none" data-marker={m.n}>
                <line x1={px} y1={py} x2={px + side * 10} y2={py} stroke={CHART.marker} strokeWidth={1.5} />
                {i === shown.length - 1 && <circle cx={px} cy={py} r={7} fill="none" stroke={CHART.marker} className="origin-center animate-ping [transform-box:fill-box] motion-reduce:hidden" />}
                <circle cx={px} cy={py} r={3.4} fill={CHART.marker} stroke="#000" strokeWidth={1.4} />
                <circle cx={px + side * 18} cy={py} r={8} fill={CHART.marker} stroke="#000" strokeWidth={1.5} />
                <text x={px + side * 18} y={py + 3.8} fontSize={11} fontWeight={800} textAnchor="middle" fill="#000">{m.n}</text>
              </g>
            );
          })}

          {cursor && cursor.x <= right && cursor.y >= TOP && cursor.y <= h - BOTTOM && (
            <g pointerEvents="none">
              <line x1={cursor.x} x2={cursor.x} y1={TOP} y2={h - BOTTOM} stroke="rgb(255 255 255 / .22)" strokeDasharray="3 3" />
              <line x1={LEFT} x2={right} y1={cursor.y} y2={cursor.y} stroke="rgb(255 255 255 / .22)" strokeDasharray="3 3" />
              <rect x={right + 2} y={cursor.y - 8} width={AXIS - 4} height={16} rx={3} fill="#fafafa" />
              <text x={right + 6} y={cursor.y + 3.5} fontSize={10} fill="#000" className="tabular">{s.yToPrice(cursor.y).toFixed(2)}</text>
            </g>
          )}

          <text x={LEFT + 2} y={11} fontSize={10} fill="#6b6b6b">กราฟจำลองเพื่อการสอน ราคาสมมติ</text>
        </svg>
      </div>

      <div className="flex items-center gap-1 px-1 pb-0.5 pt-1">
        {/* กราฟประกอบในหน้ายาวแสดงคำใบ้เฉพาะตอนจำเป็น */}
        <span aria-live="polite" className={cn('mr-auto min-w-0 truncate px-1 text-[11px]', hint ? 'text-amber-200' : wheel === 'always' || full ? 'hidden text-muted-foreground md:inline' : 'hidden')}>
          {hint ? 'คลิกที่กราฟก่อน หรือกด Ctrl ค้าง แล้วหมุนล้อเมาส์เพื่อซูม' : 'ลากเพื่อเลื่อน · ล้อเมาส์หรือจีบสองนิ้วเพื่อซูม · ลากแกนราคาเพื่อยืด'}
        </span>
        <span className="ml-auto flex gap-1">
          <button type="button" className={tool} onClick={() => zoomBy(1.25)} aria-label="ซูมออก" title="ซูมออก (-)"><Minus className="size-4" /></button>
          <button type="button" className={tool} onClick={() => zoomBy(0.8)} aria-label="ซูมเข้า" title="ซูมเข้า (+)"><Plus className="size-4" /></button>
          <button type="button" className={tool} onClick={reset} disabled={!zoomed} aria-label="คืนค่ากราฟ" title="คืนค่า (ดับเบิลคลิก)"><RotateCcw className="size-4" /></button>
          <button type="button" className={tool} onClick={() => setFull((f) => !f)} aria-label={full ? 'ออกจากเต็มจอ' : 'ดูเต็มจอ'} title={full ? 'ออกจากเต็มจอ (Esc)' : 'ดูเต็มจอ'}>
            {full ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
          </button>
        </span>
      </div>
    </div>
  );
}

'use client';

/**
 * Reusable motion primitives (Framer Motion + Tailwind) — the "Aniq" look:
 * glass cards with a cursor spotlight, travelling border light, count-up numbers,
 * shimmer buttons and staggered entrances.
 */
import { useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import Link from 'next/link';
import {
  animate, motion, useInView, useMotionTemplate, useMotionValue, useReducedMotion,
  type HTMLMotionProps, type Variants,
} from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ BorderBeam */

export interface BorderBeamProps {
  /** gradient start / end colours of the travelling light */
  from?: string;
  to?: string;
  /** seconds per lap */
  duration?: number;
  /** seconds to offset the start (so several beams don't move in lockstep) */
  delay?: number;
  /** ring thickness in px */
  width?: number;
  className?: string;
}

/**
 * A light that runs around the border of its parent. Parent must be `relative` and have a border radius
 * (the beam inherits it). Pure CSS keyframes — see `.aniq-beam` in globals.css.
 */
export function BorderBeam({ from = '#ffaa40', to = '#9c40ff', duration = 7, delay = 0, width = 1.5, className }: BorderBeamProps) {
  return (
    <div
      aria-hidden
      className={cn('aniq-beam pointer-events-none absolute inset-0 rounded-[inherit]', className)}
      style={{ '--beam-from': from, '--beam-to': to, '--beam-dur': `${duration}s`, '--beam-delay': `${-delay}s`, '--beam-w': `${width}px` } as CSSProperties}
    />
  );
}

/* ------------------------------------------------------------------ SpotlightCard */

export interface SpotlightCardProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  children?: ReactNode;
  /** follow the mouse with a light — off by default, only the summary cards at the top of a page use it */
  spotlight?: boolean;
  /** colour of the cursor light, any CSS colour (give it some transparency); only used with `spotlight` */
  glow?: string;
  /** diameter of the light in px */
  spotSize?: number;
  /** raise slightly on hover */
  lift?: boolean;
  /** show a BorderBeam; pass an object to customise it */
  beam?: boolean | BorderBeamProps;
}

/** Glass card. With `spotlight` a radial light follows the mouse; without it the card is plain glass. */
export function SpotlightCard({
  children, className, spotlight = false, glow = 'rgba(255,255,255,0.10)', spotSize = 340, lift = true, beam, ...rest
}: SpotlightCardProps) {
  const x = useMotionValue(-spotSize);
  const y = useMotionValue(-spotSize);
  const background = useMotionTemplate`radial-gradient(${spotSize}px circle at ${x}px ${y}px, ${glow}, transparent 70%)`;

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - r.left);
    y.set(e.clientY - r.top);
  };

  return (
    <motion.div
      onMouseMove={spotlight ? onMove : undefined}
      whileHover={lift ? { y: -2 } : undefined}
      transition={{ type: 'spring', stiffness: 380, damping: 28 }}
      className={cn('group relative rounded-2xl border border-white/10 bg-zinc-900/40 backdrop-blur-xl', className)}
      {...rest}
    >
      {spotlight && (
        <motion.div
          aria-hidden
          className="pointer-events-none absolute -inset-px rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ background }}
        />
      )}
      {beam && <BorderBeam {...(beam === true ? {} : beam)} />}
      {children}
    </motion.div>
  );
}

/* ------------------------------------------------------------------ NumberTicker */

const nf = (decimals: number) => new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/**
 * Number that counts up when it scrolls into view, and glides to the new value when `value` changes.
 * A timer guarantees the final value is shown even if the animation is throttled.
 */
export function NumberTicker({
  value, decimals = 0, duration = 1.4, delay = 0, prefix = '', suffix = '', className,
}: { value: number; decimals?: number; duration?: number; delay?: number; prefix?: string; suffix?: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef(0);
  const inView = useInView(ref, { once: true });
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = nf(decimals);
    const write = (v: number) => { shown.current = v; el.textContent = `${prefix}${fmt.format(v)}${suffix}`; };
    if (reduced) { write(value); return; }
    if (!inView) { write(0); const t = setTimeout(() => write(value), 1600); return () => clearTimeout(t); }

    const c = animate(shown.current, value, { duration, delay, ease: [0.22, 1, 0.36, 1], onUpdate: write });
    const t = setTimeout(() => write(value), (duration + delay + 0.3) * 1000);
    return () => { c.stop(); clearTimeout(t); };
  }, [value, inView, reduced, decimals, duration, delay, prefix, suffix]);

  return <span ref={ref} className={cn('tabular-nums', className)}>{prefix}{nf(decimals).format(value)}{suffix}</span>;
}

/* ------------------------------------------------------------------ ShimmerButton */

const MotionLink = motion.create(Link);

export interface ShimmerButtonProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
  disabled?: boolean;
  /** `light` = white button, `dark` = glass button */
  variant?: 'light' | 'dark';
  /** show the arrow end-cap with a marching dashed ring */
  arrow?: boolean;
  className?: string;
}

/** Button with a light streak that sweeps across it every few seconds and a squish on press. */
export function ShimmerButton({ children, href, onClick, type = 'button', disabled, variant = 'light', arrow, className }: ShimmerButtonProps) {
  const light = variant === 'light';
  const cls = cn(
    'group relative inline-flex h-10 select-none items-center gap-2.5 overflow-hidden rounded-xl px-4 text-[13px] font-medium outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-white/40',
    arrow && 'pr-1.5',
    light ? 'bg-white text-black shadow-[0_0_0_1px_rgba(255,255,255,.25),0_8px_30px_-8px_rgba(255,255,255,.35)]' : 'border border-white/15 bg-white/[0.06] text-white backdrop-blur-xl hover:bg-white/10',
    disabled && 'pointer-events-none opacity-50',
    className,
  );
  const motionProps = { whileTap: { scale: 0.97 }, whileHover: { scale: 1.02 }, transition: { type: 'spring' as const, stiffness: 500, damping: 30 } };

  const inner = (
    <>
      <span
        aria-hidden
        className="aniq-shimmer pointer-events-none absolute inset-y-0 -left-1/3 w-1/3"
        style={{ '--shimmer': light ? 'rgba(0,0,0,.14)' : 'rgba(255,255,255,.35)' } as CSSProperties}
      />
      <span className="relative flex items-center gap-2">{children}</span>
      {arrow && (
        <span className={cn('relative grid size-7 shrink-0 place-items-center rounded-lg', light ? 'bg-black text-white' : 'bg-white text-black')}>
          <svg className="orbit-ring pointer-events-none absolute -inset-0.5 size-8" viewBox="0 0 32 32" fill="none" aria-hidden>
            <circle cx="16" cy="16" r="14.5" stroke="currentColor" strokeOpacity=".55" strokeWidth="1" />
          </svg>
          <ArrowUpRight className="size-3.5" />
        </span>
      )}
    </>
  );

  if (href) return <MotionLink href={href} className={cls} {...motionProps}>{inner}</MotionLink>;
  return <motion.button type={type} onClick={onClick} disabled={disabled} className={cls} {...motionProps}>{inner}</motion.button>;
}

/* ------------------------------------------------------------------ Stagger */

const containerVariants = (stagger: number, delay: number): Variants => ({
  hidden: {},
  show: { transition: { staggerChildren: stagger, delayChildren: delay } },
});

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 18, scale: 0.97 },
  show: { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 240, damping: 24, mass: 0.9 } },
};

/** Wrap a grid: every <StaggerItem> inside pops in one after another on page load. */
export function StaggerContainer({
  children, className, stagger = 0.07, delay = 0.05, ...rest
}: Omit<HTMLMotionProps<'div'>, 'variants' | 'initial' | 'animate'> & { stagger?: number; delay?: number }) {
  return (
    <motion.div variants={containerVariants(stagger, delay)} initial="hidden" animate="show" className={className} {...rest}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className, ...rest }: Omit<HTMLMotionProps<'div'>, 'variants'>) {
  return <motion.div variants={itemVariants} className={className} {...rest}>{children}</motion.div>;
}

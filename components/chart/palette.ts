/** สีบนกราฟมีความหมายเดียวกันทั้งเว็บ (PLAN.md หัวข้อ 3) */
import type { ZoneRole } from '@/lib/chart/types';

export const CHART = {
  up: '#34d399',
  down: '#fb7185',
  level: '#fafafa',
  ob: '#8b7cf6',
  fvg: '#38bdf8',
  liquidity: '#f5c451',
  /** จุดคลิกในหน้าสอนเครื่องมือ */
  marker: '#ff9f43',
  /** ไม้บรรทัดวัดระยะ */
  ruler: '#60a5fa',
  ema: { 20: '#38bdf8', 50: '#f5c451', 200: '#8b7cf6' },
} as const;

export const ZONE_STYLE: Record<ZoneRole, { label: string; color: string }> = {
  support: { label: 'แนวรับ', color: CHART.level },
  resistance: { label: 'แนวต้าน', color: CHART.level },
  demand: { label: 'Demand', color: CHART.up },
  supply: { label: 'Supply', color: CHART.down },
  ob: { label: 'Order Block', color: CHART.ob },
  fvg: { label: 'FVG', color: CHART.fvg },
};

export const PATTERN_LABEL = { pin: 'pin bar', engulfing: 'engulfing', inside: 'inside bar' } as const;

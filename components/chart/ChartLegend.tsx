import type { Annotation } from '@/lib/chart/types';
import { CHART, ZONE_STYLE } from './palette';

/** คำอธิบายสี: แสดงเฉพาะสิ่งที่อยู่บนกราฟนั้น */
export default function ChartLegend({ annotations }: { annotations: Annotation[] }) {
  const items = new Map<string, string>([
    ['แท่งขึ้น', CHART.up],
    ['แท่งลง', CHART.down],
  ]);
  for (const a of annotations) {
    if (a.kind === 'zone') items.set(a.dotsOnly ? 'จุดกลับตัว' : ZONE_STYLE[a.role].label, ZONE_STYLE[a.role].color);
    if (a.kind === 'position') {
      items.set('TP', CHART.up);
      items.set('Entry', CHART.level);
      items.set('SL', CHART.down);
    }
    if (a.kind === 'sweep' || (a.kind === 'hline' && a.role === 'liquidity')) items.set('Liquidity / Sweep', CHART.liquidity);
    if (a.kind === 'ema') items.set(`EMA ${a.period}`, CHART.ema[a.period]);
  }
  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground" aria-label="ความหมายของสี">
      {[...items].map(([label, color]) => (
        <li key={label} className="flex items-center gap-1.5">
          <i className="size-2 rounded-[2px]" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  );
}

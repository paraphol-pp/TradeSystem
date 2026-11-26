import type { Annotation, TF } from './types';

export const TF_MINUTES: Record<TF, number> = { M5: 5, M15: 15, H1: 60, H4: 240, D1: 1440, W1: 7200 };

export function factorBetween(baseTF: TF, tf: TF): number {
  const factor = TF_MINUTES[tf] / TF_MINUTES[baseTF];
  if (!Number.isInteger(factor)) throw new Error(`cannot build ${tf} from ${baseTF}`);
  return factor;
}

/**
 * annotation ที่เป็น "ระดับราคา" (โซน เส้น ตำแหน่ง) เห็นได้บน TF ของมันและ TF ที่เล็กกว่า
 * ส่วน annotation ที่ชี้แท่งใดแท่งหนึ่ง เห็นเฉพาะบน TF ของมัน
 */
export function visibleOn(annotation: Annotation, view: TF): boolean {
  const levelKinds: Annotation['kind'][] = ['zone', 'hline', 'position', 'fib', 'trendline', 'channel'];
  if (levelKinds.includes(annotation.kind)) return TF_MINUTES[view] <= TF_MINUTES[annotation.tf];
  return view === annotation.tf;
}

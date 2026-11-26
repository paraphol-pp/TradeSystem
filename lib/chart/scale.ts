/** แปลงราคา/ลำดับแท่ง ↔ พิกัดบนจอ */
export interface Scale {
  priceToY(price: number): number;
  yToPrice(y: number): number;
  /** กึ่งกลางของแท่ง */
  barToX(index: number): number;
  xToBar(x: number): number;
  slot: number;
}

export function makeScale(args: { min: number; max: number; top: number; height: number; left: number; width: number; start: number; slots: number }): Scale {
  const { min, max, top, height, left, width, start, slots } = args;
  const range = max - min || 1;
  const slot = width / slots;
  return {
    slot,
    priceToY: (price) => top + ((max - price) / range) * height,
    yToPrice: (y) => max - ((y - top) / height) * range,
    barToX: (index) => left + (index - start + 0.5) * slot,
    xToBar: (x) => Math.floor((x - left) / slot) + start,
  };
}

/** ระดับราคากลม ๆ สำหรับเส้นตาราง */
export function niceTicks(min: number, max: number, count = 5): number[] {
  const raw = (max - min) / count;
  if (!(raw > 0)) return [min];
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= raw)!;
  const ticks: number[] = [];
  for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

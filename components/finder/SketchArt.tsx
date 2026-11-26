import type { Sketch } from '@/content/situations';

/** ภาพร่างรูปทรงกราฟสำหรับเลือก (ไม่ใช่ข้อมูลราคา) */
export default function SketchArt({ sketch, className }: { sketch: Sketch; className?: string }) {
  return (
    <svg viewBox="0 0 100 60" className={className} aria-hidden preserveAspectRatio="none">
      {sketch.zones?.map(([y, h]) => <rect key={y} x={0} y={y} width={100} height={h} fill="#fafafa" fillOpacity={0.12} />)}
      {sketch.level !== undefined && <line x1={0} x2={100} y1={sketch.level} y2={sketch.level} stroke="#f5c451" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />}
      <polyline points={sketch.line.map((p) => p.join(',')).join(' ')} fill="none" stroke="#fafafa" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

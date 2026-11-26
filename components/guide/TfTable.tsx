'use client';

import { useSettings } from '@/lib/settings';
import { STYLES } from '@/lib/styles';

/** TF ที่ต้องเปิดดูของสไตล์ที่เลือก */
export default function TfTable() {
  const { style } = useSettings();
  const info = STYLES[style];
  const rows = [
    { step: '1. ดูทิศ', tf: info.bias, extra: info.check ? `เช็ก ${info.check} ประกอบ` : '' },
    { step: '2. หาโซน', tf: info.zone, extra: '' },
    { step: '3. หาจุดเข้า', tf: info.entry, extra: '' },
  ];
  return (
    <div>
      <ul className="grid gap-2 sm:grid-cols-3">
        {rows.map((row) => (
          <li key={row.step} className="rounded-xl border border-(--hair) bg-white/[0.02] p-3">
            <div className="mono-label">{row.step}</div>
            <div className="mt-2 text-2xl font-semibold tracking-tight">{row.tf}</div>
            <div className="mt-1 min-h-4 text-xs text-muted-foreground">{row.extra}</div>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">สไตล์ {info.label} ถือออเดอร์ประมาณ {info.hold} — เปลี่ยนสไตล์ได้ที่แถบด้านบน</p>
    </div>
  );
}

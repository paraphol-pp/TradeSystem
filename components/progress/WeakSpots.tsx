'use client';

import Link from 'next/link';
import { CATEGORY_LABEL, QUIZ } from '@/content/quiz';
import { accuracyBy, weakSpots } from '@/lib/quiz/leitner';
import { useDeck } from '@/lib/study-store';

/** จุดอ่อนจากแบบทดสอบ: หมวดที่ตอบแล้วถูกต่ำกว่า 80% */
export default function WeakSpots() {
  const deck = useDeck();
  const accuracy = accuracyBy(deck, QUIZ);
  const weak = weakSpots(accuracy);

  if (!Object.keys(accuracy).length) {
    return (
      <p className="text-[13.5px] text-muted-foreground">
        ยังไม่มีผลแบบทดสอบ <Link href="/quiz" className="text-foreground underline underline-offset-2">ลองทำรอบแรก</Link>
      </p>
    );
  }
  if (!weak.length) return <p className="text-[13.5px] text-muted-foreground">ยังไม่พบหมวดที่ถูกต่ำกว่า 80%</p>;

  return (
    <ul className="space-y-2">
      {weak.map(([category, a]) => (
        <li key={category}>
          <Link href="/quiz" className="flex min-h-11 items-center justify-between gap-3 rounded-xl border border-(--hair) px-3 text-[13px] hover:border-(--hair-strong)">
            <span>{CATEGORY_LABEL[category]}</span>
            <span className="tabular text-rose-300">ถูก {Math.round((a.right / a.total) * 100)}%</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

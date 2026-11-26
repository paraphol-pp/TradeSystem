import Link from 'next/link';
import { PenTool } from 'lucide-react';
import { TOOLS } from '@/content/tools';
import type { LessonId, SetupId } from '@/lib/content-types';

/** ปุ่มลิงก์ไปวิธีใช้เครื่องมือ TradingView ที่เกี่ยวกับท่าหรือบทเรียนนั้น */
export default function ToolLinks({ setup, lesson }: { setup?: SetupId; lesson?: LessonId }) {
  const tools = TOOLS.filter((t) => (setup && t.setups.includes(setup)) || (lesson && t.lessons.includes(lesson)));
  if (!tools.length) return null;
  return (
    <div className="rounded-xl border border-(--hair) bg-white/[0.02] p-4">
      <h2 className="text-[15px] font-semibold">วิธีใช้เครื่องมือใน TradingView</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {tools.map((t) => (
          <li key={t.id}>
            <Link href={`/tools/${t.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-(--hair) px-3 text-[13px] transition-colors hover:border-(--hair-strong) hover:bg-white/[0.05]">
              <PenTool className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
              {t.name}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

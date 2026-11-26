import type { Metadata } from 'next';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import TechniqueGrid from '@/components/practice/TechniqueGrid';
import { DRILLS, drillsOf } from '@/content/practice';
import { TECHNIQUES, TECHNIQUE_GROUPS } from '@/content/techniques';

export const metadata: Metadata = { title: 'สนามฝึกตีเส้น' };

export default function PracticePage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ฝึกฝน" title="สนามฝึกตีเส้น" summary={`เลือกสิ่งที่อยากตีให้เป็น: ดูวิธีตีทีละขั้น แล้วลองตีเอง ระบบตรวจให้ (${TECHNIQUES.length} วิชา ${DRILLS.length} ด่าน)`} />
      <div className="max-w-6xl space-y-5">
        {TECHNIQUE_GROUPS.map((group) => (
          <section key={group.id} aria-labelledby={`group-${group.id}`}>
            <h2 id={`group-${group.id}`} className="text-[15px] font-semibold">{group.title}</h2>
            <p className="text-xs text-muted-foreground">{group.hint}</p>
            <TechniqueGrid cards={TECHNIQUES.filter((t) => t.group === group.id).map((t) => ({ id: t.id, name: t.name, summary: t.summary, drills: drillsOf(t.id).map((d) => d.id) }))} />
          </section>
        ))}
      </div>
    </div>
  );
}

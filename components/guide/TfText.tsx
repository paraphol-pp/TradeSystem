'use client';

import Link from 'next/link';
import { findTerm } from '@/content/glossary';
import { useSettings } from '@/lib/settings';
import { fillTf } from '@/lib/styles';

/**
 * ข้อความเนื้อหา: **ตัวหนา**, [[id|คำ]] = ลิงก์ไปศัพท์ (ชี้ค้างเพื่อดูความหมาย)
 * และชื่อ TF {bias} {zone} {entry} ตามสไตล์ที่เลือก
 */
export default function TfText({ text }: { text: string }) {
  const { style } = useSettings();
  return (
    <>
      {fillTf(text, style)
        .split(/(\*\*.+?\*\*|\[\[[^\]]+\]\])/g)
        .map((part, i) => {
          if (part.startsWith('**')) return <b key={i} className="font-medium text-foreground"><TfText text={part.slice(2, -2)} /></b>;
          if (!part.startsWith('[[')) return part;
          const [id, label] = part.slice(2, -2).split('|');
          const term = findTerm(id);
          return (
            <Link key={i} href={`/glossary#${id}`} title={term?.short} className="underline decoration-dotted underline-offset-4 hover:text-foreground">
              {label ?? term?.term ?? id}
            </Link>
          );
        })}
    </>
  );
}

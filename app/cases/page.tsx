import type { Metadata } from 'next';
import CaseList from '@/components/cases/CaseList';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { CASES } from '@/content/cases';
import { findSetup } from '@/content/meta';

export const metadata: Metadata = { title: 'เคสตัวอย่าง' };

export default function CasesPage() {
  const rows = CASES.map((c) => ({
    id: c.id,
    title: c.title,
    summary: c.summary,
    setup: findSetup(c.setupId)!.name,
    style: c.style,
    side: c.side,
    verdict: c.verdict,
  }));
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ใช้งานจริง" title="เคสตัวอย่าง" summary="เปิดทีละขั้น หรือซ่อนอนาคตแล้วลองตัดสินใจเองก่อน — ท่าละ 3 เคส: ชนะ แพ้ และไม่ควรเข้า" />
      <CaseList rows={rows} />
    </div>
  );
}

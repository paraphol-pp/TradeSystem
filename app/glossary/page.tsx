import type { Metadata } from 'next';
import GlossaryList from '@/components/glossary/GlossaryList';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';

export const metadata: Metadata = { title: 'ศัพท์' };

export default function GlossaryPage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ความรู้" title="ศัพท์" summary="อธิบายสั้น ๆ ด้วยภาษาง่าย เป็นนิยามที่เว็บนี้ใช้ (ที่อื่นอาจต่างออกไป)" />
      <GlossaryList />
    </div>
  );
}

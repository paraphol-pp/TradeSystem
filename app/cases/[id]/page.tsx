import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import CasePlayer from '@/components/cases/CasePlayer';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { CASES, findCase } from '@/content/cases';
import { findSetup } from '@/content/meta';
import { STYLES } from '@/lib/styles';

export const generateStaticParams = () => CASES.map((c) => ({ id: c.id }));

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  return { title: findCase((await params).id)?.title };
}

export default async function CasePage({ params }: { params: Promise<{ id: string }> }) {
  const study = findCase((await params).id);
  if (!study) notFound();
  const info = STYLES[study.style];

  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="เคสตัวอย่าง" title={study.title} summary={study.summary} back={{ href: '/cases', label: 'เคสทั้งหมด' }}>
        <p className="mt-2 text-xs text-muted-foreground">
          {info.label} ({info.bias} → {info.zone} → {info.entry}) · {study.side === 'long' ? 'buy' : 'sell'} ·{' '}
          <Link href={`/setups/${study.setupId}`} className="underline underline-offset-2">{findSetup(study.setupId)?.name}</Link>
        </p>
      </PageHeader>
      <div className="max-w-5xl">
        {/* key: เปลี่ยนเคสแล้วเริ่มขั้นแรกใหม่ */}
        <CasePlayer key={study.id} study={study} />
      </div>
    </div>
  );
}

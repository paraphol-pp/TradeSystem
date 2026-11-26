import type { Metadata } from 'next';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import QuizRunner from '@/components/quiz/QuizRunner';
import { QUIZ } from '@/content/quiz';

export const metadata: Metadata = { title: 'แบบทดสอบ' };

export default function QuizPage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ฝึกฝน" title="แบบทดสอบจากกราฟ" summary="ตอบแล้วกราฟจะเปิดต่อพร้อมเฉลยและเหตุผล (ชุดตัวอย่าง 3 ข้อ)" />
      <div className="max-w-4xl">
        <QuizRunner questions={QUIZ} />
      </div>
    </div>
  );
}

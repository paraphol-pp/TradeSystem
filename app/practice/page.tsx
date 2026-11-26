import type { Metadata } from 'next';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import PracticeBoard from '@/components/practice/PracticeBoard';
import { DRILLS } from '@/content/practice';

export const metadata: Metadata = { title: 'สนามฝึกตีเส้น' };

export default function PracticePage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ฝึกฝน" title="สนามฝึกตีเส้น" summary="ใช้เมาส์หรือนิ้วลากบนกราฟจากขอบหนึ่งของโซนไปอีกขอบ แล้วกดตรวจ (ด่านตัวอย่าง 1 ด่าน)" />
      <div className="max-w-5xl">
        <PracticeBoard drill={DRILLS[0]} />
      </div>
    </div>
  );
}

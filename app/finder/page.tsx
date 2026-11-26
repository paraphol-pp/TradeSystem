import type { Metadata } from 'next';
import FinderFlow from '@/components/finder/FinderFlow';
import { PageHeader } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import { MARKETS, situationsFor } from '@/content/situations';

export const metadata: Metadata = { title: 'เจอกราฟแบบนี้' };

export default function FinderPage() {
  const markets = MARKETS.map((m) => ({ ...m, situations: situationsFor(m.id).map(({ id, title, hint, sketch }) => ({ id, title, hint, sketch })) }));
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="ใช้งานจริง" title="เจอกราฟแบบนี้ต้องทำอะไร" summary="เปิดกราฟของจริงข้าง ๆ แล้วเลือกรูปที่ใกล้ที่สุด 2 ครั้ง จะได้ว่าต้องดู TF ไหน ตีอะไร รออะไร และห้ามทำอะไร" />
      <FinderFlow markets={markets} />
    </div>
  );
}

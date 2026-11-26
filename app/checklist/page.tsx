import type { Metadata } from 'next';
import ComingSoon from '@/components/guide/ComingSoon';

export const metadata: Metadata = { title: 'เช็กลิสต์ก่อนเข้า + คิดขนาดไม้' };

export default function ChecklistPage() {
  return (
    <ComingSoon
      label="ใช้งานจริง"
      title="เช็กลิสต์ก่อนเข้า + คิดขนาดไม้"
      phase={4}
      items={[
        'ติ๊กเงื่อนไขก่อนกดออเดอร์ ได้ผลว่าครบหรือยังไม่ควรเข้า',
        'คิด lot จากทุนและระยะ SL (ทองคำ, EURUSD, USDJPY)',
      ]}
    />
  );
}

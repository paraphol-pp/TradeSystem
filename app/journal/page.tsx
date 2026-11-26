import type { Metadata } from 'next';
import ComingSoon from '@/components/guide/ComingSoon';

export const metadata: Metadata = { title: 'สมุดบันทึกการเทรด' };

export default function JournalPage() {
  return (
    <ComingSoon
      label="บันทึก"
      title="สมุดบันทึกการเทรด"
      phase={4}
      items={[
        'บันทึกออเดอร์พร้อมรูปกราฟ อารมณ์ และข้อผิดพลาด',
        'Export / Import เป็นไฟล์เดียว',
      ]}
    />
  );
}

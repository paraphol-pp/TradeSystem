import type { Metadata } from 'next';
import ComingSoon from '@/components/guide/ComingSoon';

export const metadata: Metadata = { title: 'รายการบันทึก' };

export default function JournalEntryPage() {
  return (
    <ComingSoon
      label="บันทึก"
      title="รายการบันทึก"
      phase={4}
      items={[
        'หน้าเพิ่ม/แก้ไขบันทึกหนึ่งไม้',
      ]}
    />
  );
}

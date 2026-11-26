import type { Metadata } from 'next';
import ComingSoon from '@/components/guide/ComingSoon';

export const metadata: Metadata = { title: 'สถิติ' };

export default function JournalStatsPage() {
  return (
    <ComingSoon
      label="บันทึก"
      title="สถิติ"
      phase={4}
      items={[
        'win rate, R เฉลี่ย, R สะสม และเทียบไม้ที่เช็กลิสต์ครบกับไม่ครบ',
      ]}
    />
  );
}

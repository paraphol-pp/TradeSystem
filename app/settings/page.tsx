import type { Metadata } from 'next';
import ComingSoon from '@/components/guide/ComingSoon';

export const metadata: Metadata = { title: 'ตั้งค่า' };

export default function SettingsPage() {
  return (
    <ComingSoon
      label="อื่น ๆ"
      title="ตั้งค่า"
      phase={4}
      items={[
        'ทุน, % เสี่ยงต่อไม้, ลิมิตแพ้ต่อวัน, contract size, leverage, spread',
        'Export / Import / ล้างข้อมูล (สไตล์ Scalp/Day/Swing เลือกได้แล้วที่แถบด้านบน)',
      ]}
    />
  );
}

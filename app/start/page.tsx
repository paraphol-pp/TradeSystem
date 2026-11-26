import type { Metadata } from 'next';
import { PageHeader, SectionCard } from '@/components/guide/blocks';
import { PAGE_CONTAINER } from '@/components/layout/page-width';
import Roadmap from '@/components/progress/Roadmap';

export const metadata: Metadata = { title: 'เริ่มจากตรงไหน' };

export default function StartPage() {
  return (
    <div className={PAGE_CONTAINER}>
      <PageHeader label="เริ่มต้น" title="เริ่มจากตรงไหน" summary="เรียนตามลำดับนี้ ไม่ต้องรู้ทุกท่าก่อนลอง ใช้ให้ชำนาญทีละอย่าง" />

      <Roadmap />

      <SectionCard id="risk" title="ก่อนใช้เงินจริง อ่านตรงนี้">
        <ul className="space-y-3 text-[13.5px] leading-relaxed text-muted-foreground">
          <li>เว็บนี้ใช้เพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุน กราฟทั้งหมดเป็นข้อมูลจำลอง ราคาสมมติ</li>
          <li>
            หน่วยงานกำกับของยุโรป (ESMA, 2018) พบว่าบัญชีรายย่อยที่เทรด CFD <b className="text-foreground">74–89% ขาดทุน</b> ฝึกบนบัญชี demo ให้ชำนาญก่อน{' '}
            <a className="underline underline-offset-2" href="https://www.esma.europa.eu/node/84933" target="_blank" rel="noreferrer">ที่มา</a>
          </li>
          <li>
            ในไทย: ธนาคารแห่งประเทศไทยระบุว่าไม่เคยให้ใบอนุญาตธุรกิจ Forex แก่บุคคลทั่วไป การทำธุรกรรมเงินตราต่างประเทศต้องทำกับผู้ได้รับอนุญาต และการให้บริการหรือชักชวนโดยไม่ได้รับอนุญาตมีความผิด{' '}
            <a className="underline underline-offset-2" href="https://www.bot.or.th/th/news-and-media/news/news-20220919.html" target="_blank" rel="noreferrer">ประกาศ ธปท. 19 ก.ย. 2565</a>
          </li>
          <li>ตรวจสอบสถานะของโบรกเกอร์และกฎหมายฉบับล่าสุดด้วยตัวเองก่อนฝากเงิน</li>
        </ul>
      </SectionCard>
    </div>
  );
}

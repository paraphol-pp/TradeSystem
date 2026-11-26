/** ท่าเทรด (ยกเว้น sr-bounce) ตามกติกาใน PLAN.md หัวข้อ 7 */
import type { Setup, SetupStep } from '@/lib/content-types';
import { figureFrom } from '../figures';

interface StepText {
  title: string;
  text: string;
  caption: string;
}

/** 4 ภาพจากเคสชนะ: ภาพใหญ่ → ตี → รอ → เข้า (index = ขั้นของเคส) */
function walkthrough(caseId: string, texts: [StepText, StepText, StepText, StepText], indexes = [0, 1, 2, 3]): SetupStep[] {
  return texts.map((t, i) => ({ title: t.title, text: t.text, figure: figureFrom(caseId, indexes[i], t.caption) }));
}

const COMMON_DOS = ['วาง SL / TP ก่อนกดเข้า', 'ข้ามไม้ที่ R:R ไม่ถึง 1:2', 'ยอมรับว่าแพ้ได้ แม้ทำครบทุกข้อ'];
const ENTRY = 'ราคาปิดของแท่งยืนยันบน {entry}';
const CONFIRM = { id: 'confirm', label: 'มีแท่งยืนยันบน {entry} ที่ปิดแล้ว: pin bar, engulfing หรือปิดเลย swing ล่าสุด' } as const;
const BIAS = { id: 'bias-clear', label: 'ทิศของ {bias} ไม่สวนกับไม้ที่จะเข้า' } as const;
const RR = { id: 'rr', label: 'R:R ถึง TP อย่างน้อย 1:2' } as const;

export const SETUP_DEFINITIONS: Setup[] = [
  {
    id: 'break-retest',
    summary: 'รอแท่งปิดทะลุแนว แล้วรอราคากลับมาแตะแนวเดิมก่อนเข้า',
    market: 'ใช้ตอนราคาออกจากกรอบหรือไปต่อตามเทรนด์',
    steps: walkthrough('break-retest-win', [
      { title: 'ดูทิศบน {bias}', text: 'เบรกตามทิศใหญ่มีน้ำหนักกว่าเบรกสวนทิศ', caption: 'เทรนด์ของภาพใหญ่' },
      { title: 'หาแนวที่ถูกแตะ ≥2 ครั้ง แล้วรอแท่ง**ปิด**ทะลุ', text: 'เมื่อปิดทะลุแล้ว โซนเดิมสลับบทบาท (แนวต้านกลายเป็นแนวรับ)', caption: 'โซนเดิมหลังถูกปิดทะลุ' },
      { title: 'รอ retest', text: 'ไม่ไล่ซื้อแท่งเบรก รอราคากลับมาแตะโซน', caption: 'ราคากลับมาทดสอบโซน' },
      { title: 'แท่งยืนยัน → เข้า', text: 'SL อีกฝั่งของโซน TP ที่ swing ก่อนหน้าหรือความสูงกรอบเดิม', caption: 'จุดเข้า SL และ TP' },
    ]),
    conditions: [
      BIAS,
      { id: 'break-retest:close', label: 'แท่ง {zone} **ปิด** ทะลุโซนแล้ว (ไส้ไม่นับ)' },
      { id: 'at-zone', label: 'ราคากลับมาแตะโซนเดิมแล้ว' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลยอีกฝั่งของโซน บวก buffer 0.2×ATR และ spread',
    tp: 'swing ก่อนหน้าบน {zone} หรือความสูงกรอบเดิมฉายออกไป',
    cancel: 'แท่ง {zone} ปิดกลับเข้ากรอบ (เบรกหลอก)',
    mistakes: ['เข้าตอนแท่งเบรกยังไม่ปิด', 'ไล่ราคาหลังเบรกไปไกลแล้ว', 'นับไส้ที่แทงทะลุว่าเป็นการเบรก'],
    dos: COMMON_DOS,
    donts: ['เข้าเพราะกลัวตกรถ', 'ถือต่อหลังแท่งปิดกลับเข้ากรอบ', 'ย้าย SL เข้ามาในโซนเพื่อให้ lot ใหญ่ขึ้น'],
  },
  {
    id: 'trendline-pullback',
    summary: 'ลากเส้นแนวโน้ม แล้วเข้าตามเทรนด์เมื่อราคากลับมาแตะครั้งที่ 3 ขึ้นไป',
    market: 'ใช้ตอนตลาดมีเทรนด์ชัด ราคาย่อเป็นจังหวะ',
    steps: walkthrough('trendline-pullback-win', [
      { title: 'ยืนยันว่ามีเทรนด์บน {bias}', text: 'ตลาดแกว่งในกรอบไม่ควรใช้เทรนด์ไลน์', caption: 'ยอดและก้นไปทางเดียวกัน' },
      { title: 'ลากเส้นผ่าน 2 จุดบน {zone}', text: 'ขาขึ้นลากผ่านก้นที่ยกขึ้น ขาลงลากผ่านยอดที่ลดลง ใช้ปลายไส้', caption: 'เส้นจาก 2 จุดแรก' },
      { title: 'รอแตะครั้งที่ 3', text: 'จุดที่ 3 คือการทดสอบว่าเส้นใช้ได้จริง', caption: 'ราคาเข้าใกล้เส้น' },
      { title: 'แท่งยืนยัน → เข้า', text: 'SL เลย swing ที่แตะเส้น TP ที่ swing ล่าสุด', caption: 'จุดเข้าที่เส้น' },
    ]),
    conditions: [
      BIAS,
      { id: 'trendline-pullback:third-touch', label: 'เส้นมีจุดยืนยันแล้ว 2 จุด และนี่คือการแตะครั้งที่ 3 ขึ้นไป' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลย swing ที่แตะเส้น บวก buffer 0.2×ATR และ spread',
    tp: 'swing ล่าสุดตามทิศเทรนด์บน {zone}',
    cancel: 'แท่ง {zone} ปิดทะลุเส้น (เป็นคำเตือน ให้ดูโครงสร้างประกอบ)',
    mistakes: ['ฝืนลากให้เข้ากับความคิดตัวเอง', 'ลากทะลุเนื้อแท่ง', 'เส้นชันมากแล้วคาดว่าจะอยู่ได้นาน'],
    dos: ['เว้นจุดสัมผัสให้ห่างพอประมาณ', ...COMMON_DOS.slice(0, 2)],
    donts: ['เข้าตั้งแต่เส้นมีแค่ 2 จุด', 'ขยับเส้นตามราคาหลังมันทะลุแล้ว', 'ใช้เส้นเดียวเป็นเหตุผลโดยไม่มีแท่งยืนยัน'],
  },
  {
    id: 'range',
    summary: 'ตลาดแกว่งในกรอบ: เข้าที่ขอบ ออกที่ขอบตรงข้าม กลางกรอบไม่ทำอะไร',
    market: 'ใช้ตอนไซด์เวย์ที่แตะขอบบนและล่างอย่างน้อยฝั่งละ 2 ครั้ง',
    steps: walkthrough('range-win', [
      { title: 'เช็กว่าเป็นกรอบจริง', text: 'ยอดและก้นไม่ยกขึ้นหรือต่ำลงต่อเนื่อง', caption: 'ราคาแกว่งระหว่างสองระดับ' },
      { title: 'ตีขอบสองฝั่งและเส้นกลาง', text: 'ฝั่งละ 2 จุดกลับตัวขึ้นไป เส้นกลาง 50% ช่วยบอกว่าตอนนี้อยู่ครึ่งไหน', caption: 'กรอบบน ล่าง และ 50%' },
      { title: 'รอที่ขอบเท่านั้น', text: 'ราคาไม่ถึงขอบ = ไม่มีไม้', caption: 'ราคามาถึงขอบ' },
      { title: 'แท่งปฏิเสธ → เข้า', text: 'SL นอกกรอบ TP ขอบตรงข้าม', caption: 'จุดเข้าที่ขอบกรอบ' },
    ]),
    conditions: [
      { id: 'range:two-sided', label: 'กรอบถูกแตะฝั่งละอย่างน้อย 2 ครั้ง และยังไม่ถูกปิดทะลุ' },
      { id: 'range:edge', label: 'ราคาอยู่ที่ขอบกรอบ ไม่ใช่กลางกรอบ' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลยขอบกรอบออกไป บวก buffer 0.2×ATR และ spread',
    tp: 'ขอบตรงข้ามของกรอบ (ขอบด้านใน)',
    cancel: 'แท่ง {zone} ปิดนอกกรอบ',
    mistakes: ['เข้ากลางกรอบ', 'คิดว่ากรอบจะอยู่ตลอดไป', 'ตั้ง TP เลยขอบตรงข้าม'],
    dos: COMMON_DOS,
    donts: ['เดาว่าจะเบรกแล้วเข้าล่วงหน้า', 'เพิ่มไม้เมื่อราคาปิดออกนอกกรอบ', 'เทรดกรอบที่แคบจน R:R ไม่ถึง'],
  },
  {
    id: 'supply-demand',
    summary: 'หาโซนต้นขาที่ราคาพุ่งออกแรง แล้วรอการกลับมาครั้งแรก',
    market: 'ใช้ตอนมีขาแรงชัดเจน และเข้าตามทิศใหญ่',
    steps: walkthrough('supply-demand-win', [
      { title: 'ดูทิศบน {bias}', text: 'ขาขึ้นหา Demand ขาลงหา Supply', caption: 'ทิศของภาพใหญ่' },
      { title: 'หา base ก่อนขาออกแรง', text: 'base = แท่งเล็ก 1–6 แท่ง (เนื้อไม่เกินครึ่งแท่ง) ขาออกต้องแรงอย่างน้อย 2×ATR', caption: 'โซนจาก base' },
      { title: 'รอการกลับมาครั้งแรก', text: 'โซนที่ยังไม่เคยถูกแตะเรียกว่า "สด"', caption: 'ราคากลับมาครั้งแรก' },
      { title: 'แท่งยืนยัน → เข้า', text: 'SL เลยขอบไกลของโซน TP ที่ swing หรือโซนฝั่งตรงข้าม', caption: 'จุดเข้าในโซน' },
    ]),
    conditions: [
      BIAS,
      { id: 'supply-demand:base', label: 'โซนมาจาก base แท่งเล็ก แล้วออกแรงอย่างน้อย 2×ATR' },
      { id: 'supply-demand:fresh', label: 'โซนยังสด: ราคายังไม่เคยกลับมาแตะ' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลยขอบไกลของโซน บวก buffer 0.2×ATR และ spread',
    tp: 'swing หรือโซนฝั่งตรงข้ามบน {zone}',
    cancel: 'แท่ง {zone} ปิดเลยขอบไกล',
    mistakes: ['ตีโซนจากแท่งใหญ่ในขาออก แทนที่จะเป็น base', 'ใช้โซนที่ถูกแตะหลายรอบแล้ว', 'ไม่แยกขอบใกล้กับขอบไกล'],
    dos: ['ขอบใกล้ = ขอบเนื้อของ base ขอบไกล = ปลายไส้สุด', ...COMMON_DOS.slice(0, 2)],
    donts: ['เข้าเมื่อโซนไม่สด', 'ตีโซนกว้างจน R:R เสีย', 'สวนทิศใหญ่เพราะเห็นโซน'],
  },
  {
    id: 'fib-golden-zone',
    summary: 'รอราคาย่อเข้า 50–61.8% ของขาล่าสุด ที่มีเหตุผลอื่นซ้อน',
    market: 'ใช้ตามเทรนด์ หลังมีขาแรงที่ชัดเจน',
    steps: walkthrough('fib-golden-zone-win', [
      { title: 'ดูทิศบน {bias}', text: 'ลาก Fib ตามขาของเทรนด์เท่านั้น', caption: 'ทิศของภาพใหญ่' },
      { title: 'ลาก Fib และหาของที่ซ้อน', text: 'จากต้นขา (100%) ถึงปลายขา (0%) แล้วดูว่ามีแนวรับ/ต้าน OB หรือเทรนด์ไลน์อยู่แถว 50–61.8% ไหม', caption: 'golden zone ซ้อนแนวเดิม' },
      { title: 'รอราคาย่อเข้าโซน', text: 'ถึง 50% ก่อนจึงเริ่มมองหาสัญญาณ', caption: 'ราคาย่อเข้ามา' },
      { title: 'แท่งยืนยัน → เข้า', text: 'SL เลยจุดสุดของการย่อ TP ที่ปลายขา', caption: 'จุดเข้าใน golden zone' },
    ]),
    conditions: [
      BIAS,
      { id: 'at-zone', label: 'ราคาย่อถึง 50–61.8% และยังไม่ปิดเลย 78.6%' },
      { id: 'fib-golden-zone:confluence', label: 'มีเหตุผลอื่นซ้อน: แนวรับ/ต้าน, OB หรือเทรนด์ไลน์' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลยจุดสุดของการย่อ บวก buffer 0.2×ATR และ spread',
    tp: 'ปลายขา (ระดับ 0%)',
    cancel: 'แท่ง {zone} ปิดเลย 78.6%',
    mistakes: ['ลากกลับหัว (ปลายขาไปต้นขา)', 'เลือกขาเล็ก ๆ ที่ไม่มีความหมาย', 'คิดว่าระดับ Fib กลับตัวแน่นอน'],
    dos: ['ใช้ปลายไส้ในการลาก', ...COMMON_DOS.slice(0, 2)],
    donts: ['เข้าเพราะ Fib อย่างเดียว', 'ลากใหม่ซ้ำ ๆ จนตรงกับราคา', 'ถือหลังแท่งปิดเลย 78.6%'],
  },
  {
    id: 'ema-pullback',
    summary: 'ในเทรนด์ที่ EMA เรียงตัว รอย่อเข้าโซน EMA 20–50 แล้วเข้าตามเทรนด์',
    market: 'ใช้ตอนเทรนด์ต่อเนื่อง ห้ามใช้ตอน EMA พันกัน',
    steps: walkthrough('ema-pullback-win', [
      { title: 'ดูทิศบน {bias}', text: 'เข้าตามทิศใหญ่เท่านั้น', caption: 'ทิศของภาพใหญ่' },
      { title: 'เช็กการเรียง EMA บน {zone}', text: 'ขาขึ้น: 20 อยู่เหนือ 50 อยู่เหนือ 200 และราคาอยู่เหนือ 200 (ขาลงกลับกัน)', caption: 'EMA 20 / 50 / 200 เรียงตัว' },
      { title: 'รอย่อเข้าโซน 20–50', text: 'ถ้าแท่งปิดเลย EMA50 ให้ยกเลิก', caption: 'ราคาย่อเข้าหา EMA' },
      { title: 'แท่งยืนยันที่ปิดกลับเลย EMA20', text: 'SL เลย swing ของการย่อ TP ที่ swing ล่าสุด', caption: 'จุดเข้า' },
    ]),
    conditions: [
      BIAS,
      { id: 'ema-pullback:stack', label: 'EMA 20 / 50 / 200 บน {zone} เรียงตามเทรนด์ และราคาอยู่ฝั่งเดียวกับเทรนด์ของ EMA200' },
      { id: 'at-zone', label: 'ราคาย่อเข้าโซน EMA 20–50 โดยไม่ปิดเลย EMA50' },
      { id: 'confirm', label: 'แท่งยืนยันบน {entry} ปิดกลับเลย EMA20' },
      RR,
    ],
    entry: ENTRY,
    sl: 'เลย swing ของการย่อ บวก buffer 0.2×ATR และ spread',
    tp: 'swing ล่าสุดตามทิศเทรนด์บน {zone}',
    cancel: 'แท่ง {zone} ปิดเลย EMA50',
    mistakes: ['ใช้ตอนไซด์เวย์ที่เส้นตัดกันไปมา', 'เข้าตอนราคาห่าง EMA มาก', 'คิดว่าเส้น EMA เป็นกำแพง'],
    dos: COMMON_DOS,
    donts: ['เปลี่ยนค่า EMA ไปเรื่อยจนดูเข้ากับกราฟ', 'เข้าโดยไม่รอแท่งปิด', 'สวนการเรียงของ EMA'],
  },
  {
    id: 'reversal-patterns',
    summary: 'Double top/bottom และ Head & Shoulders: รอแท่งปิดทะลุ neckline ก่อนเสมอ',
    market: 'ใช้เมื่อมีเทรนด์มาก่อน และรูปแบบเกิดที่โซนของ TF ใหญ่',
    steps: walkthrough('reversal-patterns-win', [
      { title: 'ต้องมีเทรนด์ให้กลับตัว', text: 'ไม่มีเทรนด์มาก่อน = ไม่นับเป็นรูปแบบกลับตัว', caption: 'เทรนด์ก่อนหน้า' },
      { title: 'มาร์กจุดและลาก neckline', text: 'สองยอด/ก้นต้องใกล้กัน (ต่างไม่เกิน 0.5×ATR) หรือหัวสุดกว่าไหล่ · neckline คือจุดกลับตัวตรงกลาง', caption: 'จุดของรูปแบบและ neckline' },
      { title: 'รอปิดทะลุ แล้วย่อทดสอบ', text: 'ยังไม่ปิดทะลุ = รูปแบบยังไม่เกิด', caption: 'ราคากลับมาทดสอบ neckline' },
      { title: 'แท่งยืนยัน → เข้า', text: 'SL เลยจุดสุดของการทดสอบ TP = ความสูงรูปแบบฉายจาก neckline', caption: 'จุดเข้า' },
    ]),
    conditions: [
      { id: 'reversal-patterns:prior-trend', label: 'มีเทรนด์มาก่อน และรูปแบบครบ' },
      { id: 'reversal-patterns:neckline', label: 'แท่ง {zone} ปิดทะลุ neckline แล้ว' },
      { id: 'at-zone', label: 'ราคากลับมาทดสอบ neckline' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลยจุดสุดของการทดสอบ neckline บวก buffer 0.2×ATR และ spread',
    tp: 'ความสูงของรูปแบบ ฉายจาก neckline',
    cancel: 'แท่ง {zone} ปิดกลับข้าม neckline',
    mistakes: ['เรียกรูปแบบก่อน neckline ถูกเบรก', 'มองเห็นรูปแบบในทุกกราฟ', 'ใช้ยอดที่ชิดกันเกินไปจนเป็นแค่แนวต้านธรรมดา'],
    dos: COMMON_DOS,
    donts: ['เดาก้น/ยอดแล้วเข้าสวน', 'ใช้ในตลาดที่ไม่มีเทรนด์', 'ถือเมื่อราคาปิดกลับข้าม neckline'],
  },
  {
    id: 'smc-bos-continuation',
    summary: 'ตามเทรนด์แบบ SMC: BOS → ย่อกลับเข้า Order Block ในครึ่งที่ได้เปรียบ → แท่งยืนยัน',
    market: 'ใช้ตอนเทรนด์ชัดและเพิ่งมี BOS — ยากกว่าท่าพื้นฐาน',
    steps: walkthrough('smc-bos-continuation-win', [
      { title: 'ดูทิศบน {bias}', text: 'ต้องมีเทรนด์ชัดก่อนจะพูดถึง BOS', caption: 'เทรนด์ของภาพใหญ่' },
      { title: 'หา BOS → Order Block → เส้น 50%', text: 'OB คือแท่งสีสวนแท่งสุดท้ายก่อนขาที่เบรก และขานั้นต้องทิ้ง FVG · ซื้อเฉพาะ OB ใน discount ขายเฉพาะใน premium', caption: 'BOS, Order Block, FVG และ 50%' },
      { title: 'รอย่อกลับเข้า OB', text: 'ไม่ถึงโซนก็ไม่เข้า', caption: 'ราคาย่อกลับ' },
      { title: 'แท่งยืนยัน → เข้า', text: 'SL เลย OB · TP ที่ปลายขาที่ BOS สร้าง', caption: 'จุดเข้าใน OB' },
    ]),
    conditions: [
      BIAS,
      { id: 'smc-bos-continuation:bos', label: 'มี BOS ด้วยแท่งปิด และขานั้นทิ้ง FVG' },
      { id: 'smc-bos-continuation:discount', label: 'Order Block อยู่ใน discount (buy) หรือ premium (sell)' },
      { id: 'at-zone', label: 'ราคาย่อกลับเข้า Order Block' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลย Order Block บวก buffer 0.2×ATR และ spread',
    tp: 'ปลายขาที่ BOS สร้างไว้ (swing ล่าสุดบน {zone}) หรือ liquidity ถัดไป',
    cancel: 'แท่ง {zone} ปิดทะลุ Order Block',
    mistakes: ['เรียกทุกแท่งสวนสีว่า Order Block', 'นับไส้ที่แทงทะลุว่าเป็น BOS', 'ซื้อ OB ที่อยู่สูงใน premium'],
    dos: ['เช็กว่ามี FVG หลัง OB จริง', ...COMMON_DOS.slice(0, 2)],
    donts: ['เข้าทันทีที่แตะ OB โดยไม่รอแท่งยืนยัน', 'มาร์ก OB เต็มจอ', 'เชื่อว่าสถาบันจะปกป้องโซนให้เสมอ'],
  },
  {
    id: 'smc-sweep-choch',
    summary: 'กลับตัวแบบ SMC: กวาด liquidity → CHoCH → ย่อเข้า FVG/OB → แท่งยืนยัน',
    market: 'ใช้เมื่อราคาเข้าโซน TF ใหญ่ที่มี liquidity — ยากที่สุดในชุดนี้',
    steps: walkthrough(
      'smc-sweep-choch-win',
      [
        { title: 'ดูภาพใหญ่บน {bias}', text: 'รู้ก่อนว่าราคากำลังอยู่ตรงไหนของภาพรวม', caption: 'ภาพใหญ่' },
        { title: 'รอ sweep บน {zone}', text: 'ไส้แทงเลย swing เดิมแล้วแท่งเดียวกันปิดกลับ', caption: 'กวาด liquidity แล้วปิดกลับ' },
        { title: 'รอ CHoCH บน {entry}', text: 'แท่งแรงปิดเลย swing ล่าสุดฝั่งตรงข้าม และทิ้ง FVG', caption: 'โครงสร้างเปลี่ยน' },
        { title: 'ย่อเข้า FVG + แท่งยืนยัน → เข้า', text: 'SL เลยปลาย sweep · TP ที่ liquidity ฝั่งตรงข้าม', caption: 'จุดเข้าใน FVG' },
      ],
      [0, 2, 3, 4],
    ),
    conditions: [
      { id: 'smc-sweep-choch:sweep', label: 'มี sweep ที่ liquidity ในโซนของ TF ใหญ่' },
      { id: 'smc-sweep-choch:choch', label: 'มี CHoCH บน {entry} ด้วยแท่งปิด และขานั้นทิ้ง FVG' },
      { id: 'at-zone', label: 'ราคาย่อกลับเข้า FVG หรือ OB' },
      CONFIRM,
      RR,
    ],
    entry: ENTRY,
    sl: 'เลยปลายไส้ของ sweep บวก buffer 0.2×ATR และ spread',
    tp: 'liquidity ฝั่งตรงข้าม (swing บน {zone})',
    cancel: 'ราคากลับไปทะลุปลาย sweep',
    mistakes: ['เข้าทันทีที่เห็นไส้ยาว', 'เรียกการเบรกเล็ก ๆ ที่ไม่ได้ปิดเลย swing ว่า CHoCH', 'SL ชิดเกินไปในโซนกวาด'],
    dos: ['รอครบทุกลำดับ', ...COMMON_DOS.slice(0, 2)],
    donts: ['ข้ามขั้น CHoCH', 'สวนเทรนด์ใหญ่โดยไม่มีโซน', 'เพิ่มไม้เมื่อราคากลับไปหาปลาย sweep'],
  },
];

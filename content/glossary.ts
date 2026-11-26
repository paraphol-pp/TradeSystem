/** ศัพท์ของเว็บ — นิยามตรงกับ PLAN.md หัวข้อ 6 */
export interface Term {
  id: string;
  term: string;
  group: TermGroup;
  /** คำอธิบายสั้น ภาษาง่าย */
  short: string;
  /** หน้าที่อธิบายละเอียด */
  href?: string;
}

export type TermGroup = 'พื้นฐาน' | 'แท่งเทียน' | 'โครงสร้าง' | 'แนวและเครื่องมือ' | 'SMC' | 'ความเสี่ยง' | 'เวลาและข่าว' | 'จิตวิทยา';

const t = (id: string, term: string, group: TermGroup, short: string, href?: string): Term => ({ id, term, group, short, href });

export const GLOSSARY: Term[] = [
  t('buy', 'Buy / Long', 'พื้นฐาน', 'เปิดสถานะที่ได้กำไรเมื่อราคาขึ้น', '/learn/basics'),
  t('sell', 'Sell / Short', 'พื้นฐาน', 'เปิดสถานะที่ได้กำไรเมื่อราคาลง', '/learn/basics'),
  t('xauusd', 'XAUUSD', 'พื้นฐาน', 'ราคาทองคำ 1 ออนซ์ เป็นดอลลาร์สหรัฐ', '/learn/basics'),
  t('lot', 'Lot', 'พื้นฐาน', 'หน่วยขนาดไม้ ทอง 1 lot มักเท่ากับ 100 ออนซ์ Forex 1 lot = 100,000 หน่วย', '/learn/basics'),
  t('pip', 'Pip', 'พื้นฐาน', 'หน่วยขยับของคู่เงิน เช่น EURUSD 0.0001 — ทองคำแต่ละโบรกเกอร์นิยามต่างกัน', '/learn/basics'),
  t('spread', 'Spread', 'พื้นฐาน', 'ส่วนต่างราคาซื้อกับราคาขาย เป็นต้นทุนของทุกออเดอร์', '/learn/basics'),
  t('leverage', 'Leverage', 'พื้นฐาน', 'กำลังซื้อที่ยืมมา ขยายทั้งกำไรและขาดทุน', '/learn/basics'),
  t('margin', 'Margin', 'พื้นฐาน', 'เงินประกันที่ถูกกันไว้สำหรับออเดอร์ที่เปิดอยู่', '/learn/basics'),
  t('demo', 'บัญชี Demo', 'พื้นฐาน', 'บัญชีเงินจำลองสำหรับฝึก', '/learn/basics'),
  t('timeframe', 'Time Frame (TF)', 'พื้นฐาน', 'ช่วงเวลาของหนึ่งแท่ง เช่น M15 = 15 นาที H4 = 4 ชั่วโมง', '/learn/timeframes'),
  t('top-down', 'Top-down', 'พื้นฐาน', 'ดูจาก TF ใหญ่ลงไปเล็ก: ทิศ → โซน → จุดเข้า', '/learn/timeframes'),

  t('candle', 'แท่งเทียน', 'แท่งเทียน', 'แท่งที่สรุปราคาเปิด สูง ต่ำ ปิด ของช่วงเวลาหนึ่ง', '/learn/candles'),
  t('wick', 'ไส้ (Wick)', 'แท่งเทียน', 'เส้นบางที่ลากถึงราคาสูงสุดและต่ำสุดของแท่ง', '/learn/candles'),
  t('body', 'เนื้อ (Body)', 'แท่งเทียน', 'ส่วนหนาระหว่างราคาเปิดกับราคาปิด', '/learn/candles'),
  t('pin-bar', 'Pin bar', 'แท่งเทียน', 'ไส้ด้านหนึ่งยาว ≥2 เท่าของเนื้อ และ ≥60% ของแท่ง = ราคาถูกปฏิเสธ', '/learn/candles'),
  t('engulfing', 'Engulfing', 'แท่งเทียน', 'เนื้อแท่งใหม่สีตรงข้าม กลืนเนื้อแท่งก่อนทั้งหมด', '/learn/candles'),
  t('inside-bar', 'Inside bar', 'แท่งเทียน', 'แท่งที่ high/low อยู่ภายในแท่งก่อนหน้า', '/learn/candles'),
  t('confirmation', 'แท่งยืนยัน', 'แท่งเทียน', 'pin bar, engulfing หรือการปิดเลย swing ล่าสุด ที่ "ปิดแล้ว" ณ โซน', '/setups/sr-bounce'),

  t('swing-high', 'Swing high', 'โครงสร้าง', 'แท่งที่ไส้สูงกว่า 2 แท่งทั้งซ้ายและขวา', '/learn/structure'),
  t('swing-low', 'Swing low', 'โครงสร้าง', 'แท่งที่ไส้ต่ำกว่า 2 แท่งทั้งซ้ายและขวา', '/learn/structure'),
  t('hh-hl', 'HH / HL', 'โครงสร้าง', 'ยอดสูงขึ้น / ก้นสูงขึ้น = ขาขึ้น', '/learn/structure'),
  t('lh-ll', 'LH / LL', 'โครงสร้าง', 'ยอดต่ำลง / ก้นต่ำลง = ขาลง', '/learn/structure'),
  t('trend', 'เทรนด์', 'โครงสร้าง', 'ทิศที่ยอดและก้นเคลื่อนไปทางเดียวกัน', '/learn/structure'),
  t('range', 'ไซด์เวย์ / กรอบ', 'โครงสร้าง', 'ราคาแกว่งระหว่างขอบบนและล่าง แตะฝั่งละ ≥2 ครั้ง', '/setups/range'),
  t('breakout', 'เบรก (Breakout)', 'โครงสร้าง', 'แท่ง "ปิด" เลยระดับ ไส้ทะลุอย่างเดียวไม่นับ', '/setups/break-retest'),
  t('retest', 'Retest', 'โครงสร้าง', 'ราคากลับมาแตะระดับที่เพิ่งเบรก', '/setups/break-retest'),
  t('false-break', 'เบรกหลอก', 'โครงสร้าง', 'ทะลุออกไปแล้วปิดกลับเข้ามา', '/setups/break-retest'),

  t('support', 'แนวรับ (Support)', 'แนวและเครื่องมือ', 'โซนด้านล่างที่ราคาเคยเด้งขึ้น', '/learn/support-resistance'),
  t('resistance', 'แนวต้าน (Resistance)', 'แนวและเครื่องมือ', 'โซนด้านบนที่ราคาเคยถูกกดลง', '/learn/support-resistance'),
  t('trendline', 'เทรนด์ไลน์', 'แนวและเครื่องมือ', 'เส้นเฉียงผ่านก้นที่ยกขึ้น หรือยอดที่ลดลง', '/learn/trendline'),
  t('channel', 'Channel', 'แนวและเครื่องมือ', 'กรอบเฉียงจากเทรนด์ไลน์กับเส้นขนาน', '/learn/trendline'),
  t('fibonacci', 'Fibonacci retracement', 'แนวและเครื่องมือ', 'วัดความลึกของการย่อเทียบกับขาล่าสุด', '/learn/fibonacci'),
  t('golden-zone', 'Golden zone', 'แนวและเครื่องมือ', 'ย่อ 50–61.8% ของขา', '/setups/fib-golden-zone'),
  t('ote', 'OTE', 'แนวและเครื่องมือ', 'ย่อ 62–79% ของขา (คำของสาย ICT)', '/learn/fibonacci'),
  t('ema', 'EMA', 'แนวและเครื่องมือ', 'ค่าเฉลี่ยราคาปิดที่ให้น้ำหนักแท่งล่าสุดมากกว่า', '/setups/ema-pullback'),
  t('atr', 'ATR', 'แนวและเครื่องมือ', 'ความแกว่งเฉลี่ยของ 14 แท่งล่าสุด ใช้วัดว่าโซนหรือ buffer กว้างพอไหม', '/learn/support-resistance'),
  t('neckline', 'Neckline', 'แนวและเครื่องมือ', 'ระดับกลับตัวตรงกลางของ double top/bottom หรือ H&S', '/setups/reversal-patterns'),
  t('double-top', 'Double top / bottom', 'แนวและเครื่องมือ', 'สองยอด (หรือสองก้น) ระดับใกล้กันหลังเทรนด์', '/setups/reversal-patterns'),
  t('head-shoulders', 'Head & Shoulders', 'แนวและเครื่องมือ', 'ไหล่ซ้าย–หัว–ไหล่ขวา โดยหัวสุดกว่าไหล่', '/setups/reversal-patterns'),
  t('supply', 'Supply', 'แนวและเครื่องมือ', 'โซนต้นขาที่ราคาร่วงออกแรง', '/setups/supply-demand'),
  t('demand', 'Demand', 'แนวและเครื่องมือ', 'โซนต้นขาที่ราคาพุ่งออกแรง', '/setups/supply-demand'),
  t('confluence', 'Confluence', 'แนวและเครื่องมือ', 'หลายเหตุผลชี้ไปที่บริเวณเดียวกัน', '/setups/fib-golden-zone'),

  t('bos', 'BOS (Break of Structure)', 'SMC', 'แท่งปิดเลย swing ล่าสุดตามทิศเทรนด์', '/learn/smc'),
  t('choch', 'CHoCH (Change of Character)', 'SMC', 'แท่งปิดเลย swing สำคัญสวนเทรนด์ครั้งแรก', '/learn/smc'),
  t('liquidity', 'Liquidity', 'SMC', 'บริเวณที่ stop น่าจะกองอยู่ เช่น เหนือ/ใต้ swing', '/learn/smc'),
  t('sweep', 'Sweep', 'SMC', 'ไส้ทะลุ liquidity แล้วปิดกลับในแท่งเดียว', '/setups/smc-sweep-choch'),
  t('fvg', 'FVG (Fair Value Gap)', 'SMC', 'ช่องว่าง 3 แท่งที่ไส้แท่งแรกกับแท่งสามไม่ทับกัน', '/learn/smc'),
  t('order-block', 'Order Block (OB)', 'SMC', 'แท่งสีสวนแท่งสุดท้ายก่อนขาแรงที่ทำ BOS และทิ้ง FVG', '/setups/smc-bos-continuation'),
  t('breaker', 'Breaker block', 'SMC', 'Order Block ที่ถูกปิดทะลุแล้วสลับบทบาท', '/learn/smc'),
  t('premium', 'Premium', 'SMC', 'ครึ่งบนของขา (เกิน 50%) ใช้หา sell', '/learn/smc'),
  t('discount', 'Discount', 'SMC', 'ครึ่งล่างของขา (ต่ำกว่า 50%) ใช้หา buy', '/learn/smc'),
  t('equilibrium', 'Equilibrium', 'SMC', 'เส้น 50% ของขา แบ่ง premium กับ discount', '/learn/smc'),

  t('sl', 'Stop Loss (SL)', 'ความเสี่ยง', 'ราคาที่ออเดอร์ปิดอัตโนมัติเมื่อคิดผิด', '/learn/risk'),
  t('tp', 'Take Profit (TP)', 'ความเสี่ยง', 'ราคาที่ออเดอร์ปิดอัตโนมัติเมื่อได้กำไรตามเป้า', '/learn/risk'),
  t('r', 'R', 'ความเสี่ยง', 'หน่วยความเสี่ยง: 1R = เงินที่เสียถ้าโดน SL', '/learn/risk'),
  t('rr', 'R:R (Risk : Reward)', 'ความเสี่ยง', 'สัดส่วนความเสี่ยงต่อกำไรที่หวัง เช่น 1:2', '/learn/risk'),
  t('win-rate', 'Win rate', 'ความเสี่ยง', 'สัดส่วนไม้ที่ชนะ ต้องดูคู่กับ R:R', '/learn/risk'),
  t('drawdown', 'Drawdown', 'ความเสี่ยง', 'ระยะที่พอร์ตลดลงจากจุดสูงสุด', '/learn/risk'),

  t('session', 'Session', 'เวลาและข่าว', 'ช่วงตลาดเอเชีย ลอนดอน นิวยอร์ก', '/learn/sessions-news'),
  t('killzone', 'Killzone', 'เวลาและข่าว', 'ช่วงเวลาที่สาย ICT ให้ความสนใจ อิงเวลานิวยอร์ก', '/learn/sessions-news'),
  t('nfp', 'NFP', 'เวลาและข่าว', 'ตัวเลขจ้างงานนอกภาคเกษตรของสหรัฐ ข่าวแรง', '/learn/sessions-news'),
  t('cpi', 'CPI', 'เวลาและข่าว', 'ดัชนีราคาผู้บริโภค (เงินเฟ้อ) ข่าวแรง', '/learn/sessions-news'),
  t('fomc', 'FOMC', 'เวลาและข่าว', 'คณะกรรมการกำหนดดอกเบี้ยของธนาคารกลางสหรัฐ', '/learn/sessions-news'),

  t('fomo', 'FOMO', 'จิตวิทยา', 'กลัวตกรถ จนเข้าไม้ที่ไม่มีแผน', '/learn/psychology'),
  t('overtrade', 'Overtrade', 'จิตวิทยา', 'เทรดถี่เกินแผน เข้าไม้ที่เงื่อนไขไม่ครบ', '/learn/psychology'),
  t('revenge', 'Revenge trade', 'จิตวิทยา', 'เร่งเข้าไม้หรือเพิ่ม lot เพื่อเอาเงินที่เสียคืน', '/learn/psychology'),
];

export const findTerm = (id: string) => GLOSSARY.find((term) => term.id === id);

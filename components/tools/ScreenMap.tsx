/** แผนผังหน้าจอ TradingView แบบย่อ (วาดเอง ไม่ใช่ภาพหน้าจอจริง) */
const TOP = ['ชื่อสินทรัพย์ (XAUUSD)', 'เลือก TF', 'Indicators', 'Alert', 'Replay'];
const LEFT = ['เส้นเทรนด์ / ช่องราคา', 'Fibonacci', 'Long / Short position', 'Rectangle (รูปทรง)', 'Text', 'ไม้บรรทัด', 'แม่เหล็ก', 'ล็อก / ซ่อน / ลบ'];
const RIGHT = ['Watchlist', 'Alerts', 'Object tree'];

const box = 'rounded-md border border-(--hair-strong) bg-white/[0.05] px-2 py-1 text-[11.5px] leading-snug';

export default function ScreenMap() {
  return (
    <figure className="min-w-0">
      <div className="overflow-hidden rounded-xl border border-(--hair-strong) bg-black/50">
        <div className="border-b border-(--hair) p-2">
          <div className="mono-label mb-1.5">แถบด้านบน</div>
          <ul className="flex flex-wrap gap-1.5">
            {TOP.map((t) => <li key={t} className={box}>{t}</li>)}
          </ul>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)] sm:grid-cols-[11rem_minmax(0,1fr)_8rem]">
          <div className="border-b border-(--hair) p-2 sm:border-b-0 sm:border-r">
            <div className="mono-label mb-1.5">แถบซ้าย = เครื่องมือวาด</div>
            <ul className="flex flex-wrap gap-1.5 sm:flex-col">
              {LEFT.map((t) => <li key={t} className={box}>{t}</li>)}
            </ul>
          </div>
          <div className="grid min-h-32 place-items-center p-4 text-center text-xs text-muted-foreground">
            กราฟ
            <br />
            ดับเบิลคลิกที่สิ่งที่วาดเพื่อตั้งค่า
          </div>
          <div className="border-t border-(--hair) p-2 sm:border-l sm:border-t-0">
            <div className="mono-label mb-1.5">แถบขวา</div>
            <ul className="flex flex-wrap gap-1.5 sm:flex-col">
              {RIGHT.map((t) => <li key={t} className={box}>{t}</li>)}
            </ul>
          </div>
        </div>
      </div>
      <figcaption className="mt-2 text-xs leading-relaxed text-muted-foreground">
        แผนผังโดยประมาณของเว็บบนคอมพิวเตอร์ ไอคอนหนึ่งช่องมีเครื่องมือหลายตัวซ้อนกัน กดลูกศรเล็กข้างไอคอนเพื่อเลือก
      </figcaption>
    </figure>
  );
}

# Plan: TradeSystem — เว็บทบทวนการเทรด (ทองคำ/Forex) สำหรับมือใหม่

> **ถึง agent ที่รับงาน:** ไฟล์นี้คือสเปกที่เจ้าของอนุมัติแล้ว ให้สร้างระบบตามนี้ อ่านหัวข้อ 1 ก่อนเริ่ม แล้วทำ Phase 0 → 1 และหยุดรอเจ้าของตรวจ

---

## 0. Context

เจ้าของเว็บเพิ่งเริ่มเทรด มีพื้นฐานเล็กน้อย แต่ยังตีกราฟและหาจุดเข้าไม่ได้ และไม่รู้ว่าควรเริ่มจากอะไร
ต้องการเว็บส่วนตัวไว้เปิดทบทวน ที่ตอบได้ว่า **"เจอกราฟลักษณะนี้ ต้องมองตรงไหน ดู TF อะไร ตีแบบไหน"** พร้อมเคสตัวอย่างและหลายท่า (แนวรับแนวต้าน, SMC ฯลฯ) โทนดำแบบเว็บ `C:\Users\User\Desktop\ROOC`

**ผู้ใช้ยืนยันแล้ว**

| หัวข้อ | คำตอบ |
|---|---|
| ตลาด | ทองคำ XAUUSD / Forex |
| สไตล์ | ครบทั้ง Scalp / Day / Swing (มีตัวสลับ) |
| ฟีเจอร์เสริม | เช็กลิสต์ + คิดขนาดไม้, แบบทดสอบจากกราฟ, สนามฝึกตีเส้น, สมุดบันทึกการเทรด |
| การใช้งาน | Deploy Vercel, ไม่มี login, ข้อมูลส่วนตัวเก็บในเบราว์เซอร์ + Export/Import |

**ผลลัพธ์ที่ต้องได้:** มือใหม่เปิดเว็บแล้วรู้ว่า (1) ตอนนี้ควรเรียนอะไรต่อ (2) กราฟที่เห็นอยู่เป็นสถานการณ์ไหนและต้องทำอะไร (3) ฝึกตีเองแล้วรู้ว่าผิดตรงไหน (4) ทบทวนออเดอร์ของตัวเองได้

---

## 1. กติกาสำหรับ agent ผู้สร้าง

1. สร้างใน `c:\Users\User\Desktop\TradeSystem` (ตอนนี้ว่าง ยังไม่เป็น git repo → `git init`)
2. **ห้ามแก้ไฟล์ใด ๆ ใน `C:\Users\User\Desktop\ROOC`** อ่านและคัดลอกออกมาเท่านั้น ห้ามคัดลอก `.env*` และชื่อ/โลโก้ "MYTH Guild"
3. Next.js เวอร์ชันนี้ใหม่และต่างจากที่โมเดลรู้จัก → อ่าน `node_modules/next/dist/docs/` ก่อนเขียนโค้ดส่วน framework (เช่น `params` เป็น Promise)
4. **กติกาการเทรดใช้ตามหัวข้อ 6–8 เท่านั้น** ห้ามแต่งกฎเพิ่มเอง ถ้าพบว่ากฎขัดกันเองหรือสร้างกราฟให้ตรงไม่ได้ ให้ถามผู้ใช้
5. UI และเนื้อหาเป็นภาษาไทย ศัพท์เทรดคงภาษาอังกฤษพร้อมคำอธิบายไทยครั้งแรกที่เจอ
6. ทำทีละ Phase (หัวข้อ 12) และ **หยุดให้ผู้ใช้ตรวจหลังจบ Phase 1** ก่อนผลิตเนื้อหาจำนวนมาก
7. ก่อน commit ให้ review ด้วย Codex ตาม `~/.claude/CLAUDE.md` ของผู้ใช้ และ **ถามก่อน** push หรือ deploy

---

## 2. Tech stack และของที่ใช้ซ้ำจาก ROOC

**Stack** (ใช้เลขเวอร์ชันตาม `ROOC/package.json`; เครื่องมี Node 22.18 / npm 10.9)
- Next 16.4.6 (App Router), React 19.3.0, TypeScript 5, Tailwind 4.3.3 + `@tailwindcss/turbopack`
- shadcn/ui (`base-nova`), `@base-ui/react`, `motion`, `lucide-react`, `sonner`, `tw-animate-css`, `tailwind-merge`, `clsx`, `cn`, `class-variance-authority`, `shadcn`
- `zod` (ตรวจไฟล์ Import), `idb` (IndexedDB)
- Test: `tsx --test` (node:test) แบบเดียวกับ ROOC
- **ไม่ใช้:** database, auth, next-intl, ไลบรารีกราฟแท่งเทียน (เขียน SVG เอง ดูหัวข้อ 5)

**คัดลอกแล้วปรับ** (ตัด auth / i18n / member view ออกให้หมด)

| ไฟล์ต้นทางใน ROOC | ใช้ทำอะไร |
|---|---|
| `app/globals.css` | ธีมทั้งหมด (token, `.panel`, `.mono-label`, `.ticks`, `.hatch`, animation, กฎภาษาไทย) ตัดกฎ zh/ko ได้ |
| `app/layout.tsx`, `app/template.tsx` | ฟอนต์ Inter + Geist Mono + Noto Sans Thai, `className="dark"`, Toaster |
| `components/layout/{AppShell,Sidebar,AmbientBackground,CommandPalette}.tsx`, `page-width.ts` | โครงหน้า, เมนูข้างพับได้ + drawer มือถือ, ⌘K |
| `components/ui/*` (รวม `Panel.tsx`, `aniq-primitives.tsx`) | การ์ด ปุ่ม dialog tabs ฯลฯ |
| `components/guide/{GuideSections,GuideNav}.tsx` และ `app/guild/guide/*` | **แม่แบบหน้าบทเรียน/ท่า:** การ์ดมีเลขข้อ, กล่อง tip/warn, สารบัญซ้าย, ก่อนหน้า/ถัดไป |
| `components/charts/{KpiStrip,AreaChart,BarList,Donut}.tsx` | Dashboard และสถิติ Journal |
| `lib/utils.ts`, `components.json`, `tsconfig.json`, `eslint.config.mjs`, `next.config.ts` | config (ถอด next-intl plugin ออก คง turbopack rule ของ Tailwind) |

---

## 3. ดีไซน์และหลัก UX

**หน้าตา:** เหมือน ROOC — พื้นดำ `#000` + ตาราง grid จาง, เส้นขอบ `rgb(255 255 255 / .1)`, การ์ดกระจก `rgb(24 24 27 / .4)` blur มุม 16px, ปุ่มหลักสีขาว, ป้าย mono เล็ก, Sidebar 232px (พับเหลือ 56px), header สูง 48px
ชื่อเว็บ `TradeSystem` โลโก้ไอคอน lucide `CandlestickChart` ในกล่องขาว

**สีบนกราฟ** (ใช้ความหมายเดียวทั้งเว็บ มี legend ทุกกราฟ)

| สิ่ง | สี |
|---|---|
| แท่งขึ้น / TP / Demand | `--emerald #34d399` |
| แท่งลง / SL / Supply | `--rose #fb7185` |
| แนวรับแนวต้าน / Entry / เส้นของผู้ใช้ | ขาว |
| Order Block | `--violet #8b7cf6` |
| FVG | `--cyan #38bdf8` |
| Liquidity / Sweep | `--gold #f5c451` เส้นประ |

โซนใช้ fill โปร่ง ~12% และ **มีป้ายข้อความกำกับเสมอ** (ไม่พึ่งสีอย่างเดียว)

**หลัก "เข้าใจง่ายที่สุด"** — ทุกหน้าความรู้เรียงแบบเดียวกัน
1. สรุป 1 บรรทัด → 2. กราฟ → 3. ขั้นตอนเป็นเลข → 4. ✅ ควรทำ / ❌ อย่าทำ → 5. เคส + ปุ่มฝึก
- ย่อหน้าไม่เกิน ~3 ประโยค, ศัพท์มี tooltip ลิงก์ไป glossary
- ใช้บนมือถือกว้าง 390px ได้ครบ, ไม่มีสกรอลแนวนอนของหน้า, ปุ่มสัมผัส ≥ 44px

**Header ทุกหน้า:** ตัวสลับสไตล์ `Scalp | Day | Swing` (ค่าเริ่มต้น Day) · ชิปเวลาไทย + session ตอนนี้ · ปุ่มค้นหา ⌘K (ค้นบทเรียน, ท่า, สถานการณ์, เคส, ศัพท์)

---

## 4. Sitemap และหน้าที่แต่ละหน้า

| กลุ่มเมนู | Route | เนื้อหา |
|---|---|---|
| เริ่มต้น | `/` | Dashboard: ขั้นถัดไปใน roadmap, session ตอนนี้, จุดอ่อนจาก quiz, สรุป journal 7 วัน, ปุ่ม "เจอกราฟแบบนี้" และ "เช็กก่อนเข้า" |
| | `/start` | Roadmap "เริ่มจากตรงไหน" (หัวข้อ 9) |
| ความรู้ | `/learn`, `/learn/[topic]` | บทเรียนพื้นฐาน 11 บท |
| | `/setups`, `/setups/[id]` | ท่าเทรด 10 ท่า |
| | `/glossary` | ศัพท์ ≥ 40 คำ มีช่องค้นหา |
| ใช้งานจริง | `/finder` | **เจอกราฟแบบนี้ต้องทำอะไร** (หัวข้อ 8) |
| | `/cases`, `/cases/[id]` | เคส 30 เคส กรองตามท่า/สไตล์/ผลลัพธ์ |
| | `/checklist` | เช็กลิสต์ก่อนเข้า + เครื่องคิดขนาดไม้ |
| ฝึก | `/quiz` | แบบทดสอบจากกราฟ |
| | `/practice` | สนามฝึกตีเส้น |
| บันทึก | `/journal`, `/journal/entry?id=`, `/journal/stats` | สมุดบันทึกและสถิติ |
| อื่น | `/settings` | สไตล์, ทุน, % เสี่ยง, ลิมิตแพ้ต่อวัน, contract size, leverage, spread, Export/Import/ล้างข้อมูล |

ตั้ง `robots: noindex`

### ตาราง TF ตามสไตล์ (ใช้ทั้งเว็บ)

| สไตล์ | ดูทิศ | หาโซน | จุดเข้า | ถือประมาณ | base ของข้อมูลเคส → ตัวคูณ |
|---|---|---|---|---|---|
| Swing | D1 (เช็ก W1) | H4 | H1 | หลายวัน | H1 → ×4 H4, ×24 D1 |
| Day | H4 (เช็ก D1) | H1 | M15 | จบในวัน | M15 → ×4 H1, ×16 H4 |
| Scalp | H1 | M15 | M5 | นาที–ชั่วโมง | M5 → ×3 M15, ×12 H1 |

Scalp ต้องมีป้ายเตือน "ยากสุดสำหรับมือใหม่ spread กินสัดส่วนมาก"
บทเรียน/ท่า: ชื่อ TF เปลี่ยนตามตัวสลับ · เคส: มี TF ตายตัวตามสไตล์ของเคสนั้น

---

## 5. Chart engine (หัวใจของความ "เป๊ะ")

**หลักการ:** กราฟทุกตัวเป็นข้อมูลจำลองที่สร้างแบบ deterministic วาดด้วย SVG เอง และ **ทุกคำอธิบายบนกราฟต้องผ่านการตรวจกับข้อมูลแท่งเทียนด้วย test** ถ้ากราฟบอกว่า BOS แต่แท่งไม่ได้ปิดเลยระดับ → test ต้องแดง
ทุกกราฟมีป้าย "กราฟจำลองเพื่อการสอน ราคาสมมติ"

### 5.1 โครงสร้างข้อมูล (`lib/chart/types.ts`)

```ts
type TF = 'M5'|'M15'|'H1'|'H4'|'D1'|'W1';
interface Candle { o: number; h: number; l: number; c: number }
interface ScenarioSpec {
  id: string; seed: number; baseTF: TF; bars: number;
  anchors: { at: number; price: number }[];     // จุดหักเหที่ต้องแม่นเป๊ะ
  overrides?: Record<number, Candle>;           // แท่งพิเศษ (ไส้ sweep, engulfing ฯลฯ)
  noise: number;
}
// ทุก Annotation มี id, tf (วิวที่แสดงและใช้ตรวจ), และตำแหน่งเป็น index ของ base candle
type Annotation =
 | { kind:'swing'; label:'HH'|'HL'|'LH'|'LL'; bar }
 | { kind:'zone'; role:'support'|'resistance'|'demand'|'supply'|'ob'|'fvg'; dir?; from; to?; top; bottom }
 | { kind:'hline'; role:'liquidity'|'neckline'|'equilibrium'; price; from }
 | { kind:'trendline'; a:{bar,price}; b:{bar,price} }
 | { kind:'break'; type:'BOS'|'CHoCH'; dir; level; fromBar; atBar }
 | { kind:'sweep'; dir; level; fromBar; atBar }
 | { kind:'fib'; start:{bar,price}; end:{bar,price} }
 | { kind:'ema'; period: 20|50|200 }
 | { kind:'position'; dir:'long'|'short'; triggerBar; entry; sl; tp; invalidation }
interface Step { title: string; text: string; revealTo: number; show: string[] }
interface CaseStudy {
  id; setupId; style; spec: ScenarioSpec; annotations: Annotation[]; steps: Step[];
  verdict: 'win'|'loss'|'no-trade'; missing?: ChecklistItemId[]; takeaway: string;
}
```

### 5.2 การสร้างข้อมูล (`generate.ts`, `aggregate.ts`)
- PRNG แบบมี seed (mulberry32) **ห้ามใช้ `Math.random`** (กัน hydration mismatch)
- ระหว่าง anchor สองจุด แท่งต้องไม่ทะลุหรือแตะค่าสุดโต่งของ anchor; ที่แท่ง anchor ปลายไส้ (high ของยอด / low ของก้น) เท่ากับราคา anchor พอดี
- `open` = `close` แท่งก่อนหน้า (ยกเว้น override ตั้งใจทำ gap), `h ≥ max(o,c)`, `l ≤ min(o,c)`
- TF ใหญ่ได้จาก `aggregate(base, factor)` เท่านั้น → ทุก TF ของเคสเดียวกันตรงกันเสมอ
- วิว TF ใหญ่ต้องมี ≥ 40 แท่ง; แสดงเฉพาะหน้าต่างล่าสุดที่อ่านออก
- เคส `ema-pullback` ต้องมีประวัติ ≥ 250 แท่งบน TF โซน เพื่อให้ EMA200 มีค่าจริง

### 5.3 ตัวตรวจ (`detect.ts`, `validate.ts`)

| Annotation | เงื่อนไขที่ test ต้องตรวจ |
|---|---|
| swing | เป็น pivot N=2 และสูง/ต่ำกว่า swing ชนิดเดียวกันก่อนหน้าตาม label |
| BOS / CHoCH | `atBar` **ปิด** เลย level, ไม่มีแท่งปิดเลยก่อนหน้านั้นนับจาก `fromBar`, level = high/low ของ swing ที่ `fromBar`, ทิศ BOS ตามเทรนด์ / CHoCH สวนเทรนด์ |
| sweep | ไส้เลย level แต่แท่งเดียวกันปิดกลับเข้ามา |
| fvg | ขาขึ้น `c1.high < c3.low` โซน = ช่องว่างนั้น; ขาลง `c1.low > c3.high` |
| ob | แท่งสีสวนแท่งสุดท้ายก่อนขาที่ทำ BOS, ขานั้นต้องทิ้ง FVG, โซน = high–low ของแท่ง |
| support/resistance | pivot อยู่ในโซน ≥ 2 ครั้งก่อนจุดตัดสินใจ, ความสูง ≤ 1×ATR14 |
| trendline | 2 จุดแรกเป็น pivot; จุดที่ 3 ขึ้นไปคือไส้แตะเส้น (คลาด ≤ 0.2×ATR) ยังไม่ต้องเป็น pivot ที่ยืนยันแล้ว; ไม่มีแท่งปิดทะลุระหว่างทาง |
| supply/demand | มี base และขาออกตรงนิยามหัวข้อ 7, ขอบใกล้/ขอบไกลตรงกับแท่งจริง |
| เงื่อนไขของท่า | เคส win/loss ต้องครบเงื่อนไขในหัวข้อ 7 จริง เช่น `break-retest` มีแท่ง TF โซนปิดทะลุก่อน `triggerBar`; เคส no-trade ต้องขาดข้อที่ระบุใน `missing` จริง |
| fib | ปลายทั้งสองตรงกับ swing สุดโต่งของขา |
| position | `entry` = close ของ `triggerBar`; SL เลย `invalidation` 0.1–0.5×ATR; verdict win/loss ต้อง R:R ≥ 2 และเดินแท่งต่อไปแล้วโดน TP/SL ตรงกับ verdict (โดนทั้งคู่ในแท่งเดียว = test fail) |
| step | ห้าม look-ahead: ทุกอย่างที่ `show` ต้องใช้ข้อมูลไม่เกิน `revealTo` (swing โชว์ได้เมื่อมีแท่งยืนยันทางขวาครบ 2 แท่งแล้ว) |

### 5.4 Fixture สำหรับ unit test (ตรวจมือแล้ว) `[o,h,l,c]`

```
 0 [100,102,99,101]       5 [101,101.5,98,99]       10 [107.5,109,106.5,108]
 1 [101,104,100,103]      6 [99,101,98.5,100.5]     11 [108,108.5,104,104.5]
 2 [103,106,102,105]      7 [100.5,101,99,99.5]     12 [104.5,105,100.5,102.5]
 3 [105,105.5,102,102.5]  8 [99.5,104,99.4,103.8]   13 [102.5,107,102,106.5]
 4 [102.5,103,100.5,101]  9 [103.8,108,103,107.5]   14 [106.5,112,106,111.5]
```
ผลที่ต้องได้: swing high = {2,10}; swing low = {5,12}; BOS ขึ้นระดับ 106 ที่แท่ง 9; bullish FVG (แท่งกลาง) = {8,9,13}; bearish FVG = {4,11}; OB ขาขึ้น = แท่ง 7 โซน 99–101

### 5.5 คอมโพเนนต์ `components/chart/TradeChart.tsx`
- SVG ปรับตามความกว้าง, สเกลราคาแบบเส้นตรง, ฟังก์ชัน `priceToY/yToPrice/barToX/xToBar` อยู่ใน `scale.ts` และมี test round-trip
- โหมด **เล่นทีละขั้น**: ปุ่ม ◀ ▶ เปิดแท่งถึง `revealTo` และวาด annotation ทีละชั้น
- โหมด **ทายก่อนเฉลย**: ซ่อนอนาคต → ผู้ใช้ตอบ → เปิดแท่งที่เหลือ
- แท็บสลับ TF (ทิศ / โซน / เข้า), crosshair แสดงราคา, โหมดวาด (pointer events + `touch-action:none`, มี magnet ดูดเข้า OHLC)

---

## 6. นิยามกลาง (แหล่งต่าง ๆ ใช้ไม่ตรงกัน เว็บนี้ยึดตามนี้)

หน้า `/learn` ต้องบอกผู้ใช้ว่า "นี่คือนิยามที่เว็บนี้ใช้ ที่อื่นอาจต่าง"

| คำ | นิยาม |
|---|---|
| Swing high/low | ไส้สูง/ต่ำกว่า 2 แท่งทั้งซ้ายและขวา |
| เบรก | แท่ง **ปิด** เลยระดับ (ไส้ทะลุไม่นับ) |
| ขาขึ้น / ลง | swing high และ low ล่าสุดยกขึ้น (HH+HL) / ลดลง (LH+LL) |
| ไซด์เวย์ | กรอบที่แตะบนและล่างอย่างน้อยฝั่งละ 2 ครั้ง |
| BOS | ปิดเลย swing ล่าสุด **ตาม** ทิศเทรนด์ |
| CHoCH | ปิดเลย swing สำคัญ **สวน** เทรนด์ครั้งแรก (ขาขึ้น = ปิดใต้ HL ที่ส่งให้เกิด HH ล่าสุด) |
| Liquidity | บริเวณที่ stop น่าจะกองอยู่: เหนือ/ใต้ swing, equal high/low (ต่างกัน ≤ 0.1×ATR), high/low ของเมื่อวาน |
| Sweep | ไส้ทะลุ liquidity แล้วปิดกลับในแท่งเดียว |
| FVG | ช่องว่าง 3 แท่ง (ดู 5.3) |
| Order Block | แท่งสวนสีแท่งสุดท้ายก่อนขาแรงที่ทำ BOS และทิ้ง FVG |
| Premium / Discount | แบ่งขาล่าสุดที่ 50% — ครึ่งบน premium (หา sell), ครึ่งล่าง discount (หา buy) |
| Golden zone / OTE | ย่อ 50–61.8% / 62–79% |
| Breaker | OB ที่ถูกราคาปิดทะลุแล้วสลับบทบาท (อยู่ใน glossary ไม่เป็นท่า) |
| Pin bar | ไส้ด้านปฏิเสธ ≥ 2× เนื้อ และ ≥ 60% ของทั้งแท่ง |
| Engulfing | เนื้อแท่งใหม่สีตรงข้าม กลืนเนื้อแท่งก่อนทั้งหมด |
| Inside bar | high/low อยู่ในกรอบแท่งก่อน |
| ATR | ATR 14 ของ TF นั้น — ใช้เป็นหน่วยวัดความคลาดเคลื่อน |

### บทเรียน `/learn/[topic]` (11 บท)

| # | id | เนื้อหาที่ต้องมี |
|---|---|---|
| 1 | basics | XAUUSD/Forex, buy/sell, lot, spread, leverage, margin, บัญชี demo |
| 2 | candles | OHLC, pin bar, engulfing, inside bar, ต้องรอแท่งปิด |
| 3 | structure | swing, HH/HL/LH/LL, เทรนด์/กรอบ, วิธีมาร์กทีละขั้น |
| 4 | timeframes | Top-down: ทิศ → โซน → เข้า, ตาราง TF, TF เล็กห้ามชนะ TF ใหญ่ |
| 5 | support-resistance | วิธีตีโซน: หา swing ≥2 ครั้งที่ระดับใกล้กัน; แนวรับ ขอบล่าง = ไส้ต่ำสุด ขอบบน = ขอบเนื้อต่ำสุดของแท่งที่แตะ (แนวต้านกลับด้าน); สูงเกิน 1 ATR ให้ซูม TF เล็กลง; เบรกแล้วสลับบทบาท; ตีเฉพาะที่ใกล้ราคาและเด่น ≤ 2–3 โซนต่อฝั่ง |
| 6 | trendline | ขาขึ้นลากผ่าน low ที่ยกขึ้น / ขาลงผ่าน high ที่ลดลง; 2 จุดวาด จุดที่ 3 จึงยืนยัน; จุดห่างพอประมาณ; ห้ามฝืน; ยิ่งชันยิ่งอ่อน; เบรกเส้นเป็นแค่คำเตือน; channel = เส้นขนานฝั่งตรงข้าม |
| 7 | fibonacci | ขาขึ้นลากจาก low (ต้นขา) → high (ปลายขา) ใช้ปลายไส้, ขาลงกลับกัน; 38.2/50/61.8/78.6; เป็น "โซนเฝ้าดู" ไม่ใช่จุดกลับตัวแน่นอน |
| 8 | risk | R คืออะไร, R:R, win rate คุ้มทุน = 1/(1+RR) (1:1=50%, 1:2=33%, 1:3=25%), เสี่ยง 1% ต่อไม้ (ค่าแนะนำของเว็บ), เสีย 50% ต้องกำไร 100% จึงคืนทุน, ห้ามขยับ SL หนี |
| 9 | sessions-news | ตารางหัวข้อ 11, ข่าว NFP/CPI/FOMC, เว้น 30 นาทีก่อน–หลัง, spread ถ่าง |
| 10 | psychology | FOMO, เอาคืน, overtrade, ลิมิตแพ้ต่อวัน |
| 11 | smc | BOS, CHoCH, liquidity, sweep, FVG, OB, premium/discount พร้อมกราฟทุกคำ + ข้อความ "SMC เป็นกรอบการอ่านกราฟ ยังไม่มีหลักฐานทางสถิติยืนยัน ต้องทดสอบเอง" |

---

## 7. ท่าเทรด 10 ท่า (`/setups/[id]`)

**Template ทุกท่า:** ความยาก · ใช้ตอนตลาดแบบไหน · TF ตามสไตล์ · วิธีตีทีละขั้น (กราฟประกอบทุกขั้น) · เงื่อนไขเข้า (= รายการเช็กลิสต์ของท่า) · Entry/SL/TP · ยกเลิกเมื่อ · พลาดบ่อย · เคส ชนะ/แพ้/ไม่ควรเข้า · ปุ่ม "ฝึกท่านี้"

**กฎร่วม** (เขียนฝั่ง buy; sell กลับด้าน)
- เข้าที่ **ราคาปิดของแท่งยืนยัน** บน TF เข้า
- แท่งยืนยัน = bullish pin bar / bullish engulfing / CHoCH ขึ้นบน TF เข้า
- SL = เลยจุดยกเลิก + buffer 0.2×ATR (บวก spread)
- R:R ถึง TP ต้อง ≥ 1:2 ไม่ถึง = ไม่เข้า

| id (ระดับ) | ตีอะไร | เงื่อนไขเข้า | SL (เลย) / TP | ยกเลิก | เคส "ไม่ควรเข้า" |
|---|---|---|---|---|---|
| `sr-bounce` (1) | โซนแนวรับ/ต้านตามบท 5 | ราคาแตะโซน + แท่งยืนยัน + ไม่สวนทิศใหญ่ | ไส้ต่ำสุดของโซน/แท่งสัญญาณ ; แนวต้าน/swing high ถัดไป | TF โซนปิดใต้โซน | แตะโซนแต่ไม่มีแท่งยืนยัน |
| `break-retest` (1) | โซนที่ถูกแตะ ≥2 | TF โซนปิดทะลุ → ย่อกลับมาแตะโซนเดิม → แท่งยืนยัน | อีกฝั่งของโซน ; swing ถัดไปหรือความสูงกรอบเดิม | ปิดกลับเข้ากรอบ (เบรกหลอก) | ทะลุแค่ไส้ |
| `trendline-pullback` (2) | เทรนด์ไลน์ตามบท 6 | แตะครั้งที่ 3 ขึ้นไป + แท่งยืนยัน | swing low ที่แตะเส้น ; swing high ล่าสุด | ปิดใต้เส้น | มีแค่ 2 จุด |
| `range` (2) | ขอบบน/ล่างเป็นโซน + เส้นกลาง 50% | อยู่ขอบกรอบเท่านั้น + แท่งปฏิเสธ | นอกกรอบ ; ขอบตรงข้าม | ปิดนอกกรอบ | ราคาอยู่กลางกรอบ |
| `supply-demand` (2) | base 1–6 แท่งเล็ก (เนื้อ ≤50%) ก่อนขาออกแรง ≥2×ATR. Demand: ขอบใกล้ = ขอบเนื้อบนสุดของ base; ขอบไกล = ไส้ต่ำสุดของ base+ขาออก (rally-base-rally) หรือของทั้งชุดรวมขาเข้า (drop-base-rally). Supply กลับด้าน | โซนยังสด (ไม่เคยกลับมา) + ตามทิศใหญ่ + แท่งยืนยัน | ขอบไกล ; โซนตรงข้าม/swing | ปิดเลยขอบไกล | โซนถูกกลับมาแล้ว |
| `fib-golden-zone` (2) | Fib ตามบท 7 | ย่อเข้า 50–61.8% + มีเหตุผลซ้อน (S/R, OB หรือเทรนด์ไลน์) + แท่งยืนยัน | จุดต่ำสุดของการย่อ ; ปลายขา (0%) | ปิดเลย 78.6% | Fib โดด ๆ ไม่มีอะไรซ้อน |
| `ema-pullback` (2) | EMA 20/50/200 บน TF โซน | 20>50>200, ราคาเหนือ 200, ย่อเข้าโซน 20–50, แท่งยืนยันที่ปิดกลับเหนือ EMA20 | swing low ของการย่อ ; swing high ล่าสุด | ปิดใต้ EMA50 | EMA พันกัน |
| `reversal-patterns` (2) | Double top/bottom (สองยอดต่างกัน ≤0.5×ATR) และ Head & Shoulders; ต้องมีเทรนด์มาก่อน; neckline | แท่งปิดทะลุ neckline → รอ retest → แท่งยืนยัน | จุดสุดของการ retest ; ความสูง pattern ฉายจาก neckline | ปิดกลับข้าม neckline | ยังไม่เบรก neckline |
| `smc-bos-continuation` (3) | BOS ล่าสุด → OB/FVG ต้นขา → premium/discount | เทรนด์ใหญ่ชัด + โซนอยู่ใน discount + ย่อเข้าโซน + แท่งยืนยัน | OB ; high ที่ BOS สร้าง/liquidity ถัดไป | ปิดใต้ OB | OB อยู่ใน premium |
| `smc-sweep-choch` (3) | Liquidity + โซน TF ใหญ่ | sweep → CHoCH บน TF เข้าด้วยขาแรงที่ทิ้ง FVG → ย่อเข้า FVG/OB → แท่งยืนยัน | ปลายไส้ของ sweep ; liquidity ฝั่งตรงข้าม | ราคากลับไปทะลุปลาย sweep | sweep แล้วไม่มี CHoCH |

**เคส 30 เคส** = ท่าละ 3 (ชนะ 1, แพ้ 1, ไม่ควรเข้า 1) กระจายให้ครบทั้ง Day / Swing / Scalp และมีทั้ง buy และ sell
เคส "แพ้" = ทำถูกเงื่อนไขครบแต่โดน SL เพื่อสอนว่าท่าที่ดีก็แพ้ได้

---

## 8. `/finder` — เจอกราฟแบบนี้ต้องทำอะไร (ฟีเจอร์หลัก)

**Flow 3 คลิก:** (1) เลือกรูปกราฟ TF ใหญ่ (การ์ดภาพ: ขาขึ้น / ขาลง / กรอบ / มั่ว) → (2) เลือกรูปว่าราคาอยู่ตรงไหน → (3) การ์ดคำตอบ

**การ์ดคำตอบมี:** กราฟประกอบ · ดู TF ไหน (ตามสไตล์) · ตีอะไรตามลำดับ 1-2-3 · รออะไรก่อนเข้า · SL/TP ตรงไหน · **ห้ามทำอะไร** · ลิงก์ท่าและเคส · ปุ่มไปเช็กลิสต์

| id | สถานการณ์ | ตีอะไร | รออะไร / ทำอะไร | ท่า | ห้าม |
|---|---|---|---|---|---|
| S01 | ขาขึ้น ราคาพุ่งห่างโซน | โซนต้นขา (demand/OB/FVG), Fib ขาล่าสุด | รอย่อกลับ | sr, fib, smc-bos | ไล่ซื้อ |
| S02 | ขาขึ้น ย่อถึงโซน | โซน + เทรนด์ไลน์/EMA | แท่งยืนยัน buy; TP high เดิม | sr, trendline, ema, fib, smc-bos | sell สวน / buy ก่อนแท่งปิด |
| S03 | ขาขึ้น เพิ่งปิดใต้ HL | ระดับ CHoCH, โซน LH ที่อาจเกิด | หยุด buy; รอ LH + BOS ลง | smc, reversal | ช้อนซื้อ |
| S04 | ขาลง ราคาดิ่งห่างโซน | กลับด้าน S01 | รอเด้งกลับ | sr, fib, smc-bos | ไล่ขาย |
| S05 | ขาลง เด้งถึงโซน | กลับด้าน S02 | แท่งยืนยัน sell | เหมือน S02 | buy สวน |
| S06 | ขาลง เพิ่งปิดเหนือ LH | กลับด้าน S03 | หยุด sell; รอ HL + BOS ขึ้น | smc, reversal | รีบ sell ต่อ |
| S07 | กรอบ ราคาชนขอบบน | โซนกรอบ + เส้นกลาง | แท่งปฏิเสธ → sell; TP ขอบล่าง | range, sr | buy เพราะคิดว่าจะเบรก |
| S08 | กรอบ ราคาชนขอบล่าง | กลับด้าน S07 | → buy | range, sr | sell |
| S09 | กรอบ ราคาอยู่กลาง | กรอบ | **ไม่ทำอะไร** ตั้งแจ้งเตือนที่ขอบ | — | เข้าไม้ |
| S10 | เพิ่งปิดทะลุกรอบ/แนว | โซนที่ถูกเบรก | รอ retest | break-retest | ไล่ตามแท่งเบรก |
| S11 | ไส้กวาด high/low แล้วดึงกลับ | liquidity, sweep, ระดับ CHoCH บน TF เข้า | รอ CHoCH | smc-sweep | เข้าทันทีที่เห็นไส้ |
| S12 | สองยอด/สองก้น หรือ H&S ที่โซน TF ใหญ่ | neckline | รอปิดทะลุ neckline | reversal | เดาว่าจะกลับตัว |
| S13 | โครงสร้างมั่ว หรือมีข่าวแรงใน 30 นาที | — | **อยู่เฉย ๆ** | — | เข้าไม้ |

---

## 9. `/start` — เริ่มจากตรงไหน (ไม่ล็อกหน้า แค่แนะนำ + ติ๊กความคืบหน้า)

| ขั้น | ทำอะไร | ผ่านเมื่อ (วัดจากข้อมูลในเว็บ) |
|---|---|---|
| 1 รู้จักของ | บท basics, candles, risk | อ่านครบ + quiz แท่งเทียน ≥ 80% |
| 2 อ่านทิศ | บท structure, timeframes | quiz เทรนด์ ≥ 80% |
| 3 ตีโซน | บท support-resistance | ฝึกตีโซนผ่าน 4 ด่าน |
| 4 ท่าแรก | `sr-bounce` + `break-retest` | อ่าน 6 เคส + quiz ตัดสินใจ ≥ 70% |
| 5 ลงสนาม demo | ใช้ **ท่าเดียว** + checklist + journal | บันทึก ≥ 30 ไม้ |
| 6 ต่อยอด | trendline, fib, ema, range, reversal | เลือกเพิ่มทีละท่า |
| 7 SMC | บท smc, supply-demand, smc-bos, smc-sweep | ทำหลังขั้น 5 |

---

## 10. ฝึกฝน

### `/quiz` — อย่างน้อย 40 ข้อ
เทรนด์ 8 · BOS/CHoCH/sweep 8 · เลือกโซนที่ถูก 8 · แท่งเทียน 6 · ตัดสินใจ "เข้า / รอ / ไม่เข้า" 10
- ตอบแล้วเฉลยทันที: เปิดแท่งต่อ + วาด annotation + เหตุผล + ลิงก์บทเรียน
- ทบทวนแบบ Leitner 3 กล่อง (กลับมาใน 0 / 2 / 7 วัน; ตอบผิดกลับกล่องแรก)
- เก็บความแม่นแยกหมวด → โชว์ "จุดอ่อน" บน Dashboard
- กราฟของทุกข้อผ่านตัวตรวจชุดเดียวกับเคส

### `/practice` — อย่างน้อย 15 ด่าน
มาร์ก swing 3 · ตีโซน 4 · เทรนด์ไลน์ 2 · Fib 2 · มาร์ก OB/FVG/BOS 3 · วาง Entry/SL/TP 1

เกณฑ์ตรวจ (`lib/practice/score.ts` + test)

| เครื่องมือ | ผ่านเมื่อ |
|---|---|
| โซน | จุดกลางต่างจากเฉลย ≤ 0.5×ATR และความสูง ≤ 2× max(ความสูงเฉลย, 0.5×ATR); ≤ 1×ATR = เกือบถูก |
| เทรนด์ไลน์ | ที่ทุกแท่งจุดสัมผัสของเฉลย เส้นผู้ใช้ห่าง ≤ 0.5×ATR |
| swing | เลือกแท่งคลาด ≤ 1 และ label ถูก |
| Fib | ปลายคลาด ≤ 1 แท่ง และ ≤ 0.25×ATR, ทิศถูก |
| Entry/SL/TP | entry อยู่ในโซนเข้า, SL เลยจุดยกเลิก, R:R ≥ 2 |

หลังตรวจ: ซ้อนเส้นผู้ใช้ (ขาว) กับเฉลย (เขียวประ) และบอกความผิดเฉพาะจุด เช่น "ลาก Fib กลับหัว", "SL อยู่ในโซน", "โซนกว้างเกินไป"

---

## 11. เครื่องมือใช้งานจริง

### Session (`lib/session.ts`)
คำนวณจาก `America/New_York` ด้วย `Intl` (ห้าม hardcode offset เพราะ DST) แสดงเป็น `Asia/Bangkok`

| ช่วง (เวลานิวยอร์ก) | ไทย ช่วง US summer | ไทย ช่วง US winter |
|---|---|---|
| Asia 20:00–22:00 | 07:00–09:00 | 08:00–10:00 |
| London open 02:00–05:00 | 13:00–16:00 | 14:00–17:00 |
| New York AM 07:00–10:00 | 18:00–21:00 | 19:00–22:00 |
| London close 10:00–12:00 | 21:00–23:00 | 22:00–00:00 |
| ข่าว NFP / CPI 08:30 | 19:30 | 20:30 |
| FOMC 14:00 | 01:00 (วันถัดไป) | 02:00 (วันถัดไป) |

ตลาดปิด ศุกร์ 17:00 – อาทิตย์ 17:00 (นิวยอร์ก) · ระบุว่า killzone เป็นธรรมเนียมของสาย ICT แต่ละแหล่งให้เวลาต่างกันเล็กน้อย · ไม่ดึงปฏิทินข่าวสด ให้ลิงก์ [BLS](https://www.bls.gov/schedule/) และ [FOMC](https://www.federalreserve.gov/monetarypolicy/fomccalendars.htm)

### `/checklist`
1. เลือกท่า + ทิศ buy/sell
2. ข้อร่วม: ทิศ TF ใหญ่ชัด · อยู่ที่โซนสำคัญ · แท่งยืนยันปิดแล้ว · SL อยู่หลังจุดที่ "ถ้าไปถึง = คิดผิด" · R:R ≥ 2 · คิดขนาดไม้แล้ว · ไม่มีข่าวแรงใน 30 นาที · ยังไม่ชนลิมิตแพ้ของวัน · ไม่ได้เข้าเพราะ FOMO/อยากเอาคืน
3. + ข้อเฉพาะของท่า (หัวข้อ 7)
4. ผล: ครบ = เขียว "ครบเงื่อนไข (ไม่ได้การันตีกำไร)" / ไม่ครบ = แดง "ยังไม่ควรเข้า" + บอกข้อที่ขาด
5. ปุ่ม "บันทึกลง Journal" เติมข้อมูลให้อัตโนมัติ

### เครื่องคิดขนาดไม้ (`lib/risk.ts`)
```
riskUSD   = balance × risk%
stopDist  = |entry − sl| + spread
Gold      : lots = riskUSD / (stopDist × contractSize)        // contractSize = 100 oz
XXXUSD    : lots = riskUSD / (stopPips × pip × 100000)        // pip = 0.0001
USDJPY ฯลฯ : pipValuePerLot = 0.01 × 100000 / price ; lots = riskUSD / (stopPips × pipValuePerLot)
ปัดลง     : Math.floor(lots / 0.01 + 1e-9) × 0.01
margin    : lots × contractSize × price / leverage
```
- ปัดแล้ว < 0.01 → **"ความเสี่ยงเกินที่ตั้งไว้ อย่าเข้าไม้นี้"** (ห้ามปัดขึ้น)
- ตรวจว่า SL/TP อยู่ถูกฝั่งตามทิศ, เตือนเมื่อ risk > 2%
- แสดง: lot, เงินที่เสียถ้าโดน SL, เงินที่ได้ถ้าถึง TP, R:R, margin
- ทองให้พูดเป็น "ระยะ $" ไม่ใช้คำว่า pip (แต่ละโบรกเกอร์นิยามต่างกัน) และบอกให้เช็ก contract size กับโบรกเกอร์
- บัญชีคิดเป็น USD; คู่ cross อื่นไม่รองรับในเวอร์ชันแรก

**Test vectors** (spread = 0)
| input | ผล |
|---|---|
| ทุน 1000, 1%, ทอง 4000 → SL 3995 | 0.02 lot |
| risk $10, ระยะ $15 | ต่ำกว่า 0.01 → ห้ามเข้า |
| risk $50, ระยะ $5 | 0.10 lot |
| EURUSD risk $100, 20 pips | 0.50 lot |
| USDJPY 150.00 risk $100, 20 pips | 0.75 lot |
| ทอง 0.02 lot, ราคา 4000, 1:100 | margin $80 |

### Journal
- **ฟิลด์:** วันเวลา, symbol, buy/sell, สไตล์, ท่า, TF, entry, SL, TP, lot, risk $, exit, ผล (win/loss/BE/open), P/L $ (กรอกเอง), รูปก่อน/หลัง, ผล checklist ตอนเข้า, อารมณ์, แท็กความผิดพลาด (ไล่ราคา, ไม่รอแท่งปิด, ขยับ SL, ไม่มีแผน, เอาคืน, เข้าช่วงข่าว, lot เกิน, ปิดกำไรเร็ว), บทเรียนที่ได้
- **R:** buy `(exit−entry)/(entry−sl)` ; sell `(entry−exit)/(sl−entry)` (entry 4000, SL 3995, exit 4010 = +2R)
- **สถิติ:** จำนวนไม้, win rate = win/(win+loss), R เฉลี่ย (expectancy), R สะสม (กราฟ), แยกตามท่า/session/แท็กผิดพลาด, และ **เทียบ "เช็กลิสต์ครบ" กับ "ไม่ครบ"**

### การเก็บข้อมูล
- `localStorage` key ขึ้นต้น `ts.v1.` : settings, ความคืบหน้า, quiz
- IndexedDB (`idb`): journal และรูป (ย่อด้านยาว ≤ 1600px เป็น WebP)
- อ่านฝั่ง client เท่านั้น (กัน hydration mismatch), เรียก `navigator.storage.persist()`
- Export = ไฟล์ JSON เดียว `{ schemaVersion: 1, ... }` รวมรูป base64 ; Import ตรวจด้วย zod, เลือก "รวม" (id ซ้ำใช้ `updatedAt` ใหม่กว่า) หรือ "แทนที่" (ต้องกดยืนยัน) ; ไฟล์เสียต้องไม่ทำข้อมูลเดิมหาย
- บอกชัดบนหน้า settings: ข้อมูลอยู่เฉพาะเบราว์เซอร์นี้ มือถือกับคอมไม่ sync กัน และเตือนเมื่อไม่ได้ Export เกิน 14 วัน

### คำเตือนที่ต้องมี (หน้า `/start`, footer และ settings)
- เว็บเพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุน กราฟเป็นข้อมูลจำลอง
- ESMA (2018) พบว่าบัญชีรายย่อยที่เทรด CFD 74–89% ขาดทุน → ฝึก demo ก่อน
- ในไทย: ธปท. ระบุว่าไม่เคยให้ใบอนุญาตธุรกิจ Forex แก่บุคคลทั่วไป การทำธุรกรรมเงินตราต่างประเทศต้องทำกับผู้ได้รับอนุญาต และการให้บริการ/ชักชวนโดยไม่ได้รับอนุญาตมีความผิด ([ธปท. 2565](https://www.bot.or.th/th/news-and-media/news/news-20220919.html)) → ตรวจสถานะโบรกเกอร์และกฎหมายล่าสุดก่อนใช้เงินจริง
- ห้ามใส่ลิงก์หรือชื่อแนะนำโบรกเกอร์

---

## 12. โครงสร้างไฟล์และ Phase

```
app/            layout, globals.css, page, start/, learn/[topic], setups/[id], finder/,
                cases/[id], checklist/, quiz/, practice/, journal/{,entry,stats},
                glossary/, settings/
components/     layout/ ui/ guide/ chart/ finder/ checklist/ quiz/ practice/ journal/
content/        lessons/ setups/ situations/ cases/ quiz/ practice/ glossary.ts roadmap.ts   (TypeScript มี type)
lib/            chart/{types,generate,aggregate,indicators,detect,validate,scale}.ts
                practice/score.ts  quiz/leitner.ts  journal/{db,stats,transfer}.ts
                risk.ts session.ts settings.ts progress.ts search.ts
```

| Phase | งาน | ผ่านเมื่อ |
|---|---|---|
| 0 | scaffold, ธีม, shell, เมนู, header, หน้าเปล่าครบทุก route | build ผ่าน, เปิดเทียบ ROOC แล้วโทนตรง |
| 1 | chart engine + validators + tests; **ทำเส้นทางเดียวให้จบ**: บท support-resistance + ท่า `sr-bounce` + 3 เคส + 3 quiz + 1 ด่านฝึก | test ผ่าน → **หยุด ให้ผู้ใช้ดูความเข้าใจง่ายและหน้าตา แล้วรอ OK** |
| 2 | บทเรียน 11, ท่า 10, เคส 30, finder 13, glossary, roadmap | ตัวตรวจเนื้อหาผ่านทั้งหมด |
| 3 | quiz ≥ 40, practice ≥ 15 | เกณฑ์ตรวจมี test |
| 4 | checklist, calculator, journal, stats, export/import, settings, dashboard | test vectors ผ่าน |
| 5 | เก็บงานมือถือ, ⌘K, README (ไทย), deploy Vercel (ถามผู้ใช้ก่อน) | หัวข้อ 13 ครบ |

**ไม่ทำในรอบนี้:** ราคาสด, สัญญาณอัตโนมัติ, ต่อโบรกเกอร์, login/DB, หลายภาษา, ตลาดอื่น

---

## 13. Verification

**คำสั่ง** (ต้องผ่านหมด): `npm run typecheck` · `npm run lint` · `npm test` · `npm run build`

**Test ที่ต้องมี**
- generate: seed เดิมได้ข้อมูลเดิม, anchor ตรงเป๊ะ, OHLC ถูกต้อง; aggregate; EMA/ATR
- detect: fixture หัวข้อ 5.4
- **content**: วนทุกเคส/quiz/ด่านฝึก รันตัวตรวจ 5.3 ; ทุกท่ามีครบ win/loss/no-trade ; ทุกลิงก์ภายใน id มีจริง
- risk (ตาราง test vectors), R multiple, stats
- session: 2026-07-15 07:00 NY = 18:00 ไทย ; 2026-12-15 07:00 NY = 19:00 ไทย ; วันเสาร์ = ตลาดปิด
- export → import ได้ข้อมูลเท่าเดิม ; ไฟล์เสียถูกปฏิเสธ

**ทดสอบในเบราว์เซอร์จริง** (เดสก์ท็อป และกว้าง 390px แบบสัมผัส)
1. สลับสไตล์ → TF ในบทเรียน ท่า และ finder เปลี่ยนตาม และจำค่าหลัง refresh
2. finder: ครบ 13 สถานการณ์ ลิงก์ไปท่า/เคสได้
3. เคส: เล่นทีละขั้น ไม่เห็นอนาคตก่อนเวลา
4. practice: ลากโซนด้วยนิ้วได้ หน้าไม่เลื่อนตาม, เฉลยถูกทั้งกรณีผ่านและไม่ผ่าน
5. checklist → บันทึก journal พร้อมรูป → สถิติอัปเดต
6. Export → ล้างข้อมูล → Import → กลับมาครบรวมรูป
7. console ไม่มี error / hydration warning

---

## 14. แหล่งอ้างอิง

ความน่าเชื่อถือต่างกัน: กฎหมาย/สถิติใช้แหล่งทางการ ; การตีกราฟใช้ ChartSchool ; SMC/ICT มาจากบทความและชุมชน ไม่มีมาตรฐานกลาง ; ตัวเลขเกณฑ์ที่เป็น ATR, buffer, คะแนนฝึก และ roadmap เป็น **ค่าที่ผู้วางแผนกำหนดเอง** ปรับได้

- กฎหมายไทย: [ธปท. 19 ก.ย. 2565](https://www.bot.or.th/th/news-and-media/news/news-20220919.html) · [Infoquest 24 มิ.ย. 2569](https://www.infoquest.co.th/2026/605090)
- สถิติ CFD: [ESMA](https://www.esma.europa.eu/node/84933)
- ตีกราฟ: ChartSchool [Trend Lines](https://chartschool.stockcharts.com/table-of-contents/chart-analysis/trend-lines) · [Support & Resistance](https://chartschool.stockcharts.com/table-of-contents/chart-analysis/support-and-resistance) · [Fibonacci](https://chartschool.stockcharts.com/table-of-contents/chart-analysis/chart-annotation-tools/fibonacci-retracements) · [Head & Shoulders](https://chartschool.stockcharts.com/table-of-contents/chart-analysis/chart-patterns/head-and-shoulders-top) · [Double Top](https://chartschool.stockcharts.com/table-of-contents/chart-analysis/chart-patterns/double-top-reversal)
- SMC / ICT: [MQL5 SMC guide](https://www.mql5.com/en/blogs/post/772364) · [Supply & Demand (LuxAlgo)](https://www.luxalgo.com/library/concept/supply-and-demand-zones/) · [Killzones](https://innercircletrader.net/tutorials/master-ict-kill-zones/)
- ทอง contract size: [FXNX](https://fxnx.com/en/blog/mt5-xauusd-contract-size-why-1-lot-100-oz)

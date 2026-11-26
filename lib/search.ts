import { CASES } from '@/content/cases';
import { GLOSSARY } from '@/content/glossary';
import { LESSONS, SETUPS } from '@/content/meta';
import { SITUATIONS } from '@/content/situations';
import { TECHNIQUES } from '@/content/techniques';
import { TOOLS } from '@/content/tools';
import { NAV } from '@/components/layout/nav';

export interface SearchItem {
  href: string;
  label: string;
  hint: string;
}

/** รายการค้นหาของ ⌘K (เฉพาะสิ่งที่เปิดแล้วมีเนื้อหา + หน้าหลักทุกหน้า) */
export const SEARCH_ITEMS: SearchItem[] = [
  ...NAV.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, hint: g.label }))),
  ...LESSONS.filter((l) => l.ready).map((l) => ({ href: `/learn/${l.id}`, label: l.title, hint: `บทเรียน · ${l.short}` })),
  ...SETUPS.filter((s) => s.ready).map((s) => ({ href: `/setups/${s.id}`, label: s.name, hint: `ท่าเทรด · ${s.short}` })),
  ...TECHNIQUES.map((t) => ({ href: `/practice/${t.id}`, label: `ฝึกตี ${t.name}`, hint: `สนามฝึก · ${t.summary}` })),
  ...TOOLS.map((t) => ({ href: `/tools/${t.id}`, label: t.name, hint: `เครื่องมือ TradingView · ${t.tvName}` })),
  ...SITUATIONS.map((s) => ({ href: `/finder/${s.id}`, label: s.title, hint: 'เจอกราฟแบบนี้' })),
  ...CASES.map((c) => ({ href: `/cases/${c.id}`, label: c.title, hint: `เคสตัวอย่าง · ${c.id}` })),
  ...GLOSSARY.map((t) => ({ href: `/glossary#${t.id}`, label: t.term, hint: `ศัพท์ · ${t.short}` })),
];

export function search(query: string): SearchItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return SEARCH_ITEMS;
  return SEARCH_ITEMS.filter((i) => `${i.label} ${i.hint} ${i.href}`.toLowerCase().includes(q));
}

import {
  BookOpen, Calculator, CandlestickChart, ChartColumn, ClipboardList, Compass, LayoutDashboard, Library, PencilRuler, PenTool, Route, Settings, SpellCheck, Target,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

export const NAV: NavGroup[] = [
  {
    label: 'เริ่มต้น',
    items: [
      { href: '/', label: 'ภาพรวม', icon: LayoutDashboard },
      { href: '/start', label: 'เริ่มจากตรงไหน', icon: Route },
    ],
  },
  {
    label: 'ความรู้',
    items: [
      { href: '/learn', label: 'บทเรียน', icon: BookOpen },
      { href: '/setups', label: 'ท่าเทรด', icon: Target },
      { href: '/tools', label: 'เครื่องมือ TradingView', icon: PenTool },
      { href: '/glossary', label: 'ศัพท์', icon: SpellCheck },
    ],
  },
  {
    label: 'ใช้งานจริง',
    items: [
      { href: '/finder', label: 'เจอกราฟแบบนี้', icon: Compass },
      { href: '/cases', label: 'เคสตัวอย่าง', icon: Library },
      { href: '/checklist', label: 'เช็กลิสต์ + คิดไม้', icon: Calculator },
    ],
  },
  {
    label: 'ฝึกฝน',
    items: [
      { href: '/quiz', label: 'แบบทดสอบ', icon: CandlestickChart },
      { href: '/practice', label: 'สนามฝึกตีเส้น', icon: PencilRuler },
    ],
  },
  {
    label: 'บันทึก',
    items: [
      { href: '/journal', label: 'สมุดบันทึก', icon: ClipboardList },
      { href: '/journal/stats', label: 'สถิติ', icon: ChartColumn },
    ],
  },
  { label: 'อื่น ๆ', items: [{ href: '/settings', label: 'ตั้งค่า', icon: Settings }] },
];

const ITEMS = NAV.flatMap((g) => g.items.map((item) => ({ ...item, group: g.label })));

/** เมนูที่ตรงกับ path (เลือกอันที่เจาะจงที่สุด) */
export function activeItem(pathname: string) {
  return ITEMS.filter((i) => (i.href === '/' ? pathname === '/' : pathname === i.href || pathname.startsWith(`${i.href}/`))).sort(
    (a, b) => b.href.length - a.href.length,
  )[0];
}

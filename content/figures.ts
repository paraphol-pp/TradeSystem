/** ภาพประกอบที่ดึงจากเคส: ภาพจึงตรงกับข้อมูลที่ผ่านตัวตรวจแล้วเสมอ */
import type { CaseStudy, FigureData } from '@/lib/content-types';
import { STYLES } from '@/lib/styles';
import { CASES } from './cases';

export const caseById = (id: string): CaseStudy => {
  const found = CASES.find((c) => c.id === id);
  if (!found) throw new Error(`unknown case ${id}`);
  return found;
};

/** ภาพจากขั้นที่ index ของเคส (แก้บางค่าได้ เช่น revealTo หรือรายการที่แสดง) */
export function figureFrom(id: string, index: number, caption: string, override: { show?: string[]; revealTo?: number; window?: number } = {}): FigureData {
  const study = caseById(id);
  const step = study.steps[index];
  const info = STYLES[study.style];
  const show = override.show ?? step.show;
  return {
    spec: study.spec,
    annotations: study.annotations.filter((a) => show.includes(a.id)),
    view: step.view,
    role: step.view === info.bias ? 'bias' : step.view === info.zone ? 'zone' : 'entry',
    revealTo: override.revealTo ?? step.revealTo,
    caption,
    window: override.window ?? step.window,
  };
}

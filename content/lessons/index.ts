import type { Lesson, LessonId } from '@/lib/content-types';
import { CORE_LESSONS } from './core';
import { SUPPORT_RESISTANCE } from './support-resistance';

export const LESSON_CONTENT: Partial<Record<LessonId, Lesson>> = Object.fromEntries([...CORE_LESSONS, SUPPORT_RESISTANCE].map((l) => [l.id, l]));

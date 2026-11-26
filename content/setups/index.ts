import type { Setup, SetupId } from '@/lib/content-types';
import { SETUP_DEFINITIONS } from './definitions';
import { SR_BOUNCE } from './sr-bounce';

export const SETUP_CONTENT: Partial<Record<SetupId, Setup>> = Object.fromEntries([SR_BOUNCE, ...SETUP_DEFINITIONS].map((s) => [s.id, s]));

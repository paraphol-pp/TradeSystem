import type { CaseStudy, SetupId } from '@/lib/content-types';
import { BREAK_RETEST_CASES } from './break-retest';
import { EMA_CASES } from './ema-pullback';
import { FIB_CASES } from './fib-golden-zone';
import { RANGE_CASES } from './range';
import { REVERSAL_CASES } from './reversal-patterns';
import { SMC_BOS_CASES } from './smc-bos-continuation';
import { SMC_SWEEP_CASES } from './smc-sweep-choch';
import { SR_BOUNCE_CASES } from './sr-bounce';
import { SUPPLY_DEMAND_CASES } from './supply-demand';
import { TRENDLINE_CASES } from './trendline-pullback';

/** เรียงตามลำดับท่าใน content/meta.ts */
export const CASES: CaseStudy[] = [
  ...SR_BOUNCE_CASES,
  ...BREAK_RETEST_CASES,
  ...TRENDLINE_CASES,
  ...RANGE_CASES,
  ...SUPPLY_DEMAND_CASES,
  ...FIB_CASES,
  ...EMA_CASES,
  ...REVERSAL_CASES,
  ...SMC_BOS_CASES,
  ...SMC_SWEEP_CASES,
];

export const findCase = (id: string) => CASES.find((c) => c.id === id);
export const casesOf = (setupId: SetupId) => CASES.filter((c) => c.setupId === setupId);

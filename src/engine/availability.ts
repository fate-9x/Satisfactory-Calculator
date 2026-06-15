import type { PlanResult } from '../types';
import { solvePlan, type SolveOptions } from './solver';
import { getItemName } from './recipeIndex';

export interface AvailableResource {
  item: string;
  ratePerMin: number;
}

export interface MaxProducibleResult {
  maxRatePerMin: number;
  plan: PlanResult;
  limiting: string;
}

/**
 * Given a set of available raw resources (per minute), determine the maximum
 * rate of `targetItemId` that can be sustained, and return a full plan solved
 * at that rate.
 *
 * Approach:
 * 1. Solve the plan for 1 unit/min of the target to find the raw resource
 *    requirements per 1 unit/min ("unit plan").
 * 2. For each raw resource required by the unit plan, compute
 *    ratio = available_i / required_i (required_i is the per-1-unit rate).
 *    The overall max rate is the minimum of these ratios.
 * 3. Any raw resource required by the unit plan but NOT present in
 *    `available` makes maxRate 0, with a warning naming the missing resource.
 * 4. Re-solve the full plan at the resulting maxRate (0 if none could be
 *    determined, or if a required resource is entirely missing).
 */
export function maxProducible(
  targetItemId: string,
  available: AvailableResource[],
  tier: number,
  opts: SolveOptions = { overclock: false },
): MaxProducibleResult {
  const unitPlan = solvePlan(targetItemId, 1, tier, opts);

  const availableByItem = new Map<string, number>();
  for (const a of available) {
    availableByItem.set(a.item, (availableByItem.get(a.item) ?? 0) + a.ratePerMin);
  }

  let maxRatePerMin = Infinity;
  let limiting = '';
  const warnings: string[] = [];

  if (unitPlan.rawTotals.length === 0) {
    // Target requires no raw resources at all (e.g. it IS a raw resource, or
    // has zero raw requirements). Treat as unconstrained; fall back to 0
    // since we have nothing to size against.
    maxRatePerMin = 0;
    limiting = 'none';
  } else {
    for (const raw of unitPlan.rawTotals) {
      const requiredPerUnit = raw.ratePerMin; // required per 1 unit/min of target
      if (requiredPerUnit <= 0) continue;

      const availableRate = availableByItem.get(raw.item);
      if (availableRate === undefined) {
        const msg = `Missing required resource: ${raw.itemName}`;
        warnings.push(msg);
        maxRatePerMin = 0;
        limiting = raw.item;
        continue;
      }

      const ratio = availableRate / requiredPerUnit;
      if (ratio < maxRatePerMin) {
        maxRatePerMin = ratio;
        limiting = raw.item;
      }
    }
  }

  if (!Number.isFinite(maxRatePerMin) || maxRatePerMin < 0) {
    maxRatePerMin = 0;
  }

  const plan = solvePlan(targetItemId, maxRatePerMin, tier, opts);
  for (const w of warnings) {
    if (!plan.warnings.includes(w)) plan.warnings.push(w);
  }

  return {
    maxRatePerMin,
    plan,
    limiting: limiting || getItemName(targetItemId),
  };
}

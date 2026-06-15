import type { PlanNode, PlanResult } from '../types';
import logisticsData from '../data/logistics.json';
import type { LogisticsData } from '../types';
import {
  itemsById,
  buildingsById,
  getRecipeForItem,
  getItemName,
  getBuildingName,
} from './recipeIndex';
import { DEFAULT_CLOCK_PERCENT, effectiveRate, powerForClock } from './overclock';
import { chooseBelt, choosePipe } from './logistics';

const logistics: LogisticsData = logisticsData as LogisticsData;

/**
 * Fallback extraction rate (items/min, or m^3/min for fluids) used when a raw
 * resource has no entry in `logistics.miners`. This mirrors the vanilla
 * Satisfactory NORMAL-purity rate for Water Extractors / Oil Extractors
 * (120 m^3/min). The dataset does not provide per-extractor rates, so this
 * constant is a documented assumption local to the solver (no data files
 * were modified).
 */
const FLUID_EXTRACTOR_RATE_PER_MIN = 120;

/** Maps a raw fluid item id to the building used to extract it (if any). */
const FLUID_EXTRACTOR_BUILDING: Record<string, string> = {
  water: 'water_extractor',
  crude_oil: 'oil_extractor',
};

export interface SolveOptions {
  overclock: boolean;
  /** Clock speed (%) applied to every machine when `overclock` is true. Ignored when false (always 100). */
  clockPercent?: number;
}

interface SolveContext {
  tier: number;
  options: SolveOptions;
  /** Effective clock (%) applied to machines: clockPercent when overclock on, else 100. */
  clock: number;
  /** item ids currently on the path from root to this node (cycle guard) */
  pathStack: Set<string>;
  warnings: string[];
}

/**
 * Build a leaf PlanNode for a raw resource (extracted via miner/extractor),
 * or for a non-raw item that has no recipe unlocked at the current tier.
 */
function buildRawNode(itemId: string, ratePerMin: number, ctx: SolveContext): PlanNode {
  const item = itemsById.get(itemId);
  const itemName = getItemName(itemId);
  const isFluid = item?.isFluid ?? false;
  const warnings: string[] = [];

  // Logistics for this node's output.
  const { mk: beltMk, lines: beltLines } = chooseBelt(ratePerMin, ctx.tier, logistics);
  const { mk: pipeMk, lines: pipeLines } = choosePipe(ratePerMin, ctx.tier, logistics);

  const node: PlanNode = {
    item: itemId,
    itemName,
    ratePerMin,
    isRaw: true,
    machineCount: 0,
    clockPercent: DEFAULT_CLOCK_PERCENT,
    powerMW: 0,
    lines: isFluid ? pipeLines : beltLines,
    isFluid,
    children: [],
  };
  if (isFluid) {
    node.pipeMk = pipeMk;
  } else {
    node.beltMk = beltMk;
  }

  if (item && !item.isRaw) {
    // Non-raw item with no recipe unlocked at this tier.
    const msg = `No recipe available at tier ${ctx.tier} for ${itemName}`;
    warnings.push(msg);
    node.warnings = warnings;
    return node;
  }

  // Raw item: choose the highest-mk miner unlocked at this tier.
  const minerPool = logistics.miners.filter((m) => m.unlockTier <= ctx.tier);
  let bestMiner = minerPool.length > 0 ? minerPool[0] : undefined;
  for (const m of minerPool) {
    if (!bestMiner || m.normalRatePerMin > bestMiner.normalRatePerMin) bestMiner = m;
  }

  if (!isFluid && bestMiner) {
    node.minerId = bestMiner.id;
    node.minerName = bestMiner.name;
    node.clockPercent = ctx.clock;
    node.machineCount = ratePerMin / effectiveRate(bestMiner.normalRatePerMin, ctx.clock);
    node.powerMW = powerForClock(bestMiner.basePowerMW, ctx.clock, logistics.overclockPowerExponent) * node.machineCount;
    return node;
  }

  // Fluid raw resources (water / crude oil / nitrogen gas, etc.) — no entry
  // in logistics.miners. Fall back to a known extractor building + assumed rate.
  const extractorBuildingId = FLUID_EXTRACTOR_BUILDING[itemId];
  const extractorBuilding = extractorBuildingId ? buildingsById.get(extractorBuildingId) : undefined;

  if (extractorBuilding) {
    node.minerId = extractorBuilding.id;
    node.minerName = extractorBuilding.name;
    node.clockPercent = ctx.clock;
    node.machineCount = ratePerMin / effectiveRate(FLUID_EXTRACTOR_RATE_PER_MIN, ctx.clock);
    node.powerMW = powerForClock(extractorBuilding.basePowerMW, ctx.clock, logistics.overclockPowerExponent) * node.machineCount;
    return node;
  }

  // No known extractor for this resource (e.g. nitrogen gas via resource
  // wells, not modeled in this dataset). Emit a leaf with machineCount 0.
  const msg = `No extractor data available for ${itemName}; machine count not estimated`;
  warnings.push(msg);
  node.warnings = warnings;
  return node;
}

/**
 * Recursively solve for a node that produces `ratePerMin` of `itemId` using
 * a standard recipe.
 */
function buildRecipeNode(itemId: string, ratePerMin: number, ctx: SolveContext): PlanNode {
  const item = itemsById.get(itemId);
  const itemName = getItemName(itemId);
  const isFluid = item?.isFluid ?? false;
  const recipe = getRecipeForItem(itemId, ctx.tier)!;

  const outputEntry = recipe.outputs.find((o) => o.item === itemId);
  const outputPerMin = outputEntry?.perMin ?? 0;

  // Material flow is clock-INDEPENDENT: producing `ratePerMin` of the output always
  // requires the same input rates (input.perMin / outputPerMin ratio), no matter the clock.
  const flowFactor = outputPerMin > 0 ? ratePerMin / outputPerMin : 0;
  // Overclocking makes each machine produce `outputPerMin * clock/100`, so fewer
  // machines are needed for the same target rate; power scales by clock^exponent.
  const effectiveOutputPerMin = effectiveRate(outputPerMin, ctx.clock);
  const machineCount = effectiveOutputPerMin > 0 ? ratePerMin / effectiveOutputPerMin : 0;
  const building = buildingsById.get(recipe.building);
  const basePowerMW = building?.basePowerMW ?? 0;
  const powerMW = powerForClock(basePowerMW, ctx.clock, logistics.overclockPowerExponent) * machineCount;

  const { mk: beltMk, lines: beltLines } = chooseBelt(ratePerMin, ctx.tier, logistics);
  const { mk: pipeMk, lines: pipeLines } = choosePipe(ratePerMin, ctx.tier, logistics);

  const node: PlanNode = {
    item: itemId,
    itemName,
    ratePerMin,
    isRaw: false,
    recipeId: recipe.id,
    building: recipe.building,
    buildingName: getBuildingName(recipe.building),
    machineCount,
    clockPercent: ctx.clock,
    powerMW,
    lines: isFluid ? pipeLines : beltLines,
    isFluid,
    children: [],
  };
  if (isFluid) {
    node.pipeMk = pipeMk;
  } else {
    node.beltMk = beltMk;
  }

  // Recurse into each input.
  ctx.pathStack.add(itemId);
  for (const input of recipe.inputs) {
    if (ctx.pathStack.has(input.item)) {
      // Cycle detected: stop recursing, emit a leaf with a warning.
      const msg = `Cycle detected: ${getItemName(input.item)} depends on itself via ${itemName}`;
      const cycleNode: PlanNode = {
        item: input.item,
        itemName: getItemName(input.item),
        ratePerMin: input.perMin * flowFactor,
        isRaw: itemsById.get(input.item)?.isRaw ?? false,
        machineCount: 0,
        clockPercent: DEFAULT_CLOCK_PERCENT,
        powerMW: 0,
        lines: 0,
        isFluid: itemsById.get(input.item)?.isFluid ?? false,
        children: [],
        warnings: [msg],
      };
      node.children.push(cycleNode);
      continue;
    }

    const requiredRate = input.perMin * flowFactor;
    node.children.push(solveNode(input.item, requiredRate, ctx));
  }
  ctx.pathStack.delete(itemId);

  return node;
}

/**
 * Solve for a single node producing `ratePerMin` of `itemId`, dispatching to
 * raw-leaf or recipe-based construction as appropriate.
 */
function solveNode(itemId: string, ratePerMin: number, ctx: SolveContext): PlanNode {
  const item = itemsById.get(itemId);
  const recipe = getRecipeForItem(itemId, ctx.tier);

  if (!item || item.isRaw || !recipe) {
    return buildRawNode(itemId, ratePerMin, ctx);
  }

  return buildRecipeNode(itemId, ratePerMin, ctx);
}

/** Recursively walks the plan tree, invoking `fn` on every node (pre-order). */
function walk(node: PlanNode, fn: (node: PlanNode) => void): void {
  fn(node);
  for (const child of node.children) walk(child, fn);
}

/**
 * Solve a full production plan for `targetRatePerMin` of `targetItemId` at
 * the given tech `tier`.
 */
export function solvePlan(
  targetItemId: string,
  targetRatePerMin: number,
  tier: number,
  options: SolveOptions = { overclock: false },
): PlanResult {
  // When overclock is enabled, apply the requested clock (default 100, clamped
  // to the in-game 1–250% range); otherwise every machine runs at 100%.
  const requestedClock = options.clockPercent ?? DEFAULT_CLOCK_PERCENT;
  const clock = options.overclock ? Math.min(250, Math.max(1, requestedClock)) : DEFAULT_CLOCK_PERCENT;

  const ctx: SolveContext = {
    tier,
    options,
    clock,
    pathStack: new Set(),
    warnings: [],
  };

  const root = solveNode(targetItemId, targetRatePerMin, ctx);

  // Aggregate raw totals, power, and building totals across the whole tree.
  const rawTotalsMap = new Map<string, { item: string; itemName: string; ratePerMin: number; isFluid: boolean }>();
  const buildingTotalsMap = new Map<string, { building: string; buildingName: string; count: number }>();
  let totalPowerMW = 0;

  walk(root, (node) => {
    totalPowerMW += node.powerMW;

    if (node.isRaw) {
      const existing = rawTotalsMap.get(node.item);
      if (existing) {
        existing.ratePerMin += node.ratePerMin;
      } else {
        rawTotalsMap.set(node.item, {
          item: node.item,
          itemName: node.itemName,
          ratePerMin: node.ratePerMin,
          isFluid: node.isFluid,
        });
      }
    }

    if (node.building) {
      const existing = buildingTotalsMap.get(node.building);
      if (existing) {
        existing.count += node.machineCount;
      } else {
        buildingTotalsMap.set(node.building, {
          building: node.building,
          buildingName: node.buildingName ?? node.building,
          count: node.machineCount,
        });
      }
    }

    if (node.warnings) {
      for (const w of node.warnings) {
        if (!ctx.warnings.includes(w)) ctx.warnings.push(w);
      }
    }
  });

  return {
    root,
    rawTotals: Array.from(rawTotalsMap.values()),
    totalPowerMW,
    buildingTotals: Array.from(buildingTotalsMap.values()),
    warnings: ctx.warnings,
  };
}

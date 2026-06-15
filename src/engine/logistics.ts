import type { Belt, Pipe, LogisticsData } from '../types';

export interface BeltChoice {
  mk: number;
  capacity: number;
  lines: number;
}

export interface PipeChoice {
  mk: number;
  capacity: number;
  lines: number;
}

/**
 * Pick the HIGHEST-mk belt unlocked at `tier` and compute how many parallel
 * belt lines are needed to carry `ratePerMin`.
 *
 * If `ratePerMin` is 0, `lines` is 0 (nothing to carry).
 * If no belt is unlocked at this tier (shouldn't happen, mk1 unlocks at tier 0),
 * falls back to the lowest-mk belt available in the dataset.
 */
export function chooseBelt(ratePerMin: number, tier: number, logistics: LogisticsData): BeltChoice {
  const unlocked = logistics.belts.filter((b) => b.unlockTier <= tier);
  const pool: Belt[] = unlocked.length > 0 ? unlocked : logistics.belts;

  let best = pool[0];
  for (const belt of pool) {
    if (belt.mk > best.mk) best = belt;
  }

  const lines = ratePerMin <= 0 ? 0 : Math.ceil(ratePerMin / best.capacityPerMin);
  return { mk: best.mk, capacity: best.capacityPerMin, lines };
}

/**
 * Same idea as `chooseBelt`, but for fluids using pipes.
 */
export function choosePipe(ratePerMin: number, tier: number, logistics: LogisticsData): PipeChoice {
  const unlocked = logistics.pipes.filter((p) => p.unlockTier <= tier);
  const pool: Pipe[] = unlocked.length > 0 ? unlocked : logistics.pipes;

  let best = pool[0];
  for (const pipe of pool) {
    if (pipe.mk > best.mk) best = pipe;
  }

  const lines = ratePerMin <= 0 ? 0 : Math.ceil(ratePerMin / best.capacityPerMin);
  return { mk: best.mk, capacity: best.capacityPerMin, lines };
}

/**
 * Estimate the number of splitters needed to feed N machines from a single
 * source belt/pipe via a binary-tree manifold (each splitter is 1 -> 3,
 * but commonly used as 1 -> 2 in manifolds; here we approximate using the
 * "1 splitter feeds up to 2 additional outputs" heuristic):
 *   splitters = ceil((n - 1) / 2)
 */
export function splittersForN(n: number): number {
  return Math.max(0, Math.ceil((n - 1) / 2));
}

/**
 * Estimate the number of mergers needed to combine N output lines into one,
 * using the same 1 -> 2 heuristic as `splittersForN` (mirrored/mergers).
 */
export function mergersForN(n: number): number {
  return Math.max(0, Math.ceil((n - 1) / 2));
}

/** Mergers needed to combine `machines` output lines down to `lines` belt lines. */
export function mergersToLines(machines: number, lines: number): number {
  return machines > lines ? Math.ceil((machines - lines) / 2) : 0;
}

/** Splitters needed to distribute `lines` belt lines across `machines` machines. */
export function splittersFromLines(machines: number, lines: number): number {
  return machines > lines ? Math.ceil((machines - lines) / 2) : 0;
}

/**
 * One stage of a balanced splitter/merger tree, describing the state of the
 * network AFTER this stage is applied.
 */
export interface DistStage {
  /** The split/merge factor applied at this stage (2 or 3). */
  factor: number;
  /** Number of belt/pipe lines that exist after this stage. */
  belts: number;
  /** Rate carried by each of those belt/pipe lines. */
  ratePerBelt: number;
}

/**
 * Describes how to balance a total transport rate across a number of belt/pipe
 * `lines` and a number of `machines`, using a tree of splitters (kind = 'split')
 * or mergers (kind = 'merge') built from stages of ×2 / ×3.
 */
export interface DistributionScheme {
  kind: 'split' | 'merge';
  totalRate: number;
  lines: number;
  machines: number;
  /** totalRate / machines */
  perMachine: number;
  /** totalRate / lines */
  perLine: number;
  /** true if `machines / lines` factors cleanly into 2s and 3s (balanced tree possible). */
  factorable: boolean;
  /** Stage-by-stage breakdown of the tree. Split: lines->machines order; merge: machines->lines order. */
  stages: DistStage[];
  /** Total number of splitters or mergers needed (manifold fallback: machines - lines). */
  totalDevices: number;
}

/**
 * Builds a balanced splitter/merger tree description for distributing
 * `totalRate` between `lines` belt/pipe lines and `machines` machines.
 *
 * The ratio `machines / lines` is factored into ascending powers of 2 then 3
 * (e.g. 9 -> [3, 3], 12 -> [2, 2, 3], 8 -> [2, 2, 2]). If the ratio isn't an
 * integer, or has a prime factor greater than 3 (e.g. 5, 7), a balanced tree
 * isn't possible and `factorable` is false — callers should fall back to a
 * manifold description.
 */
export function buildDistributionScheme(
  totalRate: number,
  lines: number,
  machines: number,
  kind: 'split' | 'merge',
): DistributionScheme {
  const perMachine = machines > 0 ? totalRate / machines : 0;
  const perLine = lines > 0 ? totalRate / lines : 0;

  const base: Omit<DistributionScheme, 'factorable' | 'stages' | 'totalDevices'> = {
    kind,
    totalRate,
    lines,
    machines,
    perMachine,
    perLine,
  };

  if (lines <= 0 || machines <= 0 || machines % lines !== 0) {
    return {
      ...base,
      factorable: false,
      stages: [],
      totalDevices: Math.max(0, machines - lines),
    };
  }

  const k = machines / lines;

  // Factor k into ascending factors of 2, then 3.
  const factors: number[] = [];
  let remainder = k;
  while (remainder % 2 === 0) {
    factors.push(2);
    remainder /= 2;
  }
  while (remainder % 3 === 0) {
    factors.push(3);
    remainder /= 3;
  }

  if (remainder > 1) {
    // Leftover prime factor (5, 7, ...) — no balanced 2/3 tree possible.
    return {
      ...base,
      factorable: false,
      stages: [],
      totalDevices: Math.max(0, machines - lines),
    };
  }

  const stages: DistStage[] = [];
  let totalDevices = 0;

  if (kind === 'split') {
    let belts = lines;
    for (const f of factors) {
      totalDevices += belts;
      belts = Math.round(belts * f);
      stages.push({ factor: f, belts, ratePerBelt: totalRate / belts });
    }
  } else {
    let belts = machines;
    for (const f of factors) {
      belts = Math.round(belts / f);
      totalDevices += belts;
      stages.push({ factor: f, belts, ratePerBelt: totalRate / belts });
    }
  }

  return {
    ...base,
    factorable: true,
    stages,
    totalDevices,
  };
}

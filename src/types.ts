export type Purity = 'impure' | 'normal' | 'pure';

export interface Item {
  id: string;            // "iron_ore" (snake_case stable id)
  name: string;          // English display name "Iron Ore"
  isFluid: boolean;
  isRaw: boolean;        // extracted by miners/extractors, has no recipe
  unlockTier: number;    // 0-8
}

export interface RecipeIO { item: string; perMin: number; } // item = Item.id

export interface Recipe {
  id: string;
  product: string;       // primary output Item.id
  building: string;      // Building.id
  inputs: RecipeIO[];
  outputs: RecipeIO[];   // includes the product; can include byproducts
  unlockTier: number;
}

export interface Building {
  id: string;
  name: string;
  basePowerMW: number;   // at 100% clock
  isFluidCapable: boolean;
  unlockTier: number;
}

export interface Belt { mk: number; capacityPerMin: number; unlockTier: number; }
export interface Pipe { mk: number; capacityPerMin: number; unlockTier: number; }

export interface MinerTier {
  id: string;            // "miner_mk1"
  name: string;
  unlockTier: number;
  normalRatePerMin: number; // on a NORMAL node (impure = half, pure = double)
  basePowerMW: number;
}

export interface LogisticsData {
  belts: Belt[];
  pipes: Pipe[];
  miners: MinerTier[];
  splitterUnlockTier: number;
  overclockPowerExponent: number; // 1.321928
}

export interface PlanNode {
  item: string;            // Item.id produced at this node
  itemName: string;
  ratePerMin: number;      // amount of `item` this node must produce
  isRaw: boolean;
  recipeId?: string;       // undefined for raw nodes
  building?: string;       // Building.id (undefined for raw)
  buildingName?: string;
  machineCount: number;    // fractional count (e.g. 11.0); UI rounds/displays both exact and ceil
  clockPercent: number;    // 100 by default; reflects overclock if applied
  powerMW: number;         // total power for this node's machines (or miners) at the clock
  // logistics for delivering this node's OUTPUT downstream:
  beltMk?: number;         // chosen belt mk (solids) — highest unlocked that helps
  pipeMk?: number;         // chosen pipe mk (fluids)
  lines: number;           // number of belt/pipe lines needed = ceil(rate / capacity)
  isFluid: boolean;
  // miner-specific (raw nodes):
  minerId?: string;
  minerName?: string;
  children: PlanNode[];
  warnings?: string[];     // e.g. "no recipe available at tier X"
}

export interface PlanResult {
  root: PlanNode;
  rawTotals: { item: string; itemName: string; ratePerMin: number; isFluid: boolean }[]; // aggregated raw resources
  totalPowerMW: number;
  buildingTotals: { building: string; buildingName: string; count: number }[]; // aggregated machine counts by type
  warnings: string[];
}

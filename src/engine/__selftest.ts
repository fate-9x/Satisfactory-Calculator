/**
 * Lightweight manual verification script for the calculation engine.
 *
 * This file is NOT part of the Vite app entry graph (nothing imports it),
 * so it has zero impact on `npm run build`. Run it directly with:
 *
 *   npx tsx src/engine/__selftest.ts
 */
import { solvePlan } from './solver';
import type { PlanNode } from '../types';

function approxEqual(a: number, b: number, eps = 1e-6): boolean {
  return Math.abs(a - b) < eps;
}

function findChild(node: PlanNode, itemId: string): PlanNode | undefined {
  return node.children.find((c) => c.item === itemId);
}

let failures = 0;
function check(label: string, actual: number, expected: number): void {
  if (approxEqual(actual, expected)) {
    console.log(`  PASS  ${label}: ${actual} (expected ${expected})`);
  } else {
    console.error(`  FAIL  ${label}: ${actual} (expected ${expected})`);
    failures++;
  }
}

console.log('=== solvePlan(reinforced_iron_plate, 60, tier 8, overclock=false) ===');
const plan = solvePlan('reinforced_iron_plate', 60, 8, { overclock: false });

const root = plan.root;
check('root.item', root.item === 'reinforced_iron_plate' ? 1 : 0, 1);
check('root.machineCount', root.machineCount, 12);
check('root.building === assembler', root.building === 'assembler' ? 1 : 0, 1);

const ironPlate = findChild(root, 'iron_plate');
const screw = findChild(root, 'screw');
if (!ironPlate || !screw) {
  console.error('  FAIL  expected children iron_plate and screw on root');
  failures++;
} else {
  check('iron_plate.ratePerMin', ironPlate.ratePerMin, 360);
  check('iron_plate.machineCount', ironPlate.machineCount, 18);
  check('screw.ratePerMin', screw.ratePerMin, 720);
  check('screw.machineCount', screw.machineCount, 18);

  const ironRod = findChild(screw, 'iron_rod');
  if (!ironRod) {
    console.error('  FAIL  expected child iron_rod on screw');
    failures++;
  } else {
    check('iron_rod.ratePerMin', ironRod.ratePerMin, 180);
    check('iron_rod.machineCount', ironRod.machineCount, 12);

    const ironIngotFromRod = findChild(ironRod, 'iron_ingot');
    const ironIngotFromPlate = findChild(ironPlate, 'iron_ingot');
    if (!ironIngotFromRod || !ironIngotFromPlate) {
      console.error('  FAIL  expected iron_ingot children under iron_rod and iron_plate');
      failures++;
    } else {
      check('iron_ingot (from iron_rod).ratePerMin', ironIngotFromRod.ratePerMin, 180);
      check('iron_ingot (from iron_plate).ratePerMin', ironIngotFromPlate.ratePerMin, 540);

      const totalIronIngot = ironIngotFromRod.ratePerMin + ironIngotFromPlate.ratePerMin;
      check('total iron_ingot rate', totalIronIngot, 720);

      const totalSmelters = ironIngotFromRod.machineCount + ironIngotFromPlate.machineCount;
      check('total iron_ingot machines (smelters)', totalSmelters, 24);

      const ironOreFromRod = findChild(ironIngotFromRod, 'iron_ore');
      const ironOreFromPlate = findChild(ironIngotFromPlate, 'iron_ore');
      if (!ironOreFromRod || !ironOreFromPlate) {
        console.error('  FAIL  expected iron_ore leaves under both iron_ingot nodes');
        failures++;
      } else {
        const totalIronOre = ironOreFromRod.ratePerMin + ironOreFromPlate.ratePerMin;
        check('total iron_ore rate', totalIronOre, 720);
        check('iron_ore isRaw', ironOreFromRod.isRaw ? 1 : 0, 1);
      }
    }
  }
}

console.log('\n=== rawTotals ===');
console.log(plan.rawTotals);
const ironOreTotal = plan.rawTotals.find((r) => r.item === 'iron_ore');
check('rawTotals iron_ore', ironOreTotal?.ratePerMin ?? -1, 720);

console.log('\n=== buildingTotals ===');
console.log(plan.buildingTotals);

console.log('\n=== totalPowerMW ===');
console.log(plan.totalPowerMW);

console.log('\n=== warnings ===');
console.log(plan.warnings);

console.log('\n=== Additional sanity: raw item (iron_ore, 600/min, tier 8) ===');
const orePlan = solvePlan('iron_ore', 600, 8, { overclock: false });
console.log('miner:', orePlan.root.minerId, orePlan.root.minerName, 'count:', orePlan.root.machineCount, 'power:', orePlan.root.powerMW);
// Mk3 unlocked at tier 7, normalRatePerMin 240 -> 600/240 = 2.5
check('iron_ore (600/min) machineCount via miner_mk3', orePlan.root.machineCount, 2.5);
check('iron_ore (600/min) minerId === miner_mk3', orePlan.root.minerId === 'miner_mk3' ? 1 : 0, 1);

console.log('\n=== Additional sanity: fluid raw item (water, 240/min, tier 8) ===');
const waterPlan = solvePlan('water', 240, 8, { overclock: false });
console.log('extractor:', waterPlan.root.minerId, waterPlan.root.minerName, 'count:', waterPlan.root.machineCount, 'power:', waterPlan.root.powerMW, 'pipeMk:', waterPlan.root.pipeMk, 'lines:', waterPlan.root.lines);
check('water (240/min) machineCount via water_extractor (120/min each)', waterPlan.root.machineCount, 2);

console.log('\n=== Additional sanity: item with no recipe (silica, tier 8) ===');
const silicaPlan = solvePlan('silica', 50, 8, { overclock: false });
console.log('silica root:', JSON.stringify({ machineCount: silicaPlan.root.machineCount, warnings: silicaPlan.root.warnings }));
check('silica machineCount (no recipe)', silicaPlan.root.machineCount, 0);
check('silica has warning', (silicaPlan.warnings.length > 0) ? 1 : 0, 1);

if (failures > 0) {
  console.error(`\n${failures} CHECK(S) FAILED`);
  process.exitCode = 1;
} else {
  console.log('\nAll checks passed.');
}

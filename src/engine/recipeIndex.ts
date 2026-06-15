import itemsData from '../data/items.json';
import recipesData from '../data/recipes.json';
import buildingsData from '../data/buildings.json';
import type { Item, Recipe, Building } from '../types';

export const items: Item[] = itemsData as Item[];
export const recipes: Recipe[] = recipesData as Recipe[];
export const buildings: Building[] = buildingsData as Building[];

/** Map of Item.id -> Item */
export const itemsById: Map<string, Item> = new Map(items.map((i) => [i.id, i]));

/** Map of Building.id -> Building */
export const buildingsById: Map<string, Building> = new Map(buildings.map((b) => [b.id, b]));

/** Map of product Item.id -> all Recipes whose `product` matches that id */
export const recipesByProduct: Map<string, Recipe[]> = new Map();
for (const recipe of recipes) {
  const list = recipesByProduct.get(recipe.product);
  if (list) {
    list.push(recipe);
  } else {
    recipesByProduct.set(recipe.product, [recipe]);
  }
}

/**
 * Returns the "standard" recipe whose `product === itemId` AND `unlockTier <= tier`.
 *
 * Choice when multiple recipes qualify: pick the one with the HIGHEST `unlockTier`
 * that is still `<= tier` (i.e. the most "advanced"/most-recently-unlocked recipe
 * available to the player at this tier). Ties are broken by array order (first
 * match wins). In the current dataset every item has at most one recipe, so this
 * tie-breaking never actually triggers, but it future-proofs the lookup for
 * alternate recipes.
 *
 * Returns `undefined` for raw items or when no recipe for this product is
 * unlocked at the given tier.
 */
export function getRecipeForItem(itemId: string, tier: number): Recipe | undefined {
  const candidates = recipesByProduct.get(itemId);
  if (!candidates || candidates.length === 0) return undefined;

  let best: Recipe | undefined;
  for (const recipe of candidates) {
    if (recipe.unlockTier > tier) continue;
    if (!best || recipe.unlockTier > best.unlockTier) {
      best = recipe;
    }
  }
  return best;
}

export function getItem(itemId: string): Item | undefined {
  return itemsById.get(itemId);
}

export function getItemName(itemId: string): string {
  return itemsById.get(itemId)?.name ?? itemId;
}

export function getBuilding(buildingId: string): Building | undefined {
  return buildingsById.get(buildingId);
}

export function getBuildingName(buildingId: string): string {
  return buildingsById.get(buildingId)?.name ?? buildingId;
}

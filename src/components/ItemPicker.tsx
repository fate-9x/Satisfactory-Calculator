import { useMemo, useState } from 'react';
import { items, getRecipeForItem } from '../engine/recipeIndex';

export interface ItemPickerProps {
  /** Currently selected Item.id (or '' for none). */
  value: string;
  /** Called with the new selected Item.id. */
  onChange: (itemId: string) => void;
  /** Tech tier, used to grey out items whose recipe isn't unlocked yet. */
  tier: number;
  /** If true, only list raw resources (isRaw === true). Used in resources mode. */
  rawOnly?: boolean;
  /** If true, only list craftable items (have at least one recipe). Default true when rawOnly is false. */
  craftableOnly?: boolean;
  /** Optional placeholder for the search box. */
  placeholder?: string;
  /** Optional id for the underlying input/select (for label association). */
  id?: string;
}

/**
 * Searchable dropdown of items. By default lists craftable items (those with
 * at least one recipe); pass `rawOnly` to list raw resources instead.
 * Items whose recipe is not unlocked at the current `tier` are shown but
 * visually greyed out / marked as locked.
 */
export default function ItemPicker({
  value,
  onChange,
  tier,
  rawOnly = false,
  craftableOnly = true,
  placeholder = 'Buscar ítem…',
  id,
}: ItemPickerProps) {
  const [query, setQuery] = useState('');

  const candidates = useMemo(() => {
    let list = items;
    if (rawOnly) {
      list = list.filter((i) => i.isRaw);
    } else if (craftableOnly) {
      list = list.filter((i) => !i.isRaw && getRecipeForItem(i.id, 8) !== undefined);
    }
    return list
      .map((i) => ({
        item: i,
        locked: !rawOnly && getRecipeForItem(i.id, tier) === undefined,
      }))
      .sort((a, b) => a.item.name.localeCompare(b.item.name));
  }, [tier, rawOnly, craftableOnly]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return candidates;
    return candidates.filter((c) => c.item.name.toLowerCase().includes(q));
  }, [candidates, query]);

  return (
    <div className="item-picker">
      <input
        type="search"
        className="item-picker-search"
        placeholder={placeholder}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Buscar ítem"
      />
      <select
        id={id}
        className="item-picker-select"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        size={Math.min(8, Math.max(4, filtered.length))}
      >
        {filtered.length === 0 && <option disabled>Sin resultados</option>}
        {filtered.map(({ item, locked }) => (
          <option key={item.id} value={item.id} disabled={locked} className={locked ? 'locked' : ''}>
            {item.name}
            {locked ? ` (bloqueado en tier ${tier})` : ''}
          </option>
        ))}
      </select>
    </div>
  );
}

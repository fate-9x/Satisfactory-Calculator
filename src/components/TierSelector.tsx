import { useStore } from '../store/useStore';

const TIERS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

/** Selector for the current technology tier (0-8). Changing it recomputes the plan. */
export default function TierSelector() {
  const tier = useStore((s) => s.tier);
  const setTier = useStore((s) => s.setTier);

  return (
    <div className="control-group tier-selector">
      <label htmlFor="tier-select">Tier</label>
      <select
        id="tier-select"
        value={tier}
        onChange={(e) => setTier(Number(e.target.value))}
        title="Cambiar el tier recalcula el plan automáticamente"
      >
        {TIERS.map((t) => (
          <option key={t} value={t}>
            Tier {t}
          </option>
        ))}
      </select>
    </div>
  );
}

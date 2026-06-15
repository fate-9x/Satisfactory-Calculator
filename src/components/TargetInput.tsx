import { useStore } from '../store/useStore';

/** Number input for the target production rate (items/min) in 'target' mode. */
export default function TargetInput() {
  const targetRate = useStore((s) => s.targetRate);
  const setTargetRate = useStore((s) => s.setTargetRate);

  return (
    <div className="control-group target-input">
      <label htmlFor="target-rate">Tasa objetivo (unidades/min)</label>
      <input
        id="target-rate"
        type="number"
        min={0}
        step={1}
        value={targetRate}
        onChange={(e) => {
          const v = Number(e.target.value);
          setTargetRate(Number.isFinite(v) ? Math.max(0, v) : 0);
        }}
      />
    </div>
  );
}

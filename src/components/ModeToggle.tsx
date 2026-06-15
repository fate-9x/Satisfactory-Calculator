import { useStore } from '../store/useStore';
import type { PlannerMode } from '../store/useStore';

/** Toggle between "target -> machines" and "resources -> max output" planning modes. */
export default function ModeToggle() {
  const mode = useStore((s) => s.mode);
  const setMode = useStore((s) => s.setMode);

  const options: { value: PlannerMode; label: string }[] = [
    { value: 'target', label: 'Objetivo → máquinas' },
    { value: 'resources', label: 'Recursos → qué puedo fabricar' },
  ];

  return (
    <div className="control-group mode-toggle">
      <label>Modo</label>
      <div className="segmented">
        {options.map((opt) => (
          <button
            key={opt.value}
            type="button"
            className={mode === opt.value ? 'segment active' : 'segment'}
            onClick={() => setMode(opt.value)}
            aria-pressed={mode === opt.value}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  );
}

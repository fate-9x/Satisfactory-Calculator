import { useStore } from '../store/useStore';

/** Switch to enable/disable overclocking in the plan calculation. */
export default function OverclockToggle() {
  const overclock = useStore((s) => s.overclock);
  const setOverclock = useStore((s) => s.setOverclock);
  const clockPercent = useStore((s) => s.clockPercent);
  const setClockPercent = useStore((s) => s.setClockPercent);

  return (
    <div className="control-group overclock-toggle">
      <label className="switch-label" htmlFor="overclock-switch">
        <span className="switch">
          <input
            id="overclock-switch"
            type="checkbox"
            checked={overclock}
            onChange={(e) => setOverclock(e.target.checked)}
          />
          <span className="switch-track">
            <span className="switch-thumb" />
          </span>
        </span>
        Overclock
      </label>
      {overclock && (
        <span className="overclock-clock">
          <input
            type="range"
            min={1}
            max={250}
            step={1}
            value={clockPercent}
            onChange={(e) => setClockPercent(Number(e.target.value))}
            aria-label="Velocidad de reloj"
          />
          <input
            type="number"
            min={1}
            max={250}
            step={1}
            value={clockPercent}
            onChange={(e) => {
              const v = Number(e.target.value);
              if (!Number.isNaN(v)) setClockPercent(Math.min(250, Math.max(1, v)));
            }}
            className="clock-number"
          />
          <span className="clock-unit">%</span>
        </span>
      )}
      {overclock && (
        <span className="overclock-note">
          Reloj al {clockPercent}%: cambia el nº de máquinas y el consumo de energía (×(reloj)^1.32).
        </span>
      )}
    </div>
  );
}

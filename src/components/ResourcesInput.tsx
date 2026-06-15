import { useState } from 'react';
import { useStore } from '../store/useStore';
import { getItemName } from '../engine/recipeIndex';
import ItemPicker from './ItemPicker';

/**
 * Inputs for 'resources' mode: pick the product to maximize, then add raw
 * resources with their available rate per minute.
 */
export default function ResourcesInput() {
  const tier = useStore((s) => s.tier);
  const targetItem = useStore((s) => s.targetItem);
  const setTargetItem = useStore((s) => s.setTargetItem);
  const available = useStore((s) => s.available);
  const setAvailableResource = useStore((s) => s.setAvailableResource);
  const removeAvailableResource = useStore((s) => s.removeAvailableResource);

  const [newResource, setNewResource] = useState('');
  const [newRate, setNewRate] = useState(0);

  const handleAdd = () => {
    if (!newResource) return;
    setAvailableResource(newResource, newRate > 0 ? newRate : 0);
    setNewResource('');
    setNewRate(0);
  };

  return (
    <div className="resources-input">
      <div className="control-group">
        <label htmlFor="maximize-item-picker">¿Qué producto quieres maximizar?</label>
        <ItemPicker
          id="maximize-item-picker"
          value={targetItem}
          onChange={setTargetItem}
          tier={tier}
        />
      </div>

      <div className="control-group">
        <label>Recursos disponibles (unidades/min)</label>

        {available.length > 0 && (
          <table className="resources-table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Tasa/min</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {available.map((a) => (
                <tr key={a.item}>
                  <td>{getItemName(a.item)}</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={a.ratePerMin}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        setAvailableResource(a.item, Number.isFinite(v) ? Math.max(0, v) : 0);
                      }}
                    />
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-icon danger"
                      onClick={() => removeAvailableResource(a.item)}
                      aria-label={`Eliminar ${getItemName(a.item)}`}
                      title="Eliminar"
                    >
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        <div className="add-resource-row">
          <ItemPicker value={newResource} onChange={setNewResource} tier={tier} rawOnly placeholder="Buscar recurso crudo…" />
          <input
            type="number"
            min={0}
            step={1}
            value={newRate}
            onChange={(e) => {
              const v = Number(e.target.value);
              setNewRate(Number.isFinite(v) ? Math.max(0, v) : 0);
            }}
            placeholder="Tasa/min"
            aria-label="Tasa por minuto"
          />
          <button type="button" className="btn-secondary" onClick={handleAdd} disabled={!newResource}>
            Agregar
          </button>
        </div>
      </div>
    </div>
  );
}

import type { PlanResult } from '../types';
import { formatMachineCount, formatNumber } from './format';

export interface RawSummaryProps {
  plan: PlanResult;
}

/** Table of total raw resource consumption and total machine counts by building. */
export default function RawSummary({ plan }: RawSummaryProps) {
  return (
    <div className="raw-summary">
      <div className="summary-block">
        <h3>Recursos crudos totales</h3>
        {plan.rawTotals.length === 0 ? (
          <p className="empty-note">No se requieren recursos crudos.</p>
        ) : (
          <table className="summary-table">
            <thead>
              <tr>
                <th>Recurso</th>
                <th>Total/min</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {plan.rawTotals.map((r) => (
                <tr key={r.item}>
                  <td>{r.itemName}</td>
                  <td className="mono">{formatNumber(r.ratePerMin)}{r.isFluid ? ' m³/min' : '/min'}</td>
                  <td>{r.isFluid && <span className="badge badge-fluid">Fluido</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div className="summary-block">
        <h3>Máquinas totales</h3>
        {plan.buildingTotals.length === 0 ? (
          <p className="empty-note">No se requieren máquinas.</p>
        ) : (
          <table className="summary-table">
            <thead>
              <tr>
                <th>Edificio</th>
                <th>Cantidad</th>
              </tr>
            </thead>
            <tbody>
              {plan.buildingTotals.map((b) => (
                <tr key={b.building}>
                  <td>{b.buildingName}</td>
                  <td className="mono">×{formatMachineCount(b.count)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

import type { PlanResult } from '../types';
import { formatNumber } from './format';

export interface PowerSummaryProps {
  plan: PlanResult;
}

/** Prominent display of total power consumption (MW) for the plan. */
export default function PowerSummary({ plan }: PowerSummaryProps) {
  return (
    <div className="power-summary">
      <h3>Consumo de energía</h3>
      <div className="power-value mono">
        {formatNumber(plan.totalPowerMW)} <span className="power-unit">MW</span>
      </div>
    </div>
  );
}

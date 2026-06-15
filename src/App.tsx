import { useMemo } from 'react';
import './App.css';
import { useStore } from './store/useStore';
import { getItemName } from './engine/recipeIndex';
import TierSelector from './components/TierSelector';
import ModeToggle from './components/ModeToggle';
import OverclockToggle from './components/OverclockToggle';
import ItemPicker from './components/ItemPicker';
import TargetInput from './components/TargetInput';
import ResourcesInput from './components/ResourcesInput';
import ProductionGraph from './components/graph/ProductionGraph';
import RawSummary from './components/RawSummary';
import PowerSummary from './components/PowerSummary';
import SaveLoadBar from './components/SaveLoadBar';
import { formatNumber } from './components/format';

function App() {
  const mode = useStore((s) => s.mode);
  const tier = useStore((s) => s.tier);
  const overclock = useStore((s) => s.overclock);
  const clockPercent = useStore((s) => s.clockPercent);
  const targetItem = useStore((s) => s.targetItem);
  const targetRate = useStore((s) => s.targetRate);
  const available = useStore((s) => s.available);
  const setTargetItem = useStore((s) => s.setTargetItem);
  const computePlan = useStore((s) => s.computePlan);
  const computeMaxProducible = useStore((s) => s.computeMaxProducible);

  const targetPlan = useMemo(() => {
    if (mode !== 'target') return null;
    if (!targetItem || targetRate <= 0) return null;
    return computePlan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tier, overclock, clockPercent, targetItem, targetRate, computePlan]);

  const maxResult = useMemo(() => {
    if (mode !== 'resources') return null;
    if (!targetItem || available.length === 0) return null;
    return computeMaxProducible();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, tier, overclock, clockPercent, targetItem, available, computeMaxProducible]);

  const plan = mode === 'target' ? targetPlan : maxResult?.plan ?? null;

  return (
    <div className="app">
      <header className="app-header">
        <h1>Calculadora de Satisfactory</h1>
        <div className="app-header-controls">
          <TierSelector />
          <ModeToggle />
          <OverclockToggle />
        </div>
        <SaveLoadBar />
      </header>

      <div className="app-body">
        <aside className="input-panel">
          {mode === 'target' ? (
            <>
              <div className="control-group">
                <label htmlFor="target-item-picker">Producto objetivo</label>
                <ItemPicker id="target-item-picker" value={targetItem} onChange={setTargetItem} tier={tier} />
              </div>
              <TargetInput />
            </>
          ) : (
            <ResourcesInput />
          )}
        </aside>

        <main className="results-panel">
          {mode === 'resources' && maxResult && (
            <div className="max-result-banner">
              <h3>Producción máxima posible</h3>
              <div className="max-result-value mono">
                {formatNumber(maxResult.maxRatePerMin)} {getItemName(targetItem)}/min
              </div>
              <div className="max-result-limiting">
                Recurso limitante: <strong>{getItemName(maxResult.limiting) || maxResult.limiting}</strong>
              </div>
            </div>
          )}

          {!plan && (
            <div className="empty-state">
              {mode === 'target' ? (
                <p>
                  Selecciona un producto objetivo e indica una tasa de producción mayor que 0 para ver el plan de
                  fabricación.
                </p>
              ) : (
                <p>
                  Selecciona el producto que quieres maximizar y agrega al menos un recurso crudo disponible para
                  calcular cuánto puedes fabricar.
                </p>
              )}
            </div>
          )}

          {plan && (
            <>
              <ProductionGraph plan={plan} />
              <div className="summary-row">
                <RawSummary plan={plan} />
                <PowerSummary plan={plan} />
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default App;

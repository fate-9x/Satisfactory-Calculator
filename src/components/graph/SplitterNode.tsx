import { memo, useState } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import type { LogisticsNodeData } from '../../engine/planToGraph';
import { formatNumber } from '../format';

type SplitterNodeType = Node<LogisticsNodeData, 'splitter'>;

/** Compact node representing one or more splitters distributing a single line across N machines. */
function SplitterNode({ data }: NodeProps<SplitterNodeType>) {
  const [expanded, setExpanded] = useState(false);
  const { scheme, unit, lines, machines, perMachine } = data;

  return (
    <div className="graph-node graph-node-logistics graph-node-splitter">
      <Handle type="target" position={Position.Left} />
      <div className="graph-node-logistics-icon">⑃</div>
      <div className="graph-node-logistics-body">
        <div className="graph-node-logistics-title">Splitter ×{data.count}</div>
        <div className="graph-node-logistics-ratio mono">{lines} → {machines}</div>
        <div className="graph-node-logistics-permachine mono">{formatNumber(perMachine)} {unit} c/u</div>
        <button
          type="button"
          className="graph-node-logistics-toggle nodrag"
          onClick={(e) => {
            e.stopPropagation();
            setExpanded((v) => !v);
          }}
        >
          {expanded ? '▾ ocultar reparto' : '▸ ver reparto'}
        </button>
      </div>
      {expanded && (
        <div className="logistics-popover nodrag nowheel">
          {scheme.factorable ? (
            <>
              <div className="logistics-popover-line">
                Entrada: {lines}× cinta · {formatNumber(scheme.perLine)} {unit}
              </div>
              {scheme.stages.map((stage, i) => (
                <div className="logistics-popover-line logistics-popover-stage" key={i}>
                  → ×{stage.factor}: {stage.belts} cintas · {formatNumber(stage.ratePerBelt)} {unit}
                </div>
              ))}
              <div className="logistics-popover-line logistics-popover-final">
                {machines} máquinas · {formatNumber(perMachine)} {unit} c/u
              </div>
            </>
          ) : (
            <div className="logistics-popover-line">
              Reparto en serie (manifold): coloca 1 splitter por máquina; cada una toma{' '}
              {formatNumber(perMachine)} {unit} de la cinta troncal ({formatNumber(scheme.perLine)} {unit}).
            </div>
          )}
        </div>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export default memo(SplitterNode);

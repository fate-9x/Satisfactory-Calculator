import { memo, useState } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import type { LogisticsNodeData } from '../../engine/planToGraph';
import { formatNumber } from '../format';

type MergerNodeType = Node<LogisticsNodeData, 'merger'>;

/** Compact node representing one or more mergers combining N machines' output back into a single line. */
function MergerNode({ data }: NodeProps<MergerNodeType>) {
  const [expanded, setExpanded] = useState(false);
  const { scheme, unit, lines, machines, perMachine } = data;

  return (
    <div className="graph-node graph-node-logistics graph-node-merger">
      <Handle type="target" position={Position.Left} />
      <div className="graph-node-logistics-icon">⑂</div>
      <div className="graph-node-logistics-body">
        <div className="graph-node-logistics-title">Merger ×{data.count}</div>
        <div className="graph-node-logistics-ratio mono">{machines} → {lines}</div>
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
                {machines} máquinas · {formatNumber(perMachine)} {unit} c/u
              </div>
              {scheme.stages.map((stage, i) => (
                <div className="logistics-popover-line logistics-popover-stage" key={i}>
                  → ×{stage.factor}: {stage.belts} cintas · {formatNumber(stage.ratePerBelt)} {unit}
                </div>
              ))}
              <div className="logistics-popover-line logistics-popover-final">
                {lines}× cinta · {formatNumber(scheme.perLine)} {unit}
              </div>
            </>
          ) : (
            <div className="logistics-popover-line">
              Combina en serie (manifold): une las {machines} salidas hacia {lines} cinta(s); cada máquina aporta{' '}
              {formatNumber(perMachine)} {unit}.
            </div>
          )}
        </div>
      )}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export default memo(MergerNode);

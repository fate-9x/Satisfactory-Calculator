import { memo } from 'react';
import { Handle, Position, type NodeProps, type Node } from '@xyflow/react';
import type { BuildingNodeData } from '../../engine/planToGraph';
import { formatMachineCount, formatNumber } from '../format';

type BuildingNodeType = Node<BuildingNodeData, 'building'>;

/** Custom React Flow node representing a single production structure (miner/extractor or recipe building). */
function BuildingNode({ data }: NodeProps<BuildingNodeType>) {
  const unitLabel = data.isFluid ? 'm³/min' : '/min';
  const hasWarnings = data.warnings.length > 0;

  return (
    <div className={`graph-node graph-node-building ${data.isRaw ? 'graph-node-raw' : ''}`}>
      <Handle type="target" position={Position.Left} />

      <div className="graph-node-header">
        <span className="graph-node-item-name">{data.itemName}</span>
        {data.isFluid && <span className="badge badge-fluid">Fluido</span>}
      </div>

      <div className="graph-node-rate mono">
        {formatNumber(data.ratePerMin)} {unitLabel}
      </div>

      <div className="graph-node-building-line">
        {data.structureName ? (
          <>
            <span className="graph-node-building-name">{data.structureName}</span>{' '}
            <span className="mono">×{formatMachineCount(data.machineCount)}</span>
          </>
        ) : (
          <span className="graph-node-building-none">Recurso crudo</span>
        )}
      </div>

      <div className="graph-node-footer">
        {data.clockPercent !== 100 && (
          <span className="badge badge-clock">{formatNumber(data.clockPercent, 1)}%</span>
        )}
        {data.powerMW > 0 && <span className="graph-node-power mono">{formatNumber(data.powerMW)} MW</span>}
      </div>

      {hasWarnings && (
        <div className="graph-node-warnings">
          {data.warnings.map((w, i) => (
            <div key={i} className="warning-pill">
              ⚠ {w}
            </div>
          ))}
        </div>
      )}

      <Handle type="source" position={Position.Right} />
    </div>
  );
}

export default memo(BuildingNode);

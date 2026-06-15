import { useEffect, useState } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import type { PlanResult } from '../../types';
import { planToGraph, type GraphNode, type GraphEdge } from '../../engine/planToGraph';
import { layoutGraph } from '../../engine/graphLayout';
import BuildingNode from './BuildingNode';
import SplitterNode from './SplitterNode';
import MergerNode from './MergerNode';

export interface ProductionGraphProps {
  plan: PlanResult;
}

const nodeTypes: NodeTypes = {
  building: BuildingNode,
  splitter: SplitterNode,
  merger: MergerNode,
};

/** Renders the production plan as an interactive left-to-right node graph. */
export default function ProductionGraph({ plan }: ProductionGraphProps) {
  const [nodesDraggable, setNodesDraggable] = useState(true);
  const [nodes, setNodes, onNodesChange] = useNodesState<GraphNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<GraphEdge>([]);

  // Rebuild + re-layout the graph whenever the plan changes. Using React Flow's
  // stateful nodes (instead of a plain useMemo prop) is required so that drag
  // interactions can persist node positions via onNodesChange.
  useEffect(() => {
    const { nodes: rawNodes, edges: rawEdges } = planToGraph(plan);
    const { nodes: laidOutNodes, edges: laidOutEdges } = layoutGraph(rawNodes, rawEdges);
    setNodes(laidOutNodes);
    setEdges(laidOutEdges);
  }, [plan, setNodes, setEdges]);

  return (
    <div className="production-graph-wrapper">
      <div className="production-graph-header">
        <h3>Gráfico de producción</h3>
        <label className="switch-label" htmlFor="nodes-draggable-switch">
          <span className="switch">
            <input
              id="nodes-draggable-switch"
              type="checkbox"
              checked={nodesDraggable}
              onChange={(e) => setNodesDraggable(e.target.checked)}
            />
            <span className="switch-track">
              <span className="switch-thumb" />
            </span>
          </span>
          Mover nodos
        </label>
      </div>

      {plan.warnings.length > 0 && (
        <div className="plan-warnings">
          {plan.warnings.map((w, i) => (
            <div key={i} className="warning-pill">
              ⚠ {w}
            </div>
          ))}
        </div>
      )}

      <div className="production-graph">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          defaultViewport={{ x: 24, y: 150, zoom: 0.72 }}
          minZoom={0.12}
          maxZoom={1.5}
          nodesConnectable={false}
          edgesFocusable={false}
          nodesDraggable={nodesDraggable}
          panOnDrag
          zoomOnScroll
        >
          <Background />
          <Controls />
          <MiniMap />
        </ReactFlow>
      </div>
    </div>
  );
}

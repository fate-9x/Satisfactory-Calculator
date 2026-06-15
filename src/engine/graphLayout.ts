import dagre from '@dagrejs/dagre';
import { Position } from '@xyflow/react';
import type { GraphEdge, GraphNode } from './planToGraph';

/** Approximate rendered sizes per node type, used by dagre to allocate space. */
const NODE_SIZES: Record<string, { width: number; height: number }> = {
  building: { width: 220, height: 104 },
  splitter: { width: 130, height: 56 },
  merger: { width: 130, height: 56 },
};

const DEFAULT_SIZE = { width: 220, height: 104 };

/**
 * Runs a dagre left-to-right layout over the graph produced by `planToGraph`,
 * returning the same nodes/edges with `position`, `sourcePosition` and
 * `targetPosition` set for horizontal (LR) rendering.
 */
export function layoutGraph(
  nodes: GraphNode[],
  edges: GraphEdge[],
): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', nodesep: 60, ranksep: 200, edgesep: 20, marginx: 20, marginy: 20 });

  for (const node of nodes) {
    const size = NODE_SIZES[node.type ?? ''] ?? DEFAULT_SIZE;
    g.setNode(node.id, { width: size.width, height: size.height });
  }

  for (const edge of edges) {
    g.setEdge(edge.source, edge.target, { width: 150, height: 24, labelpos: 'c' });
  }

  dagre.layout(g);

  const laidOutNodes = nodes.map((node) => {
    const size = NODE_SIZES[node.type ?? ''] ?? DEFAULT_SIZE;
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - size.width / 2,
        y: pos.y - size.height / 2,
      },
      sourcePosition: Position.Right,
      targetPosition: Position.Left,
    };
  });

  return { nodes: laidOutNodes, edges };
}

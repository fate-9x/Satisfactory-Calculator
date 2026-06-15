import { MarkerType } from '@xyflow/react';
import type { Node, Edge } from '@xyflow/react';
import type { PlanNode, PlanResult } from '../types';
import { buildDistributionScheme } from './logistics';
import type { DistributionScheme } from './logistics';
import { formatNumber } from '../components/format';

/** Data carried by a `building` node (one per PlanNode). */
export interface BuildingNodeData extends Record<string, unknown> {
  itemName: string;
  ratePerMin: number;
  isFluid: boolean;
  isRaw: boolean;
  /** Display name for the structure (building or miner); undefined for raw nodes with no miner. */
  structureName?: string;
  machineCount: number;
  clockPercent: number;
  powerMW: number;
  warnings: string[];
}

/** Data carried by a `splitter`/`merger` node. */
export interface LogisticsNodeData extends Record<string, unknown> {
  /** number of splitters/mergers needed */
  count: number;
  /** number of machines being split to / merged from */
  machines: number;
  /** number of belt/pipe lines on the transport side */
  lines: number;
  /** total transport rate carried across all lines */
  ratePerMin: number;
  /** rate that each individual machine produces/consumes */
  perMachine: number;
  /** display unit, e.g. "/min" or "m³/min" */
  unit: string;
  /** balanced-tree distribution breakdown */
  scheme: DistributionScheme;
}

export type GraphNode = Node<BuildingNodeData, 'building'> | Node<LogisticsNodeData, 'splitter' | 'merger'>;
export type GraphEdge = Edge<Record<string, unknown>>;

const ARROW_MARKER = {
  type: MarkerType.ArrowClosed,
};

/**
 * Walks the production plan tree and builds a React Flow graph:
 * - one `building` node per PlanNode (miners/extractors and recipe buildings),
 * - dedicated `splitter`/`merger` nodes wherever a producer/consumer pair needs
 *   to split or merge across multiple machines,
 * - edges carrying belt/pipe transport info, oriented from raw materials (left)
 *   toward the final product (right).
 *
 * Positions are NOT set here; see `graphLayout.ts`.
 */
export function planToGraph(plan: PlanResult): { nodes: GraphNode[]; edges: GraphEdge[] } {
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];

  let counter = 0;
  const nextId = (prefix: string) => `${prefix}__${counter++}`;

  function buildingNodeData(node: PlanNode): BuildingNodeData {
    const structureName = node.isRaw ? node.minerName : node.buildingName;
    return {
      itemName: node.itemName,
      ratePerMin: node.ratePerMin,
      isFluid: node.isFluid,
      isRaw: node.isRaw,
      structureName,
      machineCount: node.machineCount,
      clockPercent: node.clockPercent,
      powerMW: node.powerMW,
      warnings: node.warnings ?? [],
    };
  }

  /** Recursively visit a PlanNode, creating its building node and wiring it to its children. */
  function visit(node: PlanNode): string {
    const id = nextId(node.item);
    nodes.push({
      id,
      type: 'building',
      position: { x: 0, y: 0 },
      data: buildingNodeData(node),
    });

    for (const child of node.children) {
      const childId = visit(child);
      connect(child, childId, node, id);
    }

    return id;
  }

  /**
   * Wires the production chain between a producer (child, source of material)
   * and its consumer (parent, the node that needs that material as input).
   * Inserts merger/splitter nodes as needed:
   *   producer -> [merger] -> [splitter] -> consumer
   */
  function connect(producer: PlanNode, producerId: string, consumer: PlanNode, consumerId: string) {
    const nc = Math.ceil(producer.machineCount);
    const np = Math.ceil(consumer.machineCount);
    const lines = Math.max(1, producer.lines || 1);
    const unit = producer.isFluid ? 'm³/min' : '/min';

    let mergerId: string | undefined;
    let splitterId: string | undefined;

    if (nc > lines) {
      mergerId = nextId('merger');
      const mergeScheme = buildDistributionScheme(producer.ratePerMin, lines, nc, 'merge');
      nodes.push({
        id: mergerId,
        type: 'merger',
        position: { x: 0, y: 0 },
        data: {
          count: mergeScheme.totalDevices,
          machines: nc,
          lines,
          ratePerMin: producer.ratePerMin,
          perMachine: mergeScheme.perMachine,
          unit,
          scheme: mergeScheme,
        },
      });
    }

    if (np > lines) {
      splitterId = nextId('splitter');
      const splitScheme = buildDistributionScheme(producer.ratePerMin, lines, np, 'split');
      nodes.push({
        id: splitterId,
        type: 'splitter',
        position: { x: 0, y: 0 },
        data: {
          count: splitScheme.totalDevices,
          machines: np,
          lines,
          ratePerMin: producer.ratePerMin,
          perMachine: splitScheme.perMachine,
          unit,
          scheme: splitScheme,
        },
      });
    }

    const lineType = producer.isFluid ? 'Tubería' : 'Cinta';
    const mk = producer.isFluid ? producer.pipeMk : producer.beltMk;
    const totalLabel = `${formatNumber(producer.ratePerMin)} ${unit}`;
    const transportLabel =
      lines > 1
        ? `${totalLabel} · ${lines}× ${lineType} Mk.${mk ?? '?'} (${formatNumber(producer.ratePerMin / lines)} ${unit} c/u)`
        : `${totalLabel} · ${lineType} Mk.${mk ?? '?'}`;

    const edgeClassName = producer.isFluid ? 'pipe-edge' : 'belt-edge';

    const baseEdge = {
      animated: producer.isFluid,
      className: edgeClassName,
      markerEnd: ARROW_MARKER,
    };

    // producer -> merger (if any)
    let lastId = producerId;
    if (mergerId) {
      edges.push({
        id: `e_${lastId}_${mergerId}`,
        source: lastId,
        target: mergerId,
        ...baseEdge,
      });
      lastId = mergerId;
    }

    // The transport-labeled edge connects the "collection point" to the
    // "distribution point": merger->splitter, or whichever single logistics
    // node bridges producer->consumer, or a direct producer->consumer edge.
    let nextId_: string;
    if (splitterId) {
      nextId_ = splitterId;
    } else {
      nextId_ = consumerId;
    }

    edges.push({
      id: `e_${lastId}_${nextId_}`,
      source: lastId,
      target: nextId_,
      label: transportLabel,
      ...baseEdge,
    });
    lastId = nextId_;

    // splitter -> consumer (if any)
    if (splitterId) {
      edges.push({
        id: `e_${lastId}_${consumerId}`,
        source: lastId,
        target: consumerId,
        ...baseEdge,
      });
    }
  }

  visit(plan.root);

  return { nodes, edges };
}

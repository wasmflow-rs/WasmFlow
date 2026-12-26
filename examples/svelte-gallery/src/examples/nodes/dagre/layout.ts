import { Position, type Edge, type Node } from '@wasmflow-rs/svelte';

export type LayoutDirection = 'TB' | 'LR';

export interface LayoutOptions {
  direction?: LayoutDirection;
  nodeWidth?: number;
  nodeHeight?: number;
  nodeSep?: number;
  rankSep?: number;
}

/**
 * Pure TypeScript layered/Sugiyama DAG layout (zero external layout dependency).
 * 1. Cycle-safe longest-path layer assignment.
 * 2. Forward/backward barycenter sweeps to reduce edge crossings.
 * 3. Centered layer placement for TB and LR directions.
 */
export function getLayeredLayout(
  nodes: Node[],
  edges: Edge[],
  options: LayoutOptions = {},
): { nodes: Node[]; edges: Edge[] } {
  const direction = options.direction ?? 'TB';
  const nodeWidth = options.nodeWidth ?? 172;
  const nodeHeight = options.nodeHeight ?? 36;
  const nodeSep = options.nodeSep ?? 40;
  const rankSep = options.rankSep ?? 72;
  const isHorizontal = direction === 'LR';

  const nodeIds = new Set(nodes.map((n) => n.id));
  const outgoing = new Map<string, string[]>();
  const incoming = new Map<string, string[]>();
  for (const node of nodes) {
    outgoing.set(node.id, []);
    incoming.set(node.id, []);
  }
  for (const edge of edges) {
    if (nodeIds.has(edge.source) && nodeIds.has(edge.target) && edge.source !== edge.target) {
      outgoing.get(edge.source)!.push(edge.target);
      incoming.get(edge.target)!.push(edge.source);
    }
  }

  // Step 1: Assign ranks using cycle-safe DFS memoization
  const rank = new Map<string, number>();
  const visiting = new Set<string>();

  function computeRank(id: string): number {
    const cached = rank.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    let maxParentRank = -1;
    for (const parent of incoming.get(id) ?? []) {
      const r = computeRank(parent);
      if (r > maxParentRank) maxParentRank = r;
    }
    visiting.delete(id);
    const assigned = maxParentRank + 1;
    rank.set(id, assigned);
    return assigned;
  }

  for (const node of nodes) {
    computeRank(node.id);
  }

  // Group nodes by rank preserving initial order
  const maxRank = Math.max(0, ...rank.values());
  const layers: string[][] = Array.from({ length: maxRank + 1 }, () => []);
  for (const node of nodes) {
    layers[rank.get(node.id) ?? 0].push(node.id);
  }

  // Step 2: Barycenter crossing reduction (4 forward/backward passes)
  function orderOf(layer: string[]): Map<string, number> {
    const map = new Map<string, number>();
    layer.forEach((id, idx) => map.set(id, idx));
    return map;
  }

  function barycenter(id: string, neighbors: Map<string, string[]>, refOrder: Map<string, number>, fallback: number): number {
    const refs = (neighbors.get(id) ?? []).filter((n) => refOrder.has(n));
    if (refs.length === 0) return fallback;
    const sum = refs.reduce((acc, n) => acc + (refOrder.get(n) ?? 0), 0);
    return sum / refs.length;
  }

  for (let pass = 0; pass < 4; pass++) {
    for (let r = 1; r < layers.length; r++) {
      const prevOrder = orderOf(layers[r - 1]);
      const curOrder = orderOf(layers[r]);
      layers[r].sort(
        (a, b) =>
          barycenter(a, incoming, prevOrder, curOrder.get(a) ?? 0) -
          barycenter(b, incoming, prevOrder, curOrder.get(b) ?? 0),
      );
    }
    for (let r = layers.length - 2; r >= 0; r--) {
      const nextOrder = orderOf(layers[r + 1]);
      const curOrder = orderOf(layers[r]);
      layers[r].sort(
        (a, b) =>
          barycenter(a, outgoing, nextOrder, curOrder.get(a) ?? 0) -
          barycenter(b, outgoing, nextOrder, curOrder.get(b) ?? 0),
      );
    }
  }

  // Step 3: Assign coordinates centered on each layer axis
  const positions = new Map<string, { x: number; y: number }>();
  const breadthUnit = isHorizontal ? nodeHeight + nodeSep : nodeWidth + nodeSep;
  const depthUnit = isHorizontal ? nodeWidth + rankSep : nodeHeight + rankSep;

  layers.forEach((layer, layerIndex) => {
    const totalBreadth = (layer.length - 1) * breadthUnit;
    layer.forEach((id, idx) => {
      const breadth = idx * breadthUnit - totalBreadth / 2;
      const depth = layerIndex * depthUnit;
      positions.set(
        id,
        isHorizontal
          ? { x: depth, y: breadth }
          : { x: breadth, y: depth },
      );
    });
  });

  const layoutedNodes = nodes.map((node) => {
    const pos = positions.get(node.id) ?? node.position;
    return {
      ...node,
      targetPosition: isHorizontal ? Position.Left : Position.Top,
      sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
      position: pos,
    };
  });

  return { nodes: layoutedNodes, edges };
}

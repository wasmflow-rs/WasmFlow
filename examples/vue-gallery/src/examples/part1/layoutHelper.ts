import { Position, type Edge, type Node } from '@wasmflow-rs/vue';

export type LayoutDirection = 'LR' | 'TB';

/**
 * Pure-TS layered auto-layout helper (zero @dagrejs/dagre dependency).
 * Assigns topological layers via BFS/longest-path relaxation and centers each rank.
 */
export function layoutElements(nodes: Node[], edges: Edge[], direction: LayoutDirection): Node[] {
  const rank = new Map<string, number>();
  const children = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of nodes) {
    rank.set(node.id, 0);
    children.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (children.has(edge.source) && rank.has(edge.target)) {
      children.get(edge.source)!.push(edge.target);
      inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
    }
  }

  const queue: string[] = [];
  for (const node of nodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) {
      queue.push(node.id);
    }
  }

  const visited = new Set<string>();
  while (queue.length > 0) {
    const id = queue.shift()!;
    visited.add(id);
    const nextRank = (rank.get(id) ?? 0) + 1;
    for (const childId of children.get(id) ?? []) {
      if (nextRank > (rank.get(childId) ?? 0)) {
        rank.set(childId, nextRank);
      }
      const deg = (inDegree.get(childId) ?? 1) - 1;
      inDegree.set(childId, deg);
      if (deg <= 0 && !visited.has(childId)) {
        queue.push(childId);
      }
    }
  }

  const layers = new Map<number, Node[]>();
  for (const node of nodes) {
    const r = rank.get(node.id) ?? 0;
    const list = layers.get(r) ?? [];
    list.push(node);
    layers.set(r, list);
  }

  const rankGap = direction === 'LR' ? 210 : 120;
  const crossGap = direction === 'LR' ? 92 : 170;
  const isHorizontal = direction === 'LR';

  const positioned = new Map<string, { x: number; y: number }>();
  for (const [layerIdx, layerNodes] of layers.entries()) {
    const span = (layerNodes.length - 1) * crossGap;
    layerNodes.forEach((node, idx) => {
      const cross = idx * crossGap - span / 2;
      const main = layerIdx * rankGap;
      positioned.set(node.id, isHorizontal ? { x: main, y: cross } : { x: cross, y: main });
    });
  }

  return nodes.map((node) => ({
    ...node,
    position: positioned.get(node.id) ?? node.position,
    sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
    targetPosition: isHorizontal ? Position.Left : Position.Top,
  }));
}

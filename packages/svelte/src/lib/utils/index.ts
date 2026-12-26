import { isEdgeBase, isNodeBase, type XYPosition } from '@wasmflow-rs/system';
import type { Edge } from '../types/edges.js';
import type { Node } from '../types/nodes.js';

export { addEdge, reconnectEdge } from './edges.js';
export { getElementsData, shallowElementData } from './data.js';
export { matchesKeyDefinitions, isModifierReleased, normalizeKeyDefinitions } from './keyboard.js';
export {
  mergeStyles,
  toStyleString,
  toEngineNode,
  toEngineEdge,
  getMarkerUrl,
  sanitizeJsonObject,
  sanitizeJsonValue,
} from './style.js';

export function isNode<NodeType extends Node = Node>(element: unknown): element is NodeType {
  return isNodeBase(element);
}

export function isEdge<EdgeType extends Edge = Edge>(element: unknown): element is EdgeType {
  return isEdgeBase(element);
}

export function toPxString(value: number | undefined): string | undefined {
  return value === undefined ? undefined : `${value}px`;
}

export const arrowKeyDiffs: Record<string, XYPosition> = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
};

export function areConnectionMapsEqual(
  a: Map<string, { edgeId: string }>,
  b: Map<string, { edgeId: string }>,
): boolean {
  if (a === b) return true;
  if (a.size !== b.size) return false;
  for (const key of a.keys()) {
    if (!b.has(key)) return false;
  }
  return true;
}

export function handleConnectionChange<T extends { edgeId: string }>(
  current: Map<string, T>,
  previous: Map<string, T>,
  cb?: (connections: T[]) => void,
): void {
  if (!cb) return;
  const changed: T[] = [];
  for (const [key, val] of current) {
    if (!previous.has(key)) {
      changed.push(val);
    }
  }
  if (changed.length > 0) {
    cb(changed);
  }
}

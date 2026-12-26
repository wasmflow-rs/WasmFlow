import { isEdgeBase, isNodeBase, type Connection } from '@wasmflow-rs/system';
import type { Edge, InternalNode, Node, NodeLookup } from '../types';
import { isInternalNodeBase, nodeHasDimensions } from './system-helpers';

export function isEdge<EdgeType extends Edge = Edge>(element: unknown): element is EdgeType {
  return !!element && typeof element === 'object' && isEdgeBase(element);
}

export function isNode<NodeType extends Node = Node>(element: unknown): element is NodeType {
  return !!element && typeof element === 'object' && isNodeBase(element);
}

export function isInternalNode<NodeType extends Node = Node>(element: unknown): element is InternalNode<NodeType> {
  return !!element && typeof element === 'object' && isInternalNodeBase(element);
}

export function connectionExists(edge: Edge | Connection, edges: Edge[]): boolean {
  return edges.some(
    (el) =>
      el.source === edge.source &&
      el.target === edge.target &&
      (el.sourceHandle === edge.sourceHandle || (!el.sourceHandle && !edge.sourceHandle)) &&
      (el.targetHandle === edge.targetHandle || (!el.targetHandle && !edge.targetHandle)),
  );
}

export function areNodesInitialized<NodeType extends Node = Node>(
  nodeLookup: NodeLookup<NodeType>,
  includeHiddenNodes = false,
): boolean {
  if (nodeLookup.size === 0) {
    return false;
  }
  for (const node of nodeLookup.values()) {
    if (!includeHiddenNodes && node.hidden) {
      continue;
    }
    if (!nodeHasDimensions(node) || node.internals.handleBounds === undefined) {
      return false;
    }
  }
  return true;
}

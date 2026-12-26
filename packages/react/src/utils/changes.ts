import {
  addChange,
  removeChange,
  replaceChange,
  type EdgeChange,
  type NodeChange,
} from '@wasmflow-rs/system';
import type { Edge, InternalNode, Node } from '../types';

/**
 * Computes minimal `add`, `replace`, and `remove` changes between the current lookup map
 * and the next array of nodes or edges. Matches `@xyflow/react/src/utils/changes.ts`.
 */
export function getElementsDiffChanges<NodeType extends Node = Node>(params: {
  items: NodeType[] | undefined;
  lookup: Map<string, InternalNode<NodeType>>;
}): NodeChange<NodeType>[];
export function getElementsDiffChanges<EdgeType extends Edge = Edge>(params: {
  items: EdgeType[] | undefined;
  lookup: Map<string, EdgeType>;
}): EdgeChange<EdgeType>[];
export function getElementsDiffChanges({
  items = [],
  lookup,
}: {
  items: any[] | undefined;
  lookup: Map<string, any>;
}): any[] {
  const changes: any[] = [];
  const itemsLookup = new Map<string, any>(items.map((item) => [item.id, item]));

  for (const item of items) {
    const lookupItem = lookup.get(item.id);
    const storeItem = lookupItem?.internals?.userNode ?? lookupItem;

    if (storeItem !== undefined && storeItem !== item) {
      changes.push(replaceChange({ ...item }));
    } else if (storeItem === undefined) {
      changes.push(addChange({ ...item }));
    }
  }

  for (const [id] of lookup) {
    if (itemsLookup.get(id) === undefined) {
      changes.push(removeChange(id));
    }
  }

  return changes;
}

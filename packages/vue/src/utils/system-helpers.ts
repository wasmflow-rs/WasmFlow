import {
  boxToRect,
  clamp,
  getBoundsOfBoxes,
  getBoundsOfRects,
  getConnectionLookupKey,
  handleConnectionChange,
  hasReliableModifierState as systemHasReliableModifierState,
  isInternalNodeBase,
  isModifierKey,
  isReleasedKeyCode,
  isReleasedModifierKey,
  parseKeyCombination,
  pointToRendererPoint,
  pressKey,
  rectToBox,
  releaseKey,
  releaseStaleModifierKeys,
  XY_RESIZER_HANDLE_POSITIONS,
  XY_RESIZER_LINE_POSITIONS,
  type Dimensions,
  type EdgeBase,
  type ModifierKeyState,
  type NodeConnection,
  type Rect,
  type Transform,
} from '@wasmflow-rs/system';
import type { ConnectionLookup, DistributivePick, InternalNode, Node } from '../types';

export {
  boxToRect,
  clamp,
  getBoundsOfBoxes,
  getBoundsOfRects,
  getConnectionLookupKey,
  handleConnectionChange,
  isInternalNodeBase,
  isModifierKey,
  isReleasedKeyCode,
  isReleasedModifierKey,
  parseKeyCombination,
  pressKey,
  rectToBox,
  releaseKey,
  releaseStaleModifierKeys,
  XY_RESIZER_HANDLE_POSITIONS,
  XY_RESIZER_LINE_POSITIONS,
  type ModifierKeyState,
};

export function isNumeric(n: unknown): n is number {
  return !Number.isNaN(Number(n)) && Number.isFinite(Number(n));
}

export function isDef<T>(val: T | undefined | null): val is T {
  return val !== undefined && val !== null;
}

export function getNodeDimensions(node: {
  measured?: { width?: number; height?: number };
  width?: number;
  height?: number;
  initialWidth?: number;
  initialHeight?: number;
}): Dimensions {
  return {
    width: node.measured?.width ?? node.width ?? node.initialWidth ?? 0,
    height: node.measured?.height ?? node.height ?? node.initialHeight ?? 0,
  };
}

export function nodeHasDimensions(node: {
  measured?: { width?: number; height?: number };
  width?: number;
  height?: number;
  initialWidth?: number;
  initialHeight?: number;
}): boolean {
  const { width, height } = getNodeDimensions(node);
  return width > 0 && height > 0;
}

export function getNodesInside<NodeType extends Node = Node>(
  nodes: Map<string, InternalNode<NodeType>> | InternalNode<NodeType>[],
  rect: Rect,
  transform: Transform = [0, 0, 1],
  partially = false,
  excludeNonSelectableNodes = false,
): InternalNode<NodeType>[] {
  const paneRect = {
    ...pointToRendererPoint(rect, transform),
    width: rect.width / transform[2],
    height: rect.height / transform[2],
  };

  const iterable = nodes instanceof Map ? nodes.values() : nodes;
  const result: InternalNode<NodeType>[] = [];

  for (const node of iterable) {
    if (excludeNonSelectableNodes && node.selectable === false) {
      continue;
    }
    if (node.hidden) {
      continue;
    }
    const { width, height } = getNodeDimensions(node);
    const x = node.internals.positionAbsolute.x;
    const y = node.internals.positionAbsolute.y;
    const overlappingArea =
      Math.max(0, Math.min(paneRect.x + paneRect.width, x + width) - Math.max(paneRect.x, x)) *
      Math.max(0, Math.min(paneRect.y + paneRect.height, y + height) - Math.max(paneRect.y, y));
    const nodeArea = width * height;
    const fullyInside = nodeArea > 0 && overlappingArea >= nodeArea;
    if ((partially && overlappingArea > 0) || fullyInside) {
      result.push(node);
    }
  }

  return result;
}

export function buildConnectionLookup(edges: EdgeBase[]): ConnectionLookup {
  const lookup: ConnectionLookup = new Map();

  const add = (key: string, edgeId: string, conn: NodeConnection) => {
    let map = lookup.get(key);
    if (!map) {
      map = new Map();
      lookup.set(key, map);
    }
    map.set(edgeId, conn);
  };

  for (const edge of edges) {
    const conn: NodeConnection = {
      edgeId: edge.id,
      source: edge.source,
      target: edge.target,
      sourceHandle: edge.sourceHandle ?? null,
      targetHandle: edge.targetHandle ?? null,
    };
    const key = edge.id;
    add(getConnectionLookupKey(edge.source), key, conn);
    add(getConnectionLookupKey(edge.source, 'source'), key, conn);
    if (edge.sourceHandle) {
      add(getConnectionLookupKey(edge.source, 'source', edge.sourceHandle), key, conn);
    }
    add(getConnectionLookupKey(edge.target), key, conn);
    add(getConnectionLookupKey(edge.target, 'target'), key, conn);
    if (edge.targetHandle) {
      add(getConnectionLookupKey(edge.target, 'target', edge.targetHandle), key, conn);
    }
  }

  return lookup;
}

export function areConnectionMapsEqual(
  a?: Map<string, NodeConnection> | null,
  b?: Map<string, NodeConnection> | null,
): boolean {
  if (!a && !b) {
    return true;
  }
  if (!a || !b || a.size !== b.size) {
    return false;
  }
  for (const [key, val] of a) {
    const other = b.get(key);
    if (
      !other ||
      other.edgeId !== val.edgeId ||
      other.source !== val.source ||
      other.target !== val.target ||
      other.sourceHandle !== val.sourceHandle ||
      other.targetHandle !== val.targetHandle
    ) {
      return false;
    }
  }
  return true;
}

export function getElementsData<T extends { id: string; type?: string; data?: Record<string, unknown> }>(
  ids: string | string[],
  getter: (id: string) => T | undefined,
): DistributivePick<T, 'id' | 'type' | 'data'> | DistributivePick<T, 'id' | 'type' | 'data'>[] | null {
  if (!Array.isArray(ids)) {
    const el = getter(ids);
    return el
      ? ({ id: el.id, type: el.type, data: el.data } as DistributivePick<T, 'id' | 'type' | 'data'>)
      : null;
  }
  const out: DistributivePick<T, 'id' | 'type' | 'data'>[] = [];
  for (const id of ids) {
    const el = getter(id);
    if (el) {
      out.push({ id: el.id, type: el.type, data: el.data } as DistributivePick<T, 'id' | 'type' | 'data'>);
    }
  }
  return out;
}

export function shallowElementData(a: any, b: any): boolean {
  if (a === b) {
    return true;
  }
  if (a == null || b == null) {
    return false;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return false;
    }
    for (let i = 0; i < a.length; i++) {
      if (!shallowElementData(a[i], b[i])) {
        return false;
      }
    }
    return true;
  }
  if (Array.isArray(a) !== Array.isArray(b)) {
    return false;
  }
  return a.id === b.id && a.type === b.type && a.data === b.data;
}

export function hasReliableModifierState(
  event: Event,
): event is PointerEvent | WheelEvent | KeyboardEvent {
  return (
    systemHasReliableModifierState(event) &&
    'ctrlKey' in event &&
    'metaKey' in event &&
    'shiftKey' in event &&
    'altKey' in event
  );
}

import {
  isNodeBase,
  pointToRendererPoint,
  type Box,
  type ControlLinePosition,
  type ControlPosition,
  type Dimensions,
  type EdgeBase,
  type HandleType,
  type InternalNodeBase,
  type NodeBase,
  type NodeConnection,
  type Rect,
  type Transform,
} from '@wasmflow/system';
import type { ConnectionLookup, DistributivePick, InternalNode, Node } from '../types';

export const XY_RESIZER_HANDLE_POSITIONS: ControlPosition[] = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right',
];

export const XY_RESIZER_LINE_POSITIONS: ControlLinePosition[] = [
  'top',
  'right',
  'bottom',
  'left',
];

export function isNumeric(n: unknown): n is number {
  return !Number.isNaN(Number(n)) && Number.isFinite(Number(n));
}

export function isDef<T>(val: T | undefined | null): val is T {
  return val !== undefined && val !== null;
}

export function clamp(val: number, min = 0, max = 1): number {
  return Math.min(Math.max(val, min), max);
}

export function getBoundsOfBoxes(box1: Box, box2: Box): Box {
  return {
    x: Math.min(box1.x, box2.x),
    y: Math.min(box1.y, box2.y),
    x2: Math.max(box1.x2, box2.x2),
    y2: Math.max(box1.y2, box2.y2),
  };
}

export function rectToBox(rect: Rect): Box {
  return {
    x: rect.x,
    y: rect.y,
    x2: rect.x + rect.width,
    y2: rect.y + rect.height,
  };
}

export function boxToRect(box: Box): Rect {
  return {
    x: box.x,
    y: box.y,
    width: box.x2 - box.x,
    height: box.y2 - box.y,
  };
}

export function getBoundsOfRects(rect1: Rect, rect2: Rect): Rect {
  return boxToRect(getBoundsOfBoxes(rectToBox(rect1), rectToBox(rect2)));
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

export function isInternalNodeBase<NodeType extends NodeBase = NodeBase>(
  element: unknown,
): element is InternalNodeBase<NodeType> {
  return (
    isNodeBase(element) &&
    'internals' in element &&
    typeof (element as InternalNodeBase).internals === 'object' &&
    (element as InternalNodeBase).internals !== null &&
    'positionAbsolute' in (element as InternalNodeBase).internals
  );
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

export function getConnectionLookupKey(
  nodeId: string,
  type?: HandleType | null,
  handleId?: string | null,
): string {
  if (!type) {
    return nodeId;
  }
  return handleId != null && handleId !== ''
    ? `${nodeId}-${type}-${handleId}`
    : `${nodeId}-${type}`;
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

export function handleConnectionChange(
  prev: Map<string, NodeConnection>,
  next: Map<string, NodeConnection>,
  callback?: (connections: NodeConnection[]) => void,
): void {
  if (!callback) {
    return;
  }
  const diff: NodeConnection[] = [];
  for (const [key, conn] of prev) {
    if (!next.has(key)) {
      diff.push(conn);
    }
  }
  if (diff.length > 0) {
    callback(diff);
  }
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

export type ModifierKeyState = {
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  altKey: boolean;
};

const MODIFIER_KEYS = new Set(['meta', 'control', 'ctrl', 'shift', 'alt']);

export function isModifierKey(key: string): boolean {
  return MODIFIER_KEYS.has(key.toLowerCase());
}

export function parseKeyCombination(combo: string): string[] {
  if (combo === '+') {
    return ['+'];
  }
  return combo.split('+').filter((part) => part.length > 0);
}

export function pressKey(
  pressedKeys: Set<string>,
  keysByCode: Map<string, string>,
  code: string,
  key: string,
): void {
  const normalized = key.toLowerCase();
  pressedKeys.add(normalized);
  if (code) {
    keysByCode.set(code, normalized);
  }
}

export function releaseKey(
  keysByCode: Map<string, string>,
  code: string,
  key: string,
): string[] {
  const released = new Set<string>([key.toLowerCase()]);
  if (code && keysByCode.has(code)) {
    released.add(keysByCode.get(code)!);
    keysByCode.delete(code);
  }
  return Array.from(released);
}

export function hasReliableModifierState(event: Event): event is (PointerEvent | WheelEvent | KeyboardEvent) {
  return 'ctrlKey' in event && 'metaKey' in event && 'shiftKey' in event && 'altKey' in event;
}

export function isReleasedModifierKey(key: string, state: ModifierKeyState): boolean {
  switch (key.toLowerCase()) {
    case 'meta':
      return !state.metaKey;
    case 'control':
    case 'ctrl':
      return !state.ctrlKey;
    case 'shift':
      return !state.shiftKey;
    case 'alt':
      return !state.altKey;
    default:
      return false;
  }
}

export function releaseStaleModifierKeys(pressedKeys: Set<string>, state: ModifierKeyState): boolean {
  let released = false;
  for (const key of Array.from(pressedKeys)) {
    if (isModifierKey(key) && isReleasedModifierKey(key, state)) {
      pressedKeys.delete(key);
      released = true;
    }
  }
  return released;
}

export function isReleasedKeyCode(filter: string | string[], state: ModifierKeyState): boolean {
  const list = Array.isArray(filter) ? filter : [filter];
  return list.some((entry) =>
    parseKeyCombination(entry).some((part) => isModifierKey(part) && isReleasedModifierKey(part, state)),
  );
}

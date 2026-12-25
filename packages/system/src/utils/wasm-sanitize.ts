import type { EdgeBase, InternalNodeBase, NodeBase } from '../types';

function copyDefined(
  source: Record<string, unknown>,
  keys: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const val = source[key];
    if (val !== undefined) {
      out[key] = val;
    }
  }
  return out;
}

const NODE_WASM_KEYS = [
  'id',
  'position',
  'type',
  'measured',
  'width',
  'height',
  'initialWidth',
  'initialHeight',
  'parentId',
  'extent',
  'expandParent',
  'origin',
  'handles',
  'zIndex',
  'selected',
  'dragging',
  'draggable',
  'selectable',
  'connectable',
  'deletable',
  'hidden',
  'dragHandle',
  'sourcePosition',
  'targetPosition',
  'className',
  'ariaLabel',
] as const;

const EDGE_WASM_KEYS = [
  'id',
  'source',
  'target',
  'sourceHandle',
  'targetHandle',
  'type',
  'animated',
  'hidden',
  'deletable',
  'selectable',
  'selected',
  'zIndex',
  'ariaLabel',
  'interactionWidth',
  'markerStart',
  'markerEnd',
  'reconnectable',
  'className',
] as const;

/** Strips non-JSON user payloads (`data`, `style`, `domAttributes`, React JSX, Symbols) before crossing WASM. */
export function sanitizeNodeForWasm(node: NodeBase | InternalNodeBase): Record<string, unknown> {
  const out = copyDefined(node as unknown as Record<string, unknown>, NODE_WASM_KEYS);
  out.data = {};
  return out;
}

/** Sanitizes an `InternalNodeBase`, omitting `internals.userNode` while keeping layout fields. */
export function sanitizeInternalNodeForWasm(
  node: NodeBase | InternalNodeBase,
): Record<string, unknown> {
  const out = sanitizeNodeForWasm(node);
  if ('internals' in node && node.internals) {
    const internals = copyDefined(node.internals as unknown as Record<string, unknown>, [
      'positionAbsolute',
      'z',
      'isParent',
      'handleBounds',
    ]);
    out.internals = internals;
  }
  return out;
}

/** Strips non-JSON user payloads (`data`, `label`, `labelStyle`, `labelBgStyle`, `style`, `domAttributes`) before crossing WASM. */
export function sanitizeEdgeForWasm(edge: EdgeBase): Record<string, unknown> {
  return copyDefined(edge as unknown as Record<string, unknown>, EDGE_WASM_KEYS);
}

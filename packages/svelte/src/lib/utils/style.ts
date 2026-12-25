import type { EdgeBase, NodeBase } from '@wasmflow/system';
import type { Edge } from '../types/edges.js';
import type { Node } from '../types/nodes.js';

export function toStyleString(style: string | Record<string, unknown> | undefined | null): string {
  if (!style) return '';
  if (typeof style === 'string') return style;
  const parts: string[] = [];
  for (const [k, v] of Object.entries(style)) {
    if (v === undefined || v === null) continue;
    const cssKey = k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
    parts.push(`${cssKey}: ${String(v)}`);
  }
  return parts.join('; ');
}

export function mergeStyles(...styles: (string | Record<string, unknown> | undefined | null)[]): string | undefined {
  const parts = styles.map((s) => toStyleString(s).trim().replace(/;$/, '')).filter(Boolean);
  return parts.length ? parts.join('; ') : undefined;
}

/** Strips Svelte-only/non-JSON fields and unwraps proxies before sending nodes into Rust WASM. */
export function toEngineNode(node: Node): NodeBase {
  return {
    id: node.id,
    type: node.type,
    position: { x: node.position.x, y: node.position.y },
    data: node.data ?? {},
    sourcePosition: node.sourcePosition,
    targetPosition: node.targetPosition,
    hidden: node.hidden,
    selected: node.selected,
    dragging: node.dragging,
    draggable: node.draggable,
    selectable: node.selectable,
    connectable: node.connectable,
    deletable: node.deletable,
    dragHandle: node.dragHandle,
    width: node.width,
    height: node.height,
    initialWidth: node.initialWidth,
    initialHeight: node.initialHeight,
    parentId: node.parentId,
    zIndex: node.zIndex,
    extent: node.extent,
    expandParent: node.expandParent,
    ariaLabel: node.ariaLabel,
    origin: node.origin,
    handles: node.handles?.map((h) => ({ ...h })),
    measured: node.measured ? { width: node.measured.width, height: node.measured.height } : undefined,
    resizing: node.resizing,
  };
}

/** Strips Svelte-only/non-JSON fields before sending edges into Rust WASM. */
export function toEngineEdge(edge: Edge): EdgeBase {
  return {
    id: edge.id,
    type: edge.type,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle,
    targetHandle: edge.targetHandle,
    animated: edge.animated,
    hidden: edge.hidden,
    deletable: edge.deletable,
    selectable: edge.selectable,
    reconnectable: edge.reconnectable,
    selected: edge.selected,
    markerStart: edge.markerStart,
    markerEnd: edge.markerEnd,
    zIndex: edge.zIndex,
    ariaLabel: edge.ariaLabel,
    interactionWidth: edge.interactionWidth,
    label: typeof edge.label === 'string' ? edge.label : undefined,
    pathOptions: edge.pathOptions ? { ...edge.pathOptions } : undefined,
  };
}

export function getMarkerUrl(markerId: string | undefined): string | undefined {
  if (!markerId) return undefined;
  if (markerId.startsWith('url(')) return markerId;
  return `url('#${markerId}')`;
}

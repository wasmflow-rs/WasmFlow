import type { EdgeChangeset, NodeChangeset } from '@wasmflow-rs/system';
import type { InjectionKey, ShallowRef } from 'vue';
import { getCurrentInstance, inject } from 'vue';
import type { Edge, Node, VueFlowInstance, VueFlowSlots, VueFlowState } from '../types';

/** Injection key for the curated VueFlow instance (`useVueFlow()`). */
export const VueFlow: InjectionKey<VueFlowInstance> = Symbol('vueFlow');
/** Injection key for the reactive VueFlow state (`useVueFlowStore()`). */
export const VueFlowStateKey: InjectionKey<VueFlowState> = Symbol('vueFlowState');

export const AUTO_APPLY = Symbol('autoApply');

export interface AutoApplyHandlers<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  nodes: (changes: NodeChangeset<any>) => void;
  edges: (changes: EdgeChangeset<any>) => void;
}

export interface WithAutoApply<NodeType extends Node = Node, EdgeType extends Edge = Edge> {
  [AUTO_APPLY]?: AutoApplyHandlers<NodeType, EdgeType>;
}

export const NodeId: InjectionKey<string> = Symbol('nodeId');
export const NodeRef: InjectionKey<ShallowRef<HTMLDivElement | null>> = Symbol('nodeRef');
export const EdgeId: InjectionKey<string> = Symbol('edgeId');
export const EdgeRef: InjectionKey<ShallowRef<SVGElement | null>> = Symbol('edgeRef');
export const Slots: InjectionKey<Readonly<VueFlowSlots>> = Symbol('slots');

/**
 * Resolves a provided flow-context value from the nearest ancestor, falling back
 * to the current component instance's own provides so `setupVueFlow()` works at
 * the same component level that calls `useVueFlow()` / `useVueFlowStore()`.
 */
export function injectFlowContext<T>(key: InjectionKey<T>): T | null {
  const fromAncestor = inject(key, null);

  if (fromAncestor != null) {
    return fromAncestor;
  }

  const self = getCurrentInstance();
  const ownProvides = (self as unknown as { provides: Record<symbol, T | undefined> } | null)?.provides;

  return ownProvides?.[key] ?? null;
}

import { useRef, useSyncExternalStore } from 'react';
import { useStoreApi } from '../contexts';
import { shallow } from '../utils/general';
import type {
  ConnectionSlice,
  EdgesSlice,
  NodesSlice,
  OptionsSlice,
  SelectionSlice,
  SignalStore,
  ViewportSlice,
  WasmFlowStore,
} from '../store';
import type { Edge, Node } from '../types';

const identity = <T>(state: T): T => state;

function useSlice<T, R>(store: SignalStore<T>, selector: (state: T) => R): R {
  const getSnapshot = () => selector(store.getState());
  return useSyncExternalStore(store.subscribe, getSnapshot, getSnapshot);
}

/** Wraps a selector to reuse its previous result when shallowly equal. */
export function useShallow<S, U>(selector: (state: S) => U): (state: S) => U {
  const prev = useRef<U | undefined>(undefined);
  return (state) => {
    const next = selector(state);
    if (prev.current !== undefined && shallow(prev.current, next)) {
      return prev.current;
    }
    prev.current = next;
    return next;
  };
}

/** Wraps a selector with a custom equality comparator. */
export function useEqualSelector<S, U>(
  selector: (state: S) => U,
  isEqual: (a: U, b: U) => boolean,
): (state: S) => U {
  const prev = useRef<U | undefined>(undefined);
  return (state) => {
    const next = selector(state);
    if (prev.current !== undefined && isEqual(prev.current, next)) {
      return prev.current;
    }
    prev.current = next;
    return next;
  };
}

export function useWasmFlowStore<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): WasmFlowStore<
  NodeType,
  EdgeType
> {
  return useStoreApi<NodeType, EdgeType>();
}

export const useReactFlowStoreApi = useWasmFlowStore;

export function useOptionsStore(): OptionsSlice<any, any>;
export function useOptionsStore<R>(selector: (s: OptionsSlice<any, any>) => R): R;
export function useOptionsStore(selector: (s: OptionsSlice<any, any>) => unknown = identity) {
  return useSlice(useStoreApi().optionsStore, selector);
}

export function useNodesStore(): NodesSlice<any>;
export function useNodesStore<R>(selector: (s: NodesSlice<any>) => R): R;
export function useNodesStore(selector: (s: NodesSlice<any>) => unknown = identity) {
  return useSlice(useStoreApi().nodesStore, selector);
}

export function useEdgesStore(): EdgesSlice<any>;
export function useEdgesStore<R>(selector: (s: EdgesSlice<any>) => R): R;
export function useEdgesStore(selector: (s: EdgesSlice<any>) => unknown = identity) {
  return useSlice(useStoreApi().edgesStore, selector);
}

export function useViewportStore(): ViewportSlice;
export function useViewportStore<R>(selector: (s: ViewportSlice) => R): R;
export function useViewportStore(selector: (s: ViewportSlice) => unknown = identity) {
  return useSlice(useStoreApi().viewportStore, selector);
}

export function useConnectionStore(): ConnectionSlice<any>;
export function useConnectionStore<R>(selector: (s: ConnectionSlice<any>) => R): R;
export function useConnectionStore(selector: (s: ConnectionSlice<any>) => unknown = identity) {
  return useSlice(useStoreApi().connectionStore, selector);
}

export function useSelectionStore(): SelectionSlice;
export function useSelectionStore<R>(selector: (s: SelectionSlice) => R): R;
export function useSelectionStore(selector: (s: SelectionSlice) => unknown = identity) {
  return useSlice(useStoreApi().selectionStore, selector);
}

import type { Viewport } from '@wasmflow-rs/system';
import { useSvelteFlowStore } from '../store/index.js';
import type { Edge, Node } from '../types/index.js';

export function useNodes<NodeType extends Node = Node>(): { current: NodeType[] } {
  const store = useSvelteFlowStore<NodeType>();
  return {
    get current() {
      return store.nodes;
    },
  };
}

export function useNode<NodeType extends Node = Node>(id: string): { current: NodeType | undefined } {
  const store = useSvelteFlowStore<NodeType>();
  const node = $derived.by(() => {
    void store.nodes;
    return store.nodeLookup.get(id)?.internals.userNode;
  });
  return {
    get current() {
      return node;
    },
  };
}

export function useEdges<EdgeType extends Edge = Edge>(): { current: EdgeType[] } {
  const store = useSvelteFlowStore<Node, EdgeType>();
  return {
    get current() {
      return store.edges;
    },
  };
}

export function useEdge<EdgeType extends Edge = Edge>(id: string): { current: EdgeType | undefined } {
  const store = useSvelteFlowStore<Node, EdgeType>();
  const edge = $derived.by(() => {
    void store.edges;
    return store.edgeLookup.get(id);
  });
  return {
    get current() {
      return edge;
    },
  };
}

export function useViewport(): {
  current: Viewport;
  update: (updateFn: (viewport: Viewport) => Viewport) => void;
  set: (viewport: Viewport) => void;
} {
  const store = useSvelteFlowStore();
  return {
    get current() {
      return store.viewport;
    },
    set current(viewport: Viewport) {
      store.viewport = viewport;
    },
    update(updateFn: (viewport: Viewport) => Viewport) {
      store.viewport = updateFn(store.viewport);
    },
    set(viewport: Viewport) {
      store.viewport = viewport;
    },
  };
}

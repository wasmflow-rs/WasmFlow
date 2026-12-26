import { createContext, createElement, useContext, useSyncExternalStore, type ReactNode } from 'react';
import {
  applyEdgeChanges,
  applyNodeChanges,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@wasmflow-rs/react';
import { nodes as initialNodes, edges as initialEdges } from './initial-elements';

export type MyApplicationState = {
  nodes: Node[];
  edges: Edge[];
  selectedNodes: Node[];
  selectedEdges: Edge[];
};

export type RootState = {
  myApplication: MyApplicationState;
};

type MyApplicationAction =
  | { type: 'MyApplication/setNodes'; payload: Node[] }
  | { type: 'MyApplication/setEdges'; payload: Edge[] }
  | { type: 'MyApplication/onNodesChange'; payload: NodeChange<Node>[] }
  | { type: 'MyApplication/onEdgesChange'; payload: EdgeChange<Edge>[] }
  | { type: 'MyApplication/setSelectedNodesAndEdges'; payload: { nodes: Node[]; edges: Edge[] } }
  | { type: 'MyApplication/setSelectedNodes'; payload: Node[] };

export type AppDispatch = (action: MyApplicationAction) => MyApplicationAction;

const initialState: MyApplicationState = {
  nodes: initialNodes,
  edges: initialEdges,
  selectedNodes: [],
  selectedEdges: [],
};

function myApplicationReducer(
  state: MyApplicationState = initialState,
  action: MyApplicationAction,
): MyApplicationState {
  switch (action.type) {
    case 'MyApplication/setNodes':
      return { ...state, nodes: action.payload };
    case 'MyApplication/setEdges':
      return { ...state, edges: action.payload };
    case 'MyApplication/onNodesChange':
      return { ...state, nodes: applyNodeChanges(action.payload, state.nodes) };
    case 'MyApplication/onEdgesChange':
      return { ...state, edges: applyEdgeChanges(action.payload, state.edges) };
    case 'MyApplication/setSelectedNodesAndEdges':
      return {
        ...state,
        selectedNodes: action.payload.nodes,
        selectedEdges: action.payload.edges,
      };
    case 'MyApplication/setSelectedNodes':
      return { ...state, selectedNodes: action.payload };
    default:
      return state;
  }
}

export const setNodes = (payload: Node[]): MyApplicationAction => ({
  type: 'MyApplication/setNodes',
  payload,
});

export const setEdges = (payload: Edge[]): MyApplicationAction => ({
  type: 'MyApplication/setEdges',
  payload,
});

export const onNodesChange = (payload: NodeChange<Node>[]): MyApplicationAction => ({
  type: 'MyApplication/onNodesChange',
  payload,
});

export const onEdgesChange = (payload: EdgeChange<Edge>[]): MyApplicationAction => ({
  type: 'MyApplication/onEdgesChange',
  payload,
});

export const setSelectedNodesAndEdges = (payload: {
  nodes: Node[];
  edges: Edge[];
}): MyApplicationAction => ({
  type: 'MyApplication/setSelectedNodesAndEdges',
  payload,
});

export const setSelectedNodes = (payload: Node[]): MyApplicationAction => ({
  type: 'MyApplication/setSelectedNodes',
  payload,
});

export type ReduxLikeStore = {
  getState: () => RootState;
  dispatch: AppDispatch;
  subscribe: (listener: () => void) => () => void;
};

function createStore(): ReduxLikeStore {
  let state: RootState = {
    myApplication: initialState,
  };
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    dispatch: (action) => {
      const nextSlice = myApplicationReducer(state.myApplication, action);
      if (nextSlice !== state.myApplication) {
        state = { myApplication: nextSlice };
        listeners.forEach((listener) => listener());
      }
      return action;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export const store = createStore();

const StoreContext = createContext<ReduxLikeStore | null>(null);

export function Provider({ store: providedStore, children }: { store: ReduxLikeStore; children: ReactNode }) {
  return createElement(StoreContext.Provider, { value: providedStore }, children);
}

function useReduxStore(): ReduxLikeStore {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('Redux-pattern Provider is missing');
  }
  return ctx;
}

export function useAppDispatch(): AppDispatch {
  return useReduxStore().dispatch;
}

export function useAppSelector<T>(selector: (state: RootState) => T): T {
  const reduxStore = useReduxStore();
  return useSyncExternalStore(
    reduxStore.subscribe,
    () => selector(reduxStore.getState()),
    () => selector(reduxStore.getState()),
  );
}

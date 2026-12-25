import { useEffect } from 'react';
import { useStoreApi } from '../../contexts';
import {
  useEdgesStore,
  useEqualSelector,
  useNodesStore,
  useOptionsStore,
} from '../../hooks/storeHooks';
import { shallow } from '../../utils/general';
import type { EdgesSlice, NodesSlice, OptionsSlice } from '../../store';
import type { Edge, Node, OnSelectionChangeFunc } from '../../types';

export type SelectionListenerProps<NodeType extends Node = Node, EdgeType extends Edge = Edge> = {
  onSelectionChange?: OnSelectionChangeFunc<NodeType, EdgeType>;
};

const selectSelectedNodes = (s: NodesSlice<any>) => {
  const result: Node[] = [];
  for (const [, node] of s.nodeLookup) {
    if (node.selected) {
      result.push(node.internals.userNode ?? (node as unknown as Node));
    }
  }
  return result;
};

const selectSelectedEdges = (s: EdgesSlice<any>) => {
  const result: Edge[] = [];
  for (const [, edge] of s.edgeLookup) {
    if (edge.selected) {
      result.push(edge);
    }
  }
  return result;
};

const getId = (el: Node | Edge) => el.id;

function areIdListsEqual(a: (Node | Edge)[], b: (Node | Edge)[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  return shallow(a.map(getId), b.map(getId));
}

function SelectionListenerInner<NodeType extends Node = Node, EdgeType extends Edge = Edge>({
  onSelectionChange,
}: SelectionListenerProps<NodeType, EdgeType>) {
  const { optionsStore, nodesStore, edgesStore } = useStoreApi<NodeType, EdgeType>();
  const selectedNodes = useNodesStore(useEqualSelector(selectSelectedNodes, areIdListsEqual));
  const selectedEdges = useEdgesStore(useEqualSelector(selectSelectedEdges, areIdListsEqual));

  useEffect(() => {
    const params = {
      nodes: selectSelectedNodes(nodesStore.getState()) as NodeType[],
      edges: selectSelectedEdges(edgesStore.getState()) as EdgeType[],
    };
    onSelectionChange?.(params);
    optionsStore.getState().onSelectionChangeHandlers.forEach((fn) => fn(params));
  }, [selectedNodes, selectedEdges, onSelectionChange, optionsStore, nodesStore, edgesStore]);

  return null;
}

const hasHandlersSelector = (s: OptionsSlice<any, any>) => s.onSelectionChangeHandlers.length > 0;

/**
 * Helper component that invokes `onSelectionChange` and any `useOnSelectionChange`
 * handlers whenever the set of selected node or edge IDs changes.
 */
export function SelectionListener<NodeType extends Node = Node, EdgeType extends Edge = Edge>({
  onSelectionChange,
}: SelectionListenerProps<NodeType, EdgeType>) {
  const storeHasHandlers = useOptionsStore(hasHandlersSelector);

  if (onSelectionChange || storeHasHandlers) {
    return <SelectionListenerInner<NodeType, EdgeType> onSelectionChange={onSelectionChange} />;
  }
  return null;
}

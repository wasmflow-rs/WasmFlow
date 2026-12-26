import type {
  Connection,
  FinalConnectionState,
  HandleBounds,
  Padding,
  ViewportHelperFunctionOptions,
  XYPosition,
} from '@wasmflow-rs/system';

import type { Edge } from './edges.js';
import type { InternalNode, Node } from './nodes.js';

export type KeyModifier = 'ctrl' | 'meta' | 'shift' | 'alt' | ('ctrl' | 'meta' | 'shift' | 'alt')[];
export type KeyDefinitionObject = { key: string; modifier?: KeyModifier };
export type KeyDefinition = string | KeyDefinitionObject;

export type ConnectionData = {
  connectionPosition: XYPosition | null;
  connectionStartHandle: HandleBounds | null;
  connectionEndHandle: HandleBounds | null;
  connectionStatus: string | null;
};

export type FitViewOptions<NodeType extends Node = Node> = ViewportHelperFunctionOptions & {
  padding?: Padding;
  includeHiddenNodes?: boolean;
  minZoom?: number;
  maxZoom?: number;
  nodes?: (Partial<NodeType> & { id: string })[];
};

export type OnDelete<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => void;

export type OnBeforeConnect<EdgeType extends Edge = Edge> = (
  connection: Connection,
) => EdgeType | Connection | void | false | null;

export type OnBeforeReconnect<EdgeType extends Edge = Edge> = (
  newEdge: EdgeType,
  oldEdge: EdgeType,
) => EdgeType | void | false | null;

export type OnBeforeDelete<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => Promise<boolean | { nodes: NodeType[]; edges: EdgeType[] }> | boolean | { nodes: NodeType[]; edges: EdgeType[] };

export type IsValidConnection<EdgeType extends Edge = Edge> = (
  edge: EdgeType | Connection,
) => boolean;

export type OnSelectionChange<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (params: {
  nodes: NodeType[];
  edges: EdgeType[];
}) => void;

export type ChangesetLike<ElementType, ChangeType> = {
  add: (change: ChangeType | ChangeType[]) => void;
  getForElement: (id: string) => ChangeType[];
  removeForElement: (id: string) => void;
  clear: () => void;
  isEmpty: () => boolean;
  toArray: () => ChangeType[];
  applyTo: (elements: ElementType[]) => ElementType[];
};

export type NodeChangeFor<NodeType extends Node = Node> = import('@wasmflow-rs/system').NodeChange<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  NodeType & { style?: any }
>;

export type EdgeChangeFor<EdgeType extends Edge = Edge> = import('@wasmflow-rs/system').EdgeChange<
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  EdgeType & { style?: any; label?: any }
>;

export type OnNodesChange<NodeType extends Node = Node> = (
  changes: ChangesetLike<NodeType, NodeChangeFor<NodeType>>,
) => void;

export type OnEdgesChange<EdgeType extends Edge = Edge> = (
  changes: ChangesetLike<EdgeType, EdgeChangeFor<EdgeType>>,
) => void;

export type OnReconnectStart<EdgeType extends Edge = Edge> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  edge: EdgeType,
  handleType: 'source' | 'target',
) => void;

export type OnReconnectEnd<NodeType extends Node = Node, EdgeType extends Edge = Edge> = (
  event: MouseEvent | TouchEvent | PointerEvent,
  edge: EdgeType,
  handleType: 'source' | 'target',
  connectionState: FinalConnectionState<InternalNode<NodeType>>,
) => void;

export type ProOptions = {
  account?: string;
  hideAttribution: boolean;
};

export type DistributivePick<T, K extends keyof T> = T extends unknown ? Pick<T, K> : never;

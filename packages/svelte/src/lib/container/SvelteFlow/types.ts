import type { Component, Snippet } from 'svelte';
import type { ClassValue } from 'svelte/elements';
import type {
  AriaLabelConfig,
  ColorMode,
  ConnectionLineType,
  ConnectionMode,
  CoordinateExtent,
  EdgeBase,
  NodeBase,
  NodeOrigin,
  OnConnect,
  OnConnectEnd,
  OnConnectStart,
  OnError,
  OnMove,
  OnMoveEnd,
  OnMoveStart,
  OnReconnect,
  PanOnScrollMode,
  PanelPosition,
  SelectionMode,
  SnapGrid,
  Viewport,
  ZIndexMode,
} from '@wasmflow-rs/system';

import type {
  DefaultEdgeOptions,
  Edge,
  EdgeEvents,
  EdgeTypes,
  FitViewOptions,
  IsValidConnection,
  KeyDefinition,
  Node,
  NodeEvents,
  NodeSelectionEvents,
  NodeTypes,
  OnBeforeConnect,
  OnBeforeDelete,
  OnBeforeReconnect,
  OnDelete,
  OnEdgesChange,
  OnNodesChange,
  OnReconnectEnd,
  OnReconnectStart,
  OnSelectionChange,
  OnSelectionDrag,
  PaneEvents,
  ProOptions,
} from '../../types/index.js';

export type SvelteFlowProps<
  NodeType extends Node = Node,
  EdgeType extends Edge = Edge,
> = NodeEvents<NodeType> &
  NodeSelectionEvents<NodeType> &
  EdgeEvents<EdgeType> &
  PaneEvents & {
    id?: string;
    width?: number;
    height?: number;
    nodes?: NodeType[];
    edges?: EdgeType[];
    nodeTypes?: NodeTypes;
    edgeTypes?: EdgeTypes;
    selectionKey?: KeyDefinition | KeyDefinition[] | null;
    panActivationKey?: KeyDefinition | KeyDefinition[] | null;
    deleteKey?: KeyDefinition | KeyDefinition[] | null;
    multiSelectionKey?: KeyDefinition | KeyDefinition[] | null;
    zoomActivationKey?: KeyDefinition | KeyDefinition[] | null;
    fitView?: boolean;
    fitViewOptions?: FitViewOptions<NodeType>;
    nodeOrigin?: NodeOrigin;
    nodeDragThreshold?: number;
    paneDragThreshold?: number;
    connectionDragThreshold?: number;
    minZoom?: number;
    maxZoom?: number;
    initialViewport?: Viewport;
    viewport?: Viewport;
    connectionRadius?: number;
    connectionMode?: ConnectionMode;
    connectionLineComponent?: Component;
    connectionLineStyle?: string;
    connectionLineContainerStyle?: string;
    selectionMode?: SelectionMode;
    selectNodesOnDrag?: boolean;
    snapGrid?: SnapGrid;
    defaultMarkerColor?: string | null;
    nodesDraggable?: boolean;
    autoPanSpeed?: number;
    autoPanOnNodeFocus?: boolean;
    nodesConnectable?: boolean;
    elementsSelectable?: boolean;
    nodesFocusable?: boolean;
    edgesFocusable?: boolean;
    translateExtent?: CoordinateExtent;
    nodeExtent?: CoordinateExtent;
    preventScrolling?: boolean;
    zoomOnScroll?: boolean;
    zoomOnDoubleClick?: boolean;
    zoomOnPinch?: boolean;
    panOnScroll?: boolean;
    panOnScrollSpeed?: number;
    panOnScrollMode?: PanOnScrollMode;
    panOnDrag?: boolean | number[];
    selectionOnDrag?: boolean;
    onlyRenderVisibleElements?: boolean;
    autoPanOnConnect?: boolean;
    autoPanOnNodeDrag?: boolean;
    autoPanOnSelection?: boolean;
    defaultEdgeOptions?: DefaultEdgeOptions;
    colorMode?: ColorMode;
    forceColorMode?: ColorMode;
    class?: ClassValue;
    style?: string;
    connectionLineType?: ConnectionLineType;
    elevateNodesOnSelect?: boolean;
    elevateEdgesOnSelect?: boolean;
    disableKeyboardA11y?: boolean;
    noDragClass?: string;
    noWheelClass?: string;
    noPanClass?: string;
    clickConnect?: boolean;
    attributionPosition?: PanelPosition;
    proOptions?: ProOptions;
    isValidConnection?: IsValidConnection<EdgeType>;
    onmovestart?: OnMoveStart;
    onmove?: OnMove;
    onmoveend?: OnMoveEnd;
    onflowerror?: OnError;
    ondelete?: OnDelete<NodeType, EdgeType>;
    onbeforedelete?: OnBeforeDelete<NodeType, EdgeType>;
    onbeforeconnect?: OnBeforeConnect<EdgeType>;
    onconnect?: OnConnect;
    onconnectstart?: OnConnectStart;
    onconnectend?: OnConnectEnd<NodeType & NodeBase>;
    onreconnect?: OnReconnect<EdgeType & EdgeBase>;
    onreconnectstart?: OnReconnectStart<EdgeType>;
    onreconnectend?: OnReconnectEnd<NodeType, EdgeType>;
    onbeforereconnect?: OnBeforeReconnect<EdgeType>;
    onclickconnectstart?: OnConnectStart;
    onclickconnectend?: OnConnectEnd<NodeType & NodeBase>;
    oninit?: () => void;
    onnodeschange?: OnNodesChange<NodeType>;
    onedgeschange?: OnEdgesChange<EdgeType>;
    onselectionchange?: OnSelectionChange<NodeType, EdgeType>;
    onselectiondragstart?: OnSelectionDrag<NodeType>;
    onselectiondrag?: OnSelectionDrag<NodeType>;
    onselectiondragstop?: OnSelectionDrag<NodeType>;
    onselectionstart?: (event: PointerEvent) => void;
    onselectionend?: (event: PointerEvent) => void;
    ariaLabelConfig?: Partial<AriaLabelConfig>;
    zIndexMode?: ZIndexMode;
    children?: Snippet;
  };

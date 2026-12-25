import { type FitBoundsOptions, type HandleType, type NodeConnection, type Rect, type SetCenterOptions, type Viewport, type ViewportHelperFunctionOptions, type XYPosition } from '@wasmflow/system';
import type { Edge, FitViewOptions, InternalNode, Node } from '../types/index.js';
export declare function useSvelteFlow<NodeType extends Node = Node, EdgeType extends Edge = Edge>(): {
    zoomIn: (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    zoomOut: (options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    getInternalNode: (id: string) => InternalNode<NodeType> | undefined;
    getNode: (id: string) => NodeType | undefined;
    getNodes: (ids?: string[]) => NodeType[];
    getEdge: (id: string) => EdgeType | undefined;
    getEdges: (ids?: string[]) => EdgeType[];
    setZoom: (zoomLevel: number, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    getZoom: () => number;
    setViewport: (nextViewport: Viewport, options?: ViewportHelperFunctionOptions) => Promise<boolean>;
    getViewport: () => {
        x: number;
        y: number;
        zoom: number;
    };
    setCenter: (x: number, y: number, options?: SetCenterOptions) => Promise<boolean>;
    fitView: (options?: FitViewOptions<NodeType>) => Promise<boolean>;
    fitBounds: (bounds: Rect, options?: FitBoundsOptions) => Promise<boolean>;
    getIntersectingNodes: (nodeOrRect: NodeType | {
        id: string;
    } | Rect, partially?: boolean, nodesToIntersect?: NodeType[]) => NodeType[];
    isNodeIntersecting: (nodeOrRect: NodeType | {
        id: string;
    } | Rect, area: Rect, partially?: boolean) => boolean;
    deleteElements: ({ nodes: nodesToRemove, edges: edgesToRemove, }: {
        nodes?: (Partial<NodeType> & {
            id: string;
        })[];
        edges?: (Partial<EdgeType> & {
            id: string;
        })[];
    }) => Promise<{
        deletedNodes: NodeType[];
        deletedEdges: EdgeType[];
    }>;
    screenToFlowPosition: (position: XYPosition, options?: {
        snapToGrid: boolean;
    }) => XYPosition;
    flowToScreenPosition: (position: XYPosition) => XYPosition;
    addNodes: (payload: NodeType | NodeType[]) => void;
    addEdges: (payload: EdgeType | EdgeType[]) => void;
    updateNode: (id: string, nodeUpdate: Partial<NodeType> | ((node: NodeType) => Partial<NodeType>), options?: {
        replace: boolean;
    }) => void;
    updateNodeData: (id: string, dataUpdate: Partial<NodeType["data"]> | ((node: NodeType) => Partial<NodeType["data"]>), options?: {
        replace?: boolean;
    }) => void;
    changeParent: (nodeId: string, parentId: string | null) => void;
    updateEdge: (id: string, edgeUpdate: Partial<EdgeType> | ((edge: EdgeType) => Partial<EdgeType>), options?: {
        replace: boolean;
    }) => void;
    updateEdgeData: (id: string, dataUpdate: Partial<NonNullable<EdgeType["data"]>> | ((edge: EdgeType) => Partial<NonNullable<EdgeType["data"]>>), options?: {
        replace?: boolean;
    }) => void;
    toObject: () => {
        nodes: NodeType[];
        edges: EdgeType[];
        viewport: Viewport;
    };
    getNodesBounds: (targets: (NodeType | InternalNode<NodeType> | string)[]) => Rect;
    getNodeConnections: ({ type, handleId, nodeId, }: {
        type?: HandleType;
        nodeId: string;
        handleId?: string | null;
    }) => NodeConnection[];
};
//# sourceMappingURL=useSvelteFlow.svelte.d.ts.map
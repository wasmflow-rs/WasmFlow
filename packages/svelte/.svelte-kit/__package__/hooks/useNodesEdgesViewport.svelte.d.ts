import type { Viewport } from '@wasmflow/system';
import type { Edge, Node } from '../types/index.js';
export declare function useNodes<NodeType extends Node = Node>(): {
    current: NodeType[];
};
export declare function useNode<NodeType extends Node = Node>(id: string): {
    current: NodeType | undefined;
};
export declare function useEdges<EdgeType extends Edge = Edge>(): {
    current: EdgeType[];
};
export declare function useEdge<EdgeType extends Edge = Edge>(id: string): {
    current: EdgeType | undefined;
};
export declare function useViewport(): {
    current: Viewport;
    update: (updateFn: (viewport: Viewport) => Viewport) => void;
    set: (viewport: Viewport) => void;
};
//# sourceMappingURL=useNodesEdgesViewport.svelte.d.ts.map
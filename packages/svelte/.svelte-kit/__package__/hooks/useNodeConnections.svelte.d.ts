import type { HandleType, NodeConnection } from '@wasmflow/system';
export type UseNodeConnectionsParams = {
    id?: string;
    handleType?: HandleType;
    handleId?: string | null;
    onConnect?: (connections: NodeConnection[]) => void;
    onDisconnect?: (connections: NodeConnection[]) => void;
};
export declare function useNodeConnections(params?: () => UseNodeConnectionsParams): {
    current: NodeConnection[];
};
//# sourceMappingURL=useNodeConnections.svelte.d.ts.map
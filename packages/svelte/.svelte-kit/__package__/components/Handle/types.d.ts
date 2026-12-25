import type { Connection, HandleType, NodeConnection, Position } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { IsValidConnection } from '../../types/index.js';
export type HandleProps = {
    id?: string | null;
    type: HandleType;
    position: Position;
    isConnectable?: boolean;
    isConnectableStart?: boolean;
    isConnectableEnd?: boolean;
    isValidConnection?: IsValidConnection;
    onconnect?: (connections: NodeConnection[]) => void;
    ondisconnect?: (connections: NodeConnection[]) => void;
    class?: ClassValue;
    style?: string;
    children?: Snippet;
    onValidate?: (connection: Connection) => boolean;
} & Omit<HTMLAttributes<HTMLDivElement>, 'id' | 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
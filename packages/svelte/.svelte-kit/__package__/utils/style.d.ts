import type { EdgeBase, NodeBase } from '@wasmflow/system';
import type { Edge } from '../types/edges.js';
import type { Node } from '../types/nodes.js';
export declare function toStyleString(style: string | Record<string, unknown> | undefined | null): string;
export declare function mergeStyles(...styles: (string | Record<string, unknown> | undefined | null)[]): string | undefined;
/** Strips Svelte-only/non-JSON fields and unwraps proxies before sending nodes into Rust WASM. */
export declare function toEngineNode(node: Node): NodeBase;
/** Strips Svelte-only/non-JSON fields before sending edges into Rust WASM. */
export declare function toEngineEdge(edge: Edge): EdgeBase;
export declare function getMarkerUrl(markerId: string | undefined): string | undefined;
//# sourceMappingURL=style.d.ts.map
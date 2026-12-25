import type { Align, Position } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
export type NodeToolbarProps = {
    nodeId?: string | string[];
    position?: Position;
    align?: Align;
    offset?: number;
    isVisible?: boolean;
    class?: ClassValue;
    style?: string;
    children?: Snippet;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
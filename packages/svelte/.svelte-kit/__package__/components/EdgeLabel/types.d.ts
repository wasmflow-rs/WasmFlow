import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
export type EdgeLabelProps = {
    x?: number;
    y?: number;
    width?: number;
    height?: number;
    selectEdgeOnClick?: boolean;
    transparent?: boolean;
    class?: ClassValue;
    style?: string;
    children?: Snippet;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
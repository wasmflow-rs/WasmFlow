import type { EdgeToolbarAlignX, EdgeToolbarAlignY } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
export type EdgeToolbarProps = {
    edgeId?: string;
    x?: number;
    y?: number;
    alignX?: EdgeToolbarAlignX;
    alignY?: EdgeToolbarAlignY;
    isVisible?: boolean;
    selectEdgeOnClick?: boolean;
    class?: ClassValue;
    style?: string;
    children?: Snippet;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
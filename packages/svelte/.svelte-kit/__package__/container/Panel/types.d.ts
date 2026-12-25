import type { PanelPosition } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
export type PanelProps = {
    position?: PanelPosition;
    class?: ClassValue;
    style?: string;
    children?: Snippet;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
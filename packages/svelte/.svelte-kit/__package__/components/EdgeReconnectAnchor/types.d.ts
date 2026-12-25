import type { HandleType, XYPosition } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
export type EdgeReconnectAnchorProps = {
    type: HandleType;
    reconnecting?: boolean;
    style?: string;
    class?: ClassValue;
    position?: XYPosition;
    size?: number;
    children?: Snippet;
    dragThreshold?: number;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
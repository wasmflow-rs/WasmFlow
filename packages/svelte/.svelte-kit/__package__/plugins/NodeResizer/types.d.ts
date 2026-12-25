import type { ControlLinePosition, ControlPosition, OnResize, OnResizeEnd, OnResizeStart, ResizeControlDirection, ResizeControlVariant, ShouldResize } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
export type NodeResizerProps = {
    nodeId?: string;
    color?: string;
    handleClass?: string;
    handleStyle?: string;
    lineClass?: string;
    lineStyle?: string;
    isVisible?: boolean;
    minWidth?: number;
    minHeight?: number;
    maxWidth?: number;
    maxHeight?: number;
    keepAspectRatio?: boolean;
    autoScale?: boolean;
    shouldResize?: ShouldResize;
    onResizeStart?: OnResizeStart;
    onResize?: OnResize;
    onResizeEnd?: OnResizeEnd;
    resizeDirection?: ResizeControlDirection;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
export type ResizeControlProps = Pick<NodeResizerProps, 'color' | 'minWidth' | 'minHeight' | 'maxWidth' | 'maxHeight' | 'keepAspectRatio' | 'autoScale' | 'shouldResize' | 'onResizeStart' | 'onResize' | 'onResizeEnd' | 'resizeDirection'> & {
    nodeId?: string;
    position?: ControlPosition;
    variant?: ResizeControlVariant | `${ResizeControlVariant}`;
    class?: ClassValue;
    style?: string;
    children?: Snippet;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
export type { ControlLinePosition, ControlPosition, ResizeControlDirection };
//# sourceMappingURL=types.d.ts.map
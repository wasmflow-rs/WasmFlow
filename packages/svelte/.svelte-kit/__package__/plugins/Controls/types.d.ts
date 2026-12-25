import type { PanelPosition } from '@wasmflow/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes, HTMLButtonAttributes } from 'svelte/elements';
import type { FitViewOptions } from '../../types/index.js';
export type ControlsProps = {
    position?: PanelPosition;
    showZoom?: boolean;
    showFitView?: boolean;
    showLock?: boolean;
    buttonBgColor?: string;
    buttonBgColorHover?: string;
    buttonColor?: string;
    buttonColorHover?: string;
    buttonBorderColor?: string;
    'aria-label'?: string;
    style?: string;
    class?: ClassValue;
    orientation?: 'horizontal' | 'vertical';
    children?: Snippet;
    before?: Snippet;
    after?: Snippet;
    fitViewOptions?: FitViewOptions;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;
export type ControlButtonProps = {
    class?: ClassValue;
    style?: string;
    bgColor?: string;
    bgColorHover?: string;
    color?: string;
    colorHover?: string;
    borderColor?: string;
    children?: Snippet;
} & Omit<HTMLButtonAttributes, 'class' | 'style'>;
//# sourceMappingURL=types.d.ts.map
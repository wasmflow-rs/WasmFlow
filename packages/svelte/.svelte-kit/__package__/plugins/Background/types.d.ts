import type { ClassValue } from 'svelte/elements';
export declare enum BackgroundVariant {
    Lines = "lines",
    Dots = "dots",
    Cross = "cross"
}
export type BackgroundProps = {
    id?: string;
    bgColor?: string;
    patternColor?: string;
    patternClass?: string;
    class?: ClassValue;
    gap?: number | [number, number];
    size?: number;
    lineWidth?: number;
    variant?: BackgroundVariant;
    offset?: number | [number, number];
};
//# sourceMappingURL=types.d.ts.map
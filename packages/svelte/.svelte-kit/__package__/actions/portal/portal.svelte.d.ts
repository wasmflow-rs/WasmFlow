export type PortalTarget = 'viewport-back' | 'viewport-front' | 'root' | 'edge-labels';
export declare function portal(node: Element, target: PortalTarget | undefined): {
    update(nextTarget: PortalTarget | undefined): void;
    destroy(): void;
};
//# sourceMappingURL=portal.svelte.d.ts.map
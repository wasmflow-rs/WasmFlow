import type { DistributivePick } from '../types/general.js';
type ElementLike = {
    id: string;
    type?: string;
    data?: Record<string, unknown>;
};
export declare function getElementsData<T extends ElementLike>(ids: string | string[] | null | undefined, lookup: (id: string) => T | undefined): DistributivePick<T, 'id' | 'data' | 'type'> | DistributivePick<T, 'id' | 'data' | 'type'>[] | null;
export declare function shallowElementData(a: unknown, b: unknown): boolean;
export {};
//# sourceMappingURL=data.d.ts.map
import type { DistributivePick } from '../types/general.js';

type ElementLike = { id: string; type?: string; data?: Record<string, unknown> };

export function getElementsData<T extends ElementLike>(
  ids: string | string[] | null | undefined,
  lookup: (id: string) => T | undefined,
): DistributivePick<T, 'id' | 'data' | 'type'> | DistributivePick<T, 'id' | 'data' | 'type'>[] | null {
  if (ids === null || ids === undefined) {
    return null;
  }
  if (Array.isArray(ids)) {
    const out: DistributivePick<T, 'id' | 'data' | 'type'>[] = [];
    for (const id of ids) {
      const el = lookup(id);
      if (el) {
        out.push({ id: el.id, data: el.data, type: el.type } as DistributivePick<T, 'id' | 'data' | 'type'>);
      }
    }
    return out;
  }
  const el = lookup(ids);
  if (!el) {
    return null;
  }
  return { id: el.id, data: el.data, type: el.type } as DistributivePick<T, 'id' | 'data' | 'type'>;
}

export function shallowElementData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null || a === undefined || b === undefined) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) {
      if (!shallowElementItem(a[i], b[i])) return false;
    }
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) return false;
  return shallowElementItem(a, b);
}

function shallowElementItem(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  const oa = a as ElementLike;
  const ob = b as ElementLike;
  return oa.id === ob.id && oa.type === ob.type && oa.data === ob.data;
}

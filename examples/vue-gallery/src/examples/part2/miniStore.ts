import { reactive, type UnwrapNestedRefs } from 'vue';

const storeCache = new Map<string, object>();

/**
 * Tiny zero-dependency defineStore helper over Vue's reactive().
 */
export function defineStore<T extends object>(id: string, setup: () => T): () => UnwrapNestedRefs<T> {
  return () => {
    const existing = storeCache.get(id);
    if (existing) {
      return existing as UnwrapNestedRefs<T>;
    }
    const created = reactive(setup()) as UnwrapNestedRefs<T>;
    storeCache.set(id, created);
    return created;
  };
}

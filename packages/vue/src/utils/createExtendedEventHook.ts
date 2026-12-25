import { shallowRef } from 'vue';
import type { EventHookTrigger } from '../types';

export function createExtendedEventHook<T = any>(): EventHookTrigger<T> {
  const listeners = new Set<(param: T) => void>();
  const count = shallowRef(0);

  const off = (fn: (param: T) => void): void => {
    if (listeners.delete(fn)) {
      count.value = listeners.size;
    }
  };

  const on = (fn: (param: T) => void): { off: () => void } => {
    listeners.add(fn);
    count.value = listeners.size;
    return { off: () => off(fn) };
  };

  const trigger = (param: T): void => {
    for (const fn of Array.from(listeners)) {
      fn(param);
    }
  };

  const clear = (): void => {
    listeners.clear();
    count.value = 0;
  };

  const hasListeners = (): boolean => count.value > 0;

  return { on, off, trigger, clear, hasListeners };
}

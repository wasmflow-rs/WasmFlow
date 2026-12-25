import type { EventHookTrigger } from '../types';

export function createExtendedEventHook<T = any>(): EventHookTrigger<T> {
  const listeners = new Set<(param: T) => void>();

  const off = (fn: (param: T) => void): void => {
    listeners.delete(fn);
  };

  const on = (fn: (param: T) => void): { off: () => void } => {
    listeners.add(fn);
    return { off: () => off(fn) };
  };

  const trigger = (param: T): void => {
    for (const fn of Array.from(listeners)) {
      fn(param);
    }
  };

  const clear = (): void => {
    listeners.clear();
  };

  return { on, off, trigger, clear };
}

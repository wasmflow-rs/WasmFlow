import { useEffect, useRef, type ReactNode } from 'react';
import { StoreContext } from '../contexts';
import { WasmFlowStore } from '../store';

export function WasmFlowProvider({ children }: { children: ReactNode }) {
  const storeRef = useRef<WasmFlowStore | null>(null);
  const destroyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  if (!storeRef.current) {
    storeRef.current = new WasmFlowStore();
  }

  useEffect(() => {
    if (destroyTimerRef.current !== null) {
      clearTimeout(destroyTimerRef.current);
      destroyTimerRef.current = null;
    }
    const store = storeRef.current;
    return () => {
      destroyTimerRef.current = setTimeout(() => {
        store?.destroy();
        if (storeRef.current === store) {
          storeRef.current = null;
        }
      }, 0);
    };
  }, []);

  return <StoreContext.Provider value={storeRef.current}>{children}</StoreContext.Provider>;
}

export const ReactFlowProvider = WasmFlowProvider;

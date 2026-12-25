import { useEffect, useState } from 'react';
import { useStoreApi } from '../contexts';
import type { InternalNodeUpdate } from '../types';

/**
 * Shared per-flow `ResizeObserver` batching all node dimension/handle re-measurements
 * into a single `updateNodeInternals` store update.
 */
export function useResizeObserver(): ResizeObserver | null {
  const { optionsStore } = useStoreApi();
  const [resizeObserver] = useState<ResizeObserver | null>(() => {
    if (typeof ResizeObserver === 'undefined') {
      return null;
    }

    return new ResizeObserver((entries: ResizeObserverEntry[]) => {
      const updates = new Map<string, InternalNodeUpdate>();
      for (const entry of entries) {
        const id = entry.target.getAttribute('data-id');
        if (id) {
          updates.set(id, {
            id,
            nodeElement: entry.target as HTMLElement,
            force: true,
          });
        }
      }
      if (updates.size > 0) {
        optionsStore.getState().updateNodeInternals(updates);
      }
    });
  });

  useEffect(() => {
    return () => {
      resizeObserver?.disconnect();
    };
  }, [resizeObserver]);

  return resizeObserver;
}

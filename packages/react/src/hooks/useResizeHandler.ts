import { useEffect, type RefObject } from 'react';
import { errorMessages, getDimensions } from '@wasmflow-rs/system';
import { useStoreApi } from '../contexts';

/**
 * Tracks flow container dimensions via `window.resize` and `ResizeObserver`,
 * syncing them into `viewportStore` and the Rust engine.
 */
export function useResizeHandler(domNode: RefObject<HTMLDivElement | null>): void {
  const store = useStoreApi();

  useEffect(() => {
    const el = domNode.current;
    if (!el) {
      return;
    }

    const updateDimensions = () => {
      const current = domNode.current;
      if (!current || store.isDestroyed()) {
        return;
      }
      if (typeof current.checkVisibility === 'function' && !current.checkVisibility()) {
        return;
      }
      const size = getDimensions(current);
      if (size.width === 0 || size.height === 0) {
        store.optionsStore.getState().onError?.('004', errorMessages.error004());
      }
      const width = size.width || 500;
      const height = size.height || 500;
      store.viewportStore.setState({ width, height });
      store.engine.setViewportSize(width, height);
      if (store.optionsStore.getState().onlyRenderVisibleElements) {
        store.refreshVisibility();
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => updateDimensions()) : null;
    resizeObserver?.observe(el);

    return () => {
      window.removeEventListener('resize', updateDimensions);
      resizeObserver?.disconnect();
    };
  }, [domNode, store]);
}

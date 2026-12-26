import { useEffect } from 'react';
import type { Viewport } from '@wasmflow-rs/system';
import { useStoreApi } from '../contexts';
import { useOptionsStore } from './storeHooks';

/**
 * Syncs a controlled `viewport` prop into the Rust engine and `WasmPanZoom`.
 */
export function useViewportSync(viewport?: Viewport): null {
  const panZoom = useOptionsStore((s) => s.panZoom);
  const store = useStoreApi();

  useEffect(() => {
    if (!viewport || store.isDestroyed()) {
      return;
    }
    if (panZoom) {
      panZoom.syncViewport(viewport);
    }
    const vp = store.engine.setViewport(viewport) as Viewport;
    store.viewportStore.setState({
      viewport: vp,
      transform: [vp.x, vp.y, vp.zoom],
    });
    if (store.optionsStore.getState().onlyRenderVisibleElements) {
      store.refreshVisibility();
    }
  }, [viewport?.x, viewport?.y, viewport?.zoom, panZoom, store]);

  return null;
}

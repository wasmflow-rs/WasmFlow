import { useEffect, useRef } from 'react';
import { errorMessages } from '@wasmflow-rs/system';
import { useStoreApi } from '../contexts';

/**
 * Warns in development if `@wasmflow-rs/react/dist/style.css` has not been loaded.
 * Shadow-DOM-safe: checks inside `domNode` before falling back to `document`.
 */
export function useStylesLoadedWarning(): void {
  const { optionsStore } = useStoreApi();
  const checked = useRef(false);

  useEffect(() => {
    const isDev =
      typeof process !== 'undefined' && process.env && process.env.NODE_ENV === 'development';
    if (!isDev || checked.current || typeof window === 'undefined') {
      return;
    }
    const domNode = optionsStore.getState().domNode;
    const pane =
      domNode?.querySelector('.wasm-flow__pane') ?? document.querySelector('.wasm-flow__pane');
    if (pane && window.getComputedStyle(pane).zIndex !== '1') {
      optionsStore.getState().onError?.('013', errorMessages.error013('react'));
    }
    checked.current = true;
  }, [optionsStore]);
}

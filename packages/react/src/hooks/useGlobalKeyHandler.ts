import { useEffect } from 'react';
import type { KeyCode } from '@wasmflow-rs/system';
import { useStoreApi } from '../contexts';
import { useIsomorphicLayoutEffect } from './useIsomorphicLayoutEffect';
import { useKeyPress } from './useKeyPress';

/**
 * Handles global delete and multi-selection keyboard shortcuts.
 */
export function useGlobalKeyHandler({
  deleteKeyCode,
  multiSelectionKeyCode,
}: {
  deleteKeyCode: KeyCode | null;
  multiSelectionKeyCode: KeyCode | null;
}): void {
  const store = useStoreApi();
  const win = typeof window !== 'undefined' ? window : null;

  const deleteKeyPressed = useKeyPress(deleteKeyCode, { actInsideInputWithModifier: false });
  const multiSelectionKeyPressed = useKeyPress(multiSelectionKeyCode, { target: win });

  useEffect(() => {
    if (!deleteKeyPressed) {
      return;
    }
    const nodes = store.nodesStore.getState().nodes.filter((n) => n.selected);
    const edges = store.edgesStore.getState().edges.filter((e) => e.selected);
    if (nodes.length || edges.length) {
      void store.deleteElements({ nodes, edges });
    }
    if (store.selectionStore.getState().nodesSelectionActive) {
      store.selectionStore.setState({ nodesSelectionActive: false });
    }
  }, [deleteKeyPressed, store]);

  useIsomorphicLayoutEffect(() => {
    store.selectionStore.setState({ multiSelectionActive: multiSelectionKeyPressed });
  }, [multiSelectionKeyPressed, store]);
}

<script lang="ts">
  import { isInputDOMNode } from '@wasmflow-rs/system';
  import { useSvelteFlow } from '../../hooks/useSvelteFlow.svelte.js';
  import { useSvelteFlowStore } from '../../store/index.js';
  import type { KeyDefinition } from '../../types/index.js';
  import { isModifierReleased, matchesKeyDefinitions } from '../../utils/index.js';

  let {
    selectionKey = 'Shift',
    deleteKey = 'Backspace',
    panActivationKey = 'Space',
    multiSelectionKey = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac')
      ? 'Meta'
      : 'Control',
    zoomActivationKey = typeof navigator !== 'undefined' && navigator.userAgent.includes('Mac')
      ? 'Meta'
      : 'Control',
  }: {
    selectionKey?: KeyDefinition | KeyDefinition[] | null;
    deleteKey?: KeyDefinition | KeyDefinition[] | null;
    panActivationKey?: KeyDefinition | KeyDefinition[] | null;
    multiSelectionKey?: KeyDefinition | KeyDefinition[] | null;
    zoomActivationKey?: KeyDefinition | KeyDefinition[] | null;
  } = $props();

  const store = useSvelteFlowStore();
  const { deleteElements } = useSvelteFlow();

  function handleKeyDown(event: KeyboardEvent) {
    if (matchesKeyDefinitions(event, multiSelectionKey)) {
      store.multiSelectionActive = true;
    }
    if (matchesKeyDefinitions(event, selectionKey)) {
      store.selectionKeyPressed = true;
    }
    if (matchesKeyDefinitions(event, panActivationKey)) {
      store.panActivationKeyPressed = true;
    }
    if (matchesKeyDefinitions(event, zoomActivationKey)) {
      store.zoomActivationKeyPressed = true;
    }

    const target = event.composedPath?.()[0] ?? event.target;
    if (target instanceof Element && isInputDOMNode(event)) return;

    if (deleteKey && matchesKeyDefinitions(event, deleteKey)) {
      const nodesToRemove = store.nodes.filter((n) => n.selected && n.deletable !== false);
      const edgesToRemove = store.edges.filter((e) => e.selected && e.deletable !== false);
      if (nodesToRemove.length > 0 || edgesToRemove.length > 0) {
        event.preventDefault();
        void deleteElements({ nodes: nodesToRemove, edges: edgesToRemove });
      }
    }

    if (event.key === 'Escape') {
      store.unselectNodesAndEdges();
      store.cancelConnection();
    }
  }

  function handleKeyUp(event: KeyboardEvent) {
    if (isModifierReleased(event, multiSelectionKey)) {
      store.multiSelectionActive = false;
    }
    if (isModifierReleased(event, selectionKey)) {
      store.selectionKeyPressed = false;
    }
    if (isModifierReleased(event, panActivationKey)) {
      store.panActivationKeyPressed = false;
    }
    if (isModifierReleased(event, zoomActivationKey)) {
      store.zoomActivationKeyPressed = false;
    }
  }

  function handleBlur() {
    store.multiSelectionActive = false;
    store.selectionKeyPressed = false;
    store.panActivationKeyPressed = false;
    store.zoomActivationKeyPressed = false;
  }
</script>

<svelte:window onkeydown={handleKeyDown} onkeyup={handleKeyUp} onblur={handleBlur} />

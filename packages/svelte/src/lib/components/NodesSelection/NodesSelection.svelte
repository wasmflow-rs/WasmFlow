<script lang="ts">
  import { getNodesBounds, WasmDrag, type NodeChange } from '@wasmflow-rs/system';
  import { useSvelteFlowStore } from '../../store/index.js';
  import { toEngineNode } from '../../utils/index.js';

  const store = useSvelteFlowStore();

  let rectEl = $state<HTMLDivElement | null>(null);
  let dragInstance: WasmDrag | null = null;

  const selectedNodes = $derived(
    store.nodes.filter((n) => n.selected && !n.hidden),
  );
  const show = $derived(store.nodesSelectionActive && selectedNodes.length > 1);
  const bounds = $derived(
    show
      ? getNodesBounds(selectedNodes.map(toEngineNode), { nodeOrigin: store.nodeOrigin })
      : null,
  );

  $effect(() => {
    const el = rectEl;
    if (!show || !el) {
      dragInstance?.destroy();
      dragInstance = null;
      return;
    }
    if (!dragInstance) {
      dragInstance = new WasmDrag(el, store.engine);
    }
    dragInstance.update({
      getPaneElement: () => store.paneNode,
      getMultiSelectionActive: () => true,
      getAutoPanOnNodeDrag: () => store.autoPanOnNodeDrag,
      getAutoPanSpeed: () => store.autoPanSpeed,
      panBy: (delta) => {
        void store.panBy(delta);
        return true;
      },
      onChanges: (changes, dragItems, phase, event) => {
        if (changes.length > 0) {
          store.queueNodeChanges(changes as NodeChange[] as never);
        }
        const dragged = dragItems
          .map((d) => store.nodeLookup.get(d.id)?.internals.userNode)
          .filter((n): n is NonNullable<typeof n> => Boolean(n));
        if (phase === 'start') {
          store.onselectiondragstart?.(event, dragged);
        } else if (phase === 'drag') {
          store.onselectiondrag?.(event, dragged);
        } else if (phase === 'stop') {
          store.onselectiondragstop?.(event, dragged);
        }
      },
      onError: store.onflowerror,
    });
    return () => {
      dragInstance?.destroy();
      dragInstance = null;
    };
  });
</script>

{#if show && bounds}
  <div
    class="wasm-flow__nodesselection wasm-flow__container"
    style={`transform: translate(${store.viewport.x}px, ${store.viewport.y}px) scale(${store.viewport.zoom});`}
  >
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      bind:this={rectEl}
      class="wasm-flow__nodesselection-rect"
      style={`width: ${bounds.width}px; height: ${bounds.height}px; transform: translate(${bounds.x}px, ${bounds.y}px);`}
      onclick={(event) => store.onselectionclick?.({ nodes: selectedNodes, event })}
      oncontextmenu={(event) => store.onselectioncontextmenu?.({ nodes: selectedNodes, event })}
    ></div>
  </div>
{/if}

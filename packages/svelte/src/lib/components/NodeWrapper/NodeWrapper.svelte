<script lang="ts">
  import {
    elementSelectionKeys,
    WasmDrag,
    type NodeChange,
  } from '@wasmflow-rs/system';
  import {
    setNodeIdContext,
    useSvelteFlowStore,
  } from '../../store/index.js';
  import { mergeStyles } from '../../utils/index.js';
  import DefaultNode from '../nodes/DefaultNode.svelte';
  import GroupNode from '../nodes/GroupNode.svelte';
  import InputNode from '../nodes/InputNode.svelte';
  import OutputNode from '../nodes/OutputNode.svelte';

  const builtinNodeTypes: Record<string, typeof DefaultNode> = {
    default: DefaultNode,
    input: InputNode,
    output: OutputNode,
    group: GroupNode,
  };

  let { id }: { id: string } = $props();

  const store = useSvelteFlowStore();
  // svelte-ignore state_referenced_locally
  setNodeIdContext(id);

  let nodeEl = $state<HTMLDivElement | null>(null);
  let dragInstance: WasmDrag | null = null;

  const internalNode = $derived(store.nodeLookup.get(id));
  const node = $derived(internalNode?.internals.userNode);
  const nodeType = $derived(node?.type ?? 'default');
  const NodeComponent = $derived(
    store.nodeTypes[nodeType] ?? builtinNodeTypes[nodeType] ?? DefaultNode,
  );

  const isDraggable = $derived(
    Boolean(node && (node.draggable ?? store.nodesDraggable)),
  );
  const isSelectable = $derived(
    Boolean(node && (node.selectable ?? store.elementsSelectable)),
  );
  const isConnectable = $derived(
    Boolean(node && (node.connectable ?? store.nodesConnectable)),
  );
  const isFocusable = $derived(
    Boolean(node && (node.focusable ?? store.nodesFocusable)),
  );
  const isDeletable = $derived(Boolean(node && (node.deletable ?? true)));
  const isHidden = $derived(Boolean(node?.hidden));
  const isSelected = $derived(Boolean(node?.selected));
  const isDragging = $derived(Boolean(node?.dragging));
  const absX = $derived(internalNode?.internals.positionAbsolute.x ?? node?.position.x ?? 0);
  const absY = $derived(internalNode?.internals.positionAbsolute.y ?? node?.position.y ?? 0);
  const zIndex = $derived(internalNode?.internals.z ?? node?.zIndex ?? 0);

  const nodeStyle = $derived(
    mergeStyles(
      `z-index: ${zIndex}`,
      `transform: translate(${absX}px, ${absY}px)`,
      `pointer-events: ${isSelectable || isDraggable || store.onnodeclick ? 'all' : 'none'}`,
      node?.width !== undefined ? `width: ${node.width}px` : undefined,
      node?.height !== undefined ? `height: ${node.height}px` : undefined,
      node?.style,
    ),
  );

  // Measure node dimensions and handle bounds
  $effect(() => {
    const el = nodeEl;
    if (!el || isHidden) return;
    const update = () => {
      store.updateNodeInternals(new Map([[id, { id, nodeElement: el }]]));
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
  });

  // Lifecycle: create WasmDrag once per draggable node element (never destroy mid-drag on reactive updates)
  $effect(() => {
    const el = nodeEl;
    if (!el || !isDraggable || isHidden) {
      return;
    }
    const instance = new WasmDrag(el, store.engine);
    dragInstance = instance;
    return () => {
      instance.destroy();
      if (dragInstance === instance) {
        dragInstance = null;
      }
    };
  });

  // Options sync: keep WasmDrag updated without tearing down active pointer listeners
  $effect(() => {
    const el = nodeEl;
    const instance = dragInstance;
    if (!el || !instance || !isDraggable || isHidden) {
      return;
    }
    instance.update({
      nodeId: id,
      noDragClassName: store.noDragClass,
      handleSelector: node?.dragHandle,
      isSelectable: isSelectable && store.selectNodesOnDrag,
      getPaneElement: () => store.paneNode,
      getMultiSelectionActive: () => store.multiSelectionActive,
      getAutoPanOnNodeDrag: () => store.autoPanOnNodeDrag,
      getAutoPanSpeed: () => store.autoPanSpeed,
      panBy: (delta) => {
        void store.panBy(delta);
        return true;
      },
      onNodeMouseDown: (nodeId) => {
        if (store.selectNodesOnDrag) {
          store.handleNodeSelection(nodeId, false, el);
        }
      },
      onChanges: (changes, dragItems, phase, event) => {
        if (changes.length > 0) {
          store.queueNodeChanges(changes as NodeChange[] as never);
        }
        const draggedNodes = dragItems
          .map((d) => store.nodeLookup.get(d.id)?.internals.userNode)
          .filter((n): n is NonNullable<typeof n> => Boolean(n));
        const primary = store.nodeLookup.get(id)?.internals.userNode;
        if (!primary) return;
        if (phase === 'start') {
          store.dragging = true;
          store.onnodedragstart?.({ targetNode: primary, nodes: draggedNodes, event });
        } else if (phase === 'drag') {
          store.onnodedrag?.({ targetNode: primary, nodes: draggedNodes, event });
        } else if (phase === 'stop') {
          store.dragging = false;
          store.onnodedragstop?.({ targetNode: primary, nodes: draggedNodes, event });
        }
      },
      onError: store.onflowerror,
    });
  });

  function handleClick(event: MouseEvent) {
    if (!node) return;
    if (isSelectable) {
      store.handleNodeSelection(id, false, nodeEl);
    }
    store.onnodeclick?.({ node, event });
  }

  function handleContextMenu(event: MouseEvent) {
    if (!node) return;
    store.onnodecontextmenu?.({ node, event });
  }

  function handlePointerEnter(event: PointerEvent) {
    if (!node) return;
    store.onnodepointerenter?.({ node, event });
  }

  function handlePointerMove(event: PointerEvent) {
    if (!node) return;
    store.onnodepointermove?.({ node, event });
  }

  function handlePointerLeave(event: PointerEvent) {
    if (!node) return;
    store.onnodepointerleave?.({ node, event });
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (!node || store.disableKeyboardA11y || event.target !== nodeEl) return;
    if (elementSelectionKeys.includes(event.key) && isSelectable) {
      const unselect = event.key === 'Escape';
      store.handleNodeSelection(id, unselect, nodeEl);
      return;
    }
    if (isDraggable && isSelected) {
      const factor = event.shiftKey ? 4 : 1;
      const dirs: Record<string, { x: number; y: number }> = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
      };
      const dir = dirs[event.key];
      if (dir) {
        event.preventDefault();
        store.moveSelectedNodes(dir, factor);
        store.ariaLiveMessage = store.ariaLabelConfig['node.a11yDescription.ariaLiveMessage']({
          direction: event.key.replace('Arrow', '').toLowerCase(),
          x: Math.round(absX + dir.x * factor),
          y: Math.round(absY + dir.y * factor),
        });
      }
    }
  }
</script>

{#if node && !isHidden}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={nodeEl}
    data-id={id}
    data-testid={`wf__node-${id}`}
    class={[
      'wasm-flow__node',
      `wasm-flow__node-${nodeType}`,
      {
        selected: isSelected,
        selectable: isSelectable,
        draggable: isDraggable,
        dragging: isDragging,
        parent: internalNode?.internals.isParent,
      },
      isDraggable ? store.noPanClass : undefined,
      node.class,
      node.className,
    ]}
    style={nodeStyle}
    tabindex={isFocusable ? 0 : undefined}
    role={node.ariaRole ?? (isFocusable ? 'group' : undefined)}
    aria-label={node.ariaLabel}
    aria-describedby={store.disableKeyboardA11y
      ? undefined
      : `wasm-flow__node-desc-${store.flowId}`}
    onclick={handleClick}
    oncontextmenu={handleContextMenu}
    onpointerenter={handlePointerEnter}
    onpointermove={handlePointerMove}
    onpointerleave={handlePointerLeave}
    onkeydown={handleKeyDown}
    {...node.domAttributes}
  >
    <NodeComponent
      id={node.id}
      data={node.data}
      type={nodeType}
      selected={isSelected}
      draggable={isDraggable}
      selectable={isSelectable}
      connectable={isConnectable}
      deletable={isDeletable}
      dragging={isDragging}
      {zIndex}
      width={node.measured?.width ?? node.width}
      height={node.measured?.height ?? node.height}
      parentId={node.parentId}
      sourcePosition={node.sourcePosition}
      targetPosition={node.targetPosition}
      dragHandle={node.dragHandle}
      positionAbsoluteX={absX}
      positionAbsoluteY={absY}
      {isConnectable}
    />
  </div>
{/if}

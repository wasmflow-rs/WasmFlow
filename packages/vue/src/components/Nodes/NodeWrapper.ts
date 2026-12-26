import { getDimensions, getHandleBounds, WasmDrag } from '@wasmflow-rs/system';
import { computed, defineComponent, h, onMounted, onUnmounted, provide, shallowRef, toRaw, watch, watchEffect } from 'vue';
import { useVueFlow, useVueFlowStore } from '../../composables';
import { NodeId, NodeRef } from '../../context';
import DefaultNode from './DefaultNode';
import GroupNode from './GroupNode';
import InputNode from './InputNode';
import OutputNode from './OutputNode';

const builtinNodeMap: Record<string, any> = {
  default: DefaultNode,
  input: InputNode,
  output: OutputNode,
  group: GroupNode,
};

const NodeWrapper = defineComponent({
  name: 'NodeWrapper',
  props: {
    id: { type: String, required: true },
  },
  setup(props) {
    const store = useVueFlowStore();
    const {
      engine,
      emits,
      panBy,
      emitNodeChanges,
      updateNodeMeasurements,
      addSelectedNodes,
      removeSelectedNodes,
      moveSelectedNodes,
    } = useVueFlow();

    const nodeEl = shallowRef<HTMLDivElement | null>(null);
    let drag: WasmDrag | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    provide(NodeId, props.id);
    provide(NodeRef, nodeEl);

    const internalNode = computed(() => store.nodeLookup.get(props.id));

    const measureNode = (force = false) => {
      const el = nodeEl.value;
      if (!el) {
        return;
      }
      const dims = getDimensions(el);
      const n = internalNode.value;
      const width = dims.width === 0 && dims.height === 0 ? (n?.measured?.width ?? n?.width ?? 0) : dims.width;
      const height = dims.width === 0 && dims.height === 0 ? (n?.measured?.height ?? n?.height ?? 0) : dims.height;
      const zoom = store.transform[2] || 1;
      const nodeBounds = el.getBoundingClientRect();
      updateNodeMeasurements([
        {
          id: props.id,
          width,
          height,
          handleBounds: {
            source: getHandleBounds('source', el, nodeBounds, zoom, props.id),
            target: getHandleBounds('target', el, nodeBounds, zoom, props.id),
          },
          force,
        },
      ]);
    };

    onMounted(() => {
      const el = nodeEl.value;
      if (!el) {
        return;
      }
      measureNode(false);

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => measureNode(false));
        resizeObserver.observe(el);
      }

      if (typeof MutationObserver !== 'undefined') {
        mutationObserver = new MutationObserver(() => measureNode(true));
        mutationObserver.observe(el, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['data-handlepos', 'data-handleid'],
        });
      }
    });

    watch(
      () => {
        const n = internalNode.value;
        return n ? `${n.type ?? 'default'}|${n.sourcePosition ?? ''}|${n.targetPosition ?? ''}` : '';
      },
      (curr, prev) => {
        if (prev && curr && curr !== prev) {
          measureNode(true);
        }
      },
    );

    const isDraggable = computed(() => {
      const n = internalNode.value;
      return n ? (n.draggable ?? store.nodesDraggable) : false;
    });
    const isSelectable = computed(() => {
      const n = internalNode.value;
      return n ? (n.selectable ?? store.elementsSelectable) : false;
    });

    const updateDragOptions = () => {
      if (!drag) return;
      const n = internalNode.value;
      const selectable = isSelectable.value;
      drag.update({
        nodeId: props.id,
        noDragClassName: store.noDragClassName,
        handleSelector: n?.dragHandle,
        isSelectable: selectable,
        getPaneElement: () => store.paneRef,
        getMultiSelectionActive: () => store.multiSelectionActive,
        getAutoPanOnNodeDrag: () => store.autoPanOnNodeDrag,
        getAutoPanSpeed: () => store.autoPanSpeed,
        panBy,
        onNodeMouseDown: (nid) => {
          if (store.selectNodesOnDrag && selectable) {
            const current = store.nodeLookup.get(nid);
            if (!current?.selected) {
              addSelectedNodes([nid]);
            }
          }
        },
        onChanges: (changes, _dragItems, phase, event) => {
          if (changes.length) {
            emitNodeChanges(changes as any);
          }
          const userNode = store.nodes.find((item) => item.id === props.id);
          if (!userNode) {
            return;
          }
          const currentSelected = store.nodes.filter((item) => item.selected || item.id === props.id);
          if (phase === 'start') {
            emits.nodeDragStart.trigger({ event, node: userNode, nodes: currentSelected });
          } else if (phase === 'drag') {
            emits.nodeDrag.trigger({ event, node: userNode, nodes: currentSelected });
          } else {
            emits.nodeDragStop.trigger({ event, node: userNode, nodes: currentSelected });
          }
        },
        onError: (errId, message) => emits.error.trigger(new Error(`[${errId}] ${message}`) as any),
      });
    };

    watch(
      [nodeEl, isDraggable, () => props.id],
      ([el, draggable], _prev, onCleanup) => {
        if (!el || !draggable) {
          return;
        }
        drag = new WasmDrag(el, toRaw(engine));
        updateDragOptions();
        onCleanup(() => {
          drag?.destroy();
          drag = null;
        });
      },
      { immediate: true },
    );

    watchEffect(() => {
      void internalNode.value?.dragHandle;
      void store.noDragClassName;
      void isSelectable.value;
      updateDragOptions();
    });

    onUnmounted(() => {
      resizeObserver?.disconnect();
      mutationObserver?.disconnect();
      drag?.destroy();
      drag = null;
    });

    return () => {
      const n = internalNode.value;
      if (!n || n.hidden) {
        return null;
      }

      const typeName = n.type ?? 'default';
      const NodeComp = store.nodeTypes[typeName] ?? builtinNodeMap[typeName] ?? DefaultNode;
      const draggable = n.draggable ?? store.nodesDraggable;
      const selectable = n.selectable ?? store.elementsSelectable;
      const connectable = n.connectable ?? store.nodesConnectable;
      const deletable = n.deletable ?? true;
      const focusable = store.nodesFocusable;
      const resolvedStyle = typeof n.style === 'function' ? n.style(n.internals.userNode) : n.style;
      const extraClass = typeof n.class === 'string' ? n.class : n.className;
      const posAbs = n.internals.positionAbsolute;

      const onClick = (event: MouseEvent) => {
        if (selectable) {
          if (n.selected && store.multiSelectionActive) {
            removeSelectedNodes([n.id]);
            nodeEl.value?.blur();
          } else {
            addSelectedNodes([n.id]);
          }
        }
        emits.nodeClick.trigger({ event, node: n.internals.userNode });
      };

      const onDblClick = (event: MouseEvent) => {
        emits.nodeDoubleClick.trigger({ event, node: n.internals.userNode });
      };

      const onMouseEnter = (event: MouseEvent) => {
        emits.nodeMouseEnter.trigger({ event, node: n.internals.userNode });
      };

      const onMouseMove = (event: MouseEvent) => {
        emits.nodeMouseMove.trigger({ event, node: n.internals.userNode });
      };

      const onMouseLeave = (event: MouseEvent) => {
        emits.nodeMouseLeave.trigger({ event, node: n.internals.userNode });
      };

      const onContextMenu = (event: MouseEvent) => {
        emits.nodeContextMenu.trigger({ event, node: n.internals.userNode });
      };

      const onKeyDown = (event: KeyboardEvent) => {
        if (store.disableKeyboardA11y) {
          return;
        }
        if (event.key === 'Enter' || event.key === ' ') {
          if (selectable) {
            event.preventDefault();
            addSelectedNodes([n.id]);
          }
          return;
        }
        if (event.key === 'Escape') {
          removeSelectedNodes([n.id]);
          return;
        }
        const step = event.shiftKey ? 10 : 1;
        let dx = 0;
        let dy = 0;
        if (event.key === 'ArrowUp') dy = -step;
        else if (event.key === 'ArrowDown') dy = step;
        else if (event.key === 'ArrowLeft') dx = -step;
        else if (event.key === 'ArrowRight') dx = step;
        if (dx !== 0 || dy !== 0) {
          event.preventDefault();
          moveSelectedNodes(dx, dy);
          store.ariaLiveMessage = store.ariaLabelConfig['node.a11yDescription.ariaLiveMessage']({
            direction: event.key.replace('Arrow', '').toLowerCase(),
            x: posAbs.x + dx,
            y: posAbs.y + dy,
          });
        }
      };

      return h(
        'div',
        {
          ref: nodeEl,
          'data-id': n.id,
          'data-testid': `wasm-flow__node-${n.id}`,
          tabindex: focusable ? 0 : undefined,
          role: 'group',
          'aria-roledescription': 'node',
          'aria-label': n.ariaLabel,
          'aria-describedby': `wasm-flow__node-desc-${store.id}`,
          class: [
            'wasm-flow__node',
            `wasm-flow__node-${typeName}`,
            store.noPanClassName,
            {
              selected: n.selected,
              selectable,
              draggable,
              dragging: n.dragging,
              parent: n.internals.isParent,
            },
            n.class && typeof n.class !== 'string' ? n.class : undefined,
            extraClass,
          ],
          style: {
            zIndex: n.internals.z,
            transform: `translate(${posAbs.x}px, ${posAbs.y}px)`,
            width: n.width !== undefined ? `${n.width}px` : undefined,
            height: n.height !== undefined ? `${n.height}px` : undefined,
            ...resolvedStyle,
          },
          onClick,
          onDblclick: onDblClick,
          onMouseenter: onMouseEnter,
          onMousemove: onMouseMove,
          onMouseleave: onMouseLeave,
          onContextmenu: onContextMenu,
          onKeydown: onKeyDown,
        },
        [
          h(NodeComp, {
            id: n.id,
            type: typeName,
            data: n.data,
            selected: Boolean(n.selected),
            draggable,
            selectable,
            deletable,
            isConnectable: connectable,
            positionAbsoluteX: posAbs.x,
            positionAbsoluteY: posAbs.y,
            zIndex: n.internals.z,
            dragging: Boolean(n.dragging),
            sourcePosition: n.sourcePosition,
            targetPosition: n.targetPosition,
            dragHandle: n.dragHandle,
            parentId: n.parentId,
            width: n.measured?.width ?? n.width,
            height: n.measured?.height ?? n.height,
          }),
        ],
      );
    };
  },
});

export default NodeWrapper;

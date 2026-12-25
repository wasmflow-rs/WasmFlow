import {
  memo,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  getDimensions,
  getHandleBounds,
  WasmDrag,
  type NodeChange,
  type NodeDragItem,
} from '@wasmflow/system';
import { NodeIdContext, useStoreApi } from '../contexts';
import { useMoveSelectedNodes, useNodesStore, useOptionsStore } from '../hooks';
import type { Node } from '../types';

function NodeWrapperComponent({ id }: { id: string }) {
  const store = useStoreApi();
  const nodeRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<WasmDrag | null>(null);

  const internalNode = useNodesStore((s) => s.nodeLookup.get(id));
  const nodeTypes = useOptionsStore((s) => s.nodeTypes);
  const rfId = useOptionsStore((s) => s.rfId);
  const nodesDraggable = useOptionsStore((s) => s.nodesDraggable);
  const nodesConnectable = useOptionsStore((s) => s.nodesConnectable);
  const nodesFocusable = useOptionsStore((s) => s.nodesFocusable);
  const elementsSelectable = useOptionsStore((s) => s.elementsSelectable);
  const disableKeyboardA11y = useOptionsStore((s) => s.disableKeyboardA11y);
  const noDragClassName = useOptionsStore((s) => s.noDragClassName);
  const moveSelectedNodes = useMoveSelectedNodes();

  const measureNode = (force = false) => {
    const el = nodeRef.current;
    if (!el) {
      return;
    }
    const dims = getDimensions(el);
    const zoom = store.viewportStore.getState().transform[2] || 1;
    const nodeBounds = el.getBoundingClientRect();
    store.updateNodeMeasurements([
      {
        id,
        width: dims.width,
        height: dims.height,
        handleBounds: {
          source: getHandleBounds('source', el, nodeBounds, zoom, id),
          target: getHandleBounds('target', el, nodeBounds, zoom, id),
        },
        force,
      },
    ]);
  };

  useEffect(() => {
    const el = nodeRef.current;
    if (!el) {
      return;
    }
    measureNode(true);
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    const ro = new ResizeObserver(() => measureNode(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [id, internalNode?.type]);

  useEffect(() => {
    const el = nodeRef.current;
    if (!el) {
      return;
    }
    const isDraggable = internalNode?.draggable ?? nodesDraggable;
    if (!isDraggable) {
      dragRef.current?.destroy();
      dragRef.current = null;
      return;
    }
    if (!dragRef.current) {
      dragRef.current = new WasmDrag(el, store.engine);
    }
    dragRef.current.update({
      nodeId: id,
      noDragClassName,
      handleSelector: internalNode?.dragHandle,
      isSelectable: internalNode?.selectable ?? elementsSelectable,
      getPaneElement: () => store.optionsStore.getState().paneNode,
      getMultiSelectionActive: () => store.selectionStore.getState().multiSelectionActive,
      getAutoPanOnNodeDrag: () => store.optionsStore.getState().autoPanOnNodeDrag,
      getAutoPanSpeed: () => store.optionsStore.getState().autoPanSpeed,
      panBy: (delta) => store.optionsStore.getState().panZoom?.panBy(delta.x, delta.y) ?? false,
      onNodeMouseDown: (nid) => {
        const current = store.nodesStore.getState().nodeLookup.get(nid);
        if (current && !current.selected && store.optionsStore.getState().selectNodesOnDrag) {
          store.addSelectedNodes([nid]);
        }
      },
      onChanges: (changes: NodeChange[], dragItems: NodeDragItem[], phase, event) => {
        if (changes.length) {
          store.emitNodeChanges(changes);
        }
        const opts = store.optionsStore.getState();
        const userNodes = dragItems
          .map((item) => store.nodesStore.getState().nodes.find((n) => n.id === item.id))
          .filter((n): n is Node => Boolean(n));
        const primary = userNodes.find((n) => n.id === id) ?? userNodes[0];
        if (!primary) {
          return;
        }
        if (phase === 'start') {
          opts.onNodeDragStart?.(event, primary, userNodes);
        } else if (phase === 'drag') {
          opts.onNodeDrag?.(event, primary, userNodes);
        } else {
          opts.onNodeDragStop?.(event, primary, userNodes);
        }
      },
      onError: (errId, msg) => store.optionsStore.getState().onError?.(errId, msg),
    });
  }, [
    id,
    internalNode?.draggable,
    internalNode?.dragHandle,
    internalNode?.selectable,
    nodesDraggable,
    elementsSelectable,
    noDragClassName,
    store,
  ]);

  useEffect(() => {
    return () => {
      dragRef.current?.destroy();
      dragRef.current = null;
    };
  }, []);

  if (!internalNode || internalNode.hidden) {
    return null;
  }

  const userNode = store.nodesStore.getState().nodes.find((n) => n.id === id) ?? (internalNode as unknown as Node);
  const type = internalNode.type ?? 'default';
  const NodeComponent = nodeTypes[type] ?? nodeTypes.default;
  const isSelectable = internalNode.selectable ?? elementsSelectable;
  const isDraggable = internalNode.draggable ?? nodesDraggable;
  const isConnectable = internalNode.connectable ?? nodesConnectable;
  const isDeletable = internalNode.deletable ?? true;
  const isFocusable = nodesFocusable && isSelectable;
  const pos = internalNode.internals.positionAbsolute;

  const onClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (isSelectable) {
      store.addSelectedNodes([id]);
    }
    store.optionsStore.getState().onNodeClick?.(event, userNode);
  };

  const onDoubleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeDoubleClick?.(event, userNode);
  };

  const onMouseEnter = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeMouseEnter?.(event, userNode);
  };

  const onMouseLeave = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeMouseLeave?.(event, userNode);
  };

  const onContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeContextMenu?.(event, userNode);
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (disableKeyboardA11y || event.target !== nodeRef.current) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isSelectable) {
        store.addSelectedNodes([id]);
      }
      return;
    }
    if (event.key === 'Escape') {
      store.unselectNodesAndEdges();
      nodeRef.current?.blur();
      return;
    }
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      if (isDeletable) {
        void store.deleteElements({ nodes: [{ id }] });
      }
      return;
    }
    if (
      internalNode.selected &&
      (event.key === 'ArrowUp' ||
        event.key === 'ArrowDown' ||
        event.key === 'ArrowLeft' ||
        event.key === 'ArrowRight')
    ) {
      event.preventDefault();
      const factor = event.shiftKey ? 4 : 1;
      const dir =
        event.key === 'ArrowUp'
          ? { x: 0, y: -1 }
          : event.key === 'ArrowDown'
            ? { x: 0, y: 1 }
            : event.key === 'ArrowLeft'
              ? { x: -1, y: 0 }
              : { x: 1, y: 0 };
      moveSelectedNodes({ direction: dir, factor });
    }
  };

  const className = [
    'wasm-flow__node',
    `wasm-flow__node-${type}`,
    'nopan',
    isSelectable ? 'selectable' : '',
    isDraggable ? 'draggable' : '',
    internalNode.selected ? 'selected' : '',
    internalNode.dragging ? 'dragging' : '',
    internalNode.internals.isParent ? 'parent' : '',
    internalNode.className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      ref={nodeRef}
      data-id={id}
      data-testid={`wf__node-${id}`}
      className={className}
      style={{
        zIndex: internalNode.internals.z,
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        width: internalNode.width,
        height: internalNode.height,
        ...internalNode.style,
      }}
      tabIndex={isFocusable && !disableKeyboardA11y ? 0 : undefined}
      role={isFocusable ? 'group' : undefined}
      aria-roledescription="node"
      aria-label={internalNode.ariaLabel}
      aria-describedby={disableKeyboardA11y ? undefined : `wasm-flow__node-desc-${rfId}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      onContextMenu={onContextMenu}
      onKeyDown={onKeyDown}
    >
      <NodeIdContext.Provider value={id}>
        {NodeComponent ? (
          <NodeComponent
            id={id}
            data={internalNode.data}
            type={type}
            selected={Boolean(internalNode.selected)}
            isConnectable={isConnectable}
            dragging={Boolean(internalNode.dragging)}
            draggable={isDraggable}
            selectable={isSelectable}
            deletable={isDeletable}
            zIndex={internalNode.internals.z}
            positionAbsoluteX={pos.x}
            positionAbsoluteY={pos.y}
            sourcePosition={internalNode.sourcePosition}
            targetPosition={internalNode.targetPosition}
            width={internalNode.measured.width ?? internalNode.width}
            height={internalNode.measured.height ?? internalNode.height}
            dragHandle={internalNode.dragHandle}
            parentId={internalNode.parentId}
          />
        ) : null}
      </NodeIdContext.Provider>
    </div>
  );
}

export const NodeWrapper = memo(NodeWrapperComponent);

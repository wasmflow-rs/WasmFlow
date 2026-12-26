import {
  memo,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import {
  errorMessages,
  getNodeDimensions,
  isInputDOMNode,
  nodeHasDimensions,
  WasmDrag,
  type NodeChange,
  type NodeDragItem,
  type Rect,
} from '@wasmflow-rs/system';
import { NodeIdContext, useStoreApi } from '../contexts';
import {
  useInternalNode,
  useMoveSelectedNodes,
  useNodeObserver,
  useOptionsStore,
} from '../hooks';
import { getNodeInlineStyleDimensions } from '../utils/general';
import type { Node } from '../types';

function NodeWrapperComponent({
  id,
  resizeObserver,
}: {
  id: string;
  resizeObserver: ResizeObserver | null;
}) {
  const store = useStoreApi();
  const dragRef = useRef<WasmDrag | null>(null);

  const internalNode = useInternalNode(id);
  const nodeTypes = useOptionsStore((s) => s.nodeTypes);
  const rfId = useOptionsStore((s) => s.rfId);
  const nodesDraggable = useOptionsStore((s) => s.nodesDraggable);
  const nodesConnectable = useOptionsStore((s) => s.nodesConnectable);
  const nodesFocusable = useOptionsStore((s) => s.nodesFocusable);
  const elementsSelectable = useOptionsStore((s) => s.elementsSelectable);
  const disableKeyboardA11y = useOptionsStore((s) => s.disableKeyboardA11y);
  const noDragClassName = useOptionsStore((s) => s.noDragClassName);
  const noPanClassName = useOptionsStore((s) => s.noPanClassName);
  const moveSelectedNodes = useMoveSelectedNodes();

  let nodeType = internalNode?.type || 'default';
  let NodeComponent = nodeTypes[nodeType];
  if (internalNode && NodeComponent === undefined) {
    store.optionsStore.getState().onError?.('003', errorMessages.error003(nodeType));
    nodeType = 'default';
    NodeComponent = nodeTypes.default;
  }

  const hasDimensions = internalNode ? nodeHasDimensions(internalNode) : false;

  const fallbackNode =
    internalNode ??
    ({
      id,
      position: { x: 0, y: 0 },
      data: {},
      type: nodeType,
      measured: {},
      internals: { positionAbsolute: { x: 0, y: 0 }, z: 0, isParent: false },
    } as NonNullable<typeof internalNode>);

  const nodeRef = useNodeObserver({
    node: fallbackNode,
    nodeType,
    hasDimensions,
    resizeObserver,
  });

  useEffect(() => {
    const el = nodeRef.current;
    if (!el || !internalNode) {
      return;
    }
    const isDraggable = internalNode.draggable ?? nodesDraggable;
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
      handleSelector: internalNode.dragHandle,
      isSelectable: internalNode.selectable ?? elementsSelectable,
      getPaneElement: () => store.optionsStore.getState().paneNode,
      getMultiSelectionActive: () => store.selectionStore.getState().multiSelectionActive,
      getAutoPanOnNodeDrag: () => store.optionsStore.getState().autoPanOnNodeDrag,
      getAutoPanSpeed: () => store.optionsStore.getState().autoPanSpeed,
      panBy: (delta) => store.optionsStore.getState().panZoom?.panBy(delta.x, delta.y) ?? false,
      onChanges: (changes: NodeChange[], dragItems: NodeDragItem[], phase, event) => {
        if (phase === 'start') {
          const current = store.nodesStore.getState().nodeLookup.get(id);
          if (current && !current.selected && store.optionsStore.getState().selectNodesOnDrag) {
            store.addSelectedNodes([id]);
          }
        }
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
    nodeRef,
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

  const userNode =
    internalNode.internals.userNode ??
    store.nodesStore.getState().nodes.find((n) => n.id === id) ??
    (internalNode as unknown as Node);
  const isSelectable = internalNode.selectable ?? elementsSelectable;
  const isDraggable = internalNode.draggable ?? nodesDraggable;
  const isConnectable = internalNode.connectable ?? nodesConnectable;
  const isDeletable = internalNode.deletable ?? true;
  const isFocusable = internalNode.focusable ?? (nodesFocusable && isSelectable);
  const pos = internalNode.internals.positionAbsolute;
  const nodeDimensions = getNodeDimensions(internalNode);
  const inlineDimensions = getNodeInlineStyleDimensions(internalNode);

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

  const onMouseMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeMouseMove?.(event, userNode);
  };

  const onMouseLeave = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeMouseLeave?.(event, userNode);
  };

  const onContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    store.optionsStore.getState().onNodeContextMenu?.(event, userNode);
  };

  const onFocus = () => {
    const el = nodeRef.current;
    if (disableKeyboardA11y || !el) {
      return;
    }
    try {
      if (!el.matches(':focus-visible')) {
        return;
      }
    } catch {
      // ignore if selector unsupported
    }
    const opts = store.optionsStore.getState();
    if (!opts.autoPanOnNodeFocus || !opts.panZoom) {
      return;
    }
    const { width, height, transform } = store.viewportStore.getState();
    const query: Rect = { x: 0, y: 0, width, height };
    const inside = store.engine.getNodesInside(query, true, true) as string[];
    if (!inside.includes(id)) {
      const target = store.engine.computeSetCenter(
        pos.x + nodeDimensions.width / 2,
        pos.y + nodeDimensions.height / 2,
        transform[2],
      ) as { x: number; y: number; zoom: number };
      void opts.panZoom.setViewport(target);
    }
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (
      disableKeyboardA11y ||
      isInputDOMNode(event.nativeEvent) ||
      event.target !== nodeRef.current
    ) {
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
    `wasm-flow__node-${nodeType}`,
    isDraggable ? noPanClassName : '',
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
      {...userNode.domAttributes}
      ref={nodeRef}
      data-id={id}
      data-testid={`wf__node-${id}`}
      className={className}
      style={{
        zIndex: internalNode.internals.z,
        transform: `translate(${pos.x}px, ${pos.y}px)`,
        ...internalNode.style,
        ...inlineDimensions,
      }}
      tabIndex={isFocusable && !disableKeyboardA11y ? 0 : undefined}
      role={userNode.ariaRole ?? (isFocusable ? 'group' : undefined)}
      aria-roledescription="node"
      aria-label={internalNode.ariaLabel}
      aria-describedby={disableKeyboardA11y ? undefined : `wasm-flow__node-desc-${rfId}`}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      onMouseEnter={onMouseEnter}
      onMouseMove={onMouseMove}
      onMouseLeave={onMouseLeave}
      onContextMenu={onContextMenu}
      onKeyDown={isFocusable ? onKeyDown : undefined}
      onFocus={isFocusable ? onFocus : undefined}
    >
      <NodeIdContext.Provider value={id}>
        {NodeComponent ? (
          <NodeComponent
            id={id}
            data={internalNode.data}
            type={nodeType}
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

import {
  memo,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  errorMessages,
  getMarkerId,
  startHandleConnection,
  type Connection,
  type HandleType,
} from '@wasmflow-rs/system';
import { EdgeAnchor } from './Edges';
import { useStoreApi } from '../contexts';
import { useEdgesStore, useOptionsStore } from '../hooks/storeHooks';
import type { Edge } from '../types';

function EdgeWrapperComponent({ id }: { id: string }) {
  const store = useStoreApi();
  const [updating, setUpdating] = useState(false);
  const [updateHover, setUpdateHover] = useState(false);

  const rawEdge = useEdgesStore((s) => s.edgeLookup.get(id));
  const geom = useEdgesStore((s) => s.edgeGeometries.get(id));
  const edgeTypes = useOptionsStore((s) => s.edgeTypes);
  const defaultEdgeOptions = useOptionsStore((s) => s.defaultEdgeOptions);
  const rfId = useOptionsStore((s) => s.rfId);
  const elementsSelectable = useOptionsStore((s) => s.elementsSelectable);
  const edgesFocusable = useOptionsStore((s) => s.edgesFocusable);
  const edgesReconnectable = useOptionsStore((s) => s.edgesReconnectable);
  const reconnectRadius = useOptionsStore((s) => s.reconnectRadius);
  const disableKeyboardA11y = useOptionsStore((s) => s.disableKeyboardA11y);
  const defaultMarkerColor = useOptionsStore((s) => s.defaultMarkerColor);
  const noPanClassName = useOptionsStore((s) => s.noPanClassName);

  if (!rawEdge || rawEdge.hidden || !geom) {
    return null;
  }

  const edge: Edge = defaultEdgeOptions ? { ...defaultEdgeOptions, ...rawEdge } : rawEdge;

  let type = edge.type ?? 'default';
  let EdgeComponent = edgeTypes[type];
  if (EdgeComponent === undefined) {
    store.optionsStore.getState().onError?.('011', errorMessages.error011(type));
    type = 'default';
    EdgeComponent = edgeTypes.default;
  }

  const isSelectable = edge.selectable ?? elementsSelectable;
  const isFocusable = edge.focusable ?? (edgesFocusable && isSelectable);
  const isDeletable = edge.deletable ?? true;
  const reconnectMode =
    edge.reconnectable ??
    (edgesReconnectable && Boolean(store.optionsStore.getState().onReconnect));

  const markerStartId = edge.markerStart ? getMarkerId(edge.markerStart, rfId) : undefined;
  const markerEndId = edge.markerEnd ? getMarkerId(edge.markerEnd, rfId) : undefined;
  const markerStart = markerStartId ? `url('#${markerStartId}')` : undefined;
  const markerEnd = markerEndId ? `url('#${markerEndId}')` : undefined;

  const startReconnect = (
    event: ReactPointerEvent<SVGCircleElement>,
    oppositeHandle: { nodeId: string; id: string | null; type: HandleType },
    edgeHandleType: HandleType,
  ) => {
    const isTouchOrPen = event.pointerType === 'touch' || event.pointerType === 'pen';
    if (!isTouchOrPen && event.button !== 0) {
      return;
    }
    const opts = store.optionsStore.getState();
    event.stopPropagation();

    startHandleConnection({
      engine: store.engine,
      event: event.nativeEvent,
      nodeId: oppositeHandle.nodeId,
      handleId: oppositeHandle.id,
      handleType: oppositeHandle.type,
      domNode: opts.domNode,
      flowId: opts.rfId,
      lib: 'wasm',
      connectionRadius: opts.connectionRadius,
      dragThreshold: opts.connectionDragThreshold,
      autoPanOnConnect: opts.autoPanOnConnect,
      autoPanSpeed: opts.autoPanSpeed,
      panBy: (delta) => opts.panZoom?.panBy(delta.x, delta.y) ?? false,
      isValidConnection: (conn) => opts.isValidConnection?.(conn) ?? true,
      updateConnection: store.updateConnection,
      cancelConnection: store.cancelConnection,
      onConnectStart: (e, params) => {
        setUpdating(true);
        opts.onReconnectStart?.(e, edge, edgeHandleType);
        opts.onConnectStart?.(e, params);
      },
      onConnect: (conn: Connection) => opts.onReconnect?.(edge, conn),
      onConnectEnd: opts.onConnectEnd,
      onReconnectEnd: (e, state) => {
        setUpdating(false);
        opts.onReconnectEnd?.(e, edge, edgeHandleType, state);
      },
      handleDomNode: event.currentTarget,
    });
  };

  const onClick = (event: ReactMouseEvent<SVGGElement>) => {
    if (isSelectable) {
      const multi = store.selectionStore.getState().multiSelectionActive;
      if (edge.selected && multi) {
        store.unselectNodesAndEdges({ nodes: [], edges: [edge] });
      } else {
        store.addSelectedEdges([id]);
      }
    }
    store.optionsStore.getState().onEdgeClick?.(event, edge);
  };

  const onDoubleClick = (event: ReactMouseEvent<SVGGElement>) => {
    store.optionsStore.getState().onEdgeDoubleClick?.(event, edge);
  };

  const onMouseEnter = (event: ReactMouseEvent<SVGGElement>) => {
    store.optionsStore.getState().onEdgeMouseEnter?.(event, edge);
  };

  const onMouseMove = (event: ReactMouseEvent<SVGGElement>) => {
    store.optionsStore.getState().onEdgeMouseMove?.(event, edge);
  };

  const onMouseLeave = (event: ReactMouseEvent<SVGGElement>) => {
    store.optionsStore.getState().onEdgeMouseLeave?.(event, edge);
  };

  const onContextMenu = (event: ReactMouseEvent<SVGGElement>) => {
    store.optionsStore.getState().onEdgeContextMenu?.(event, edge);
  };

  const onKeyDown = (event: ReactKeyboardEvent<SVGGElement>) => {
    if (disableKeyboardA11y) {
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isSelectable) {
        store.addSelectedEdges([id]);
      }
    } else if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();
      if (isDeletable) {
        void store.deleteElements({ edges: [{ id }] });
      }
    } else if (event.key === 'Escape') {
      store.unselectNodesAndEdges();
    }
  };

  const showSourceAnchor = reconnectMode === true || reconnectMode === 'source';
  const showTargetAnchor = reconnectMode === true || reconnectMode === 'target';

  const groupClass = [
    'wasm-flow__edge',
    `wasm-flow__edge-${type}`,
    noPanClassName,
    isSelectable ? 'selectable' : '',
    edge.selected ? 'selected' : '',
    edge.animated ? 'animated' : '',
    updating || updateHover ? 'updating' : '',
    edge.className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <svg style={{ zIndex: geom.zIndex }}>
      <g
        {...edge.domAttributes}
        data-id={id}
        data-testid={`wf__edge-${id}`}
        className={groupClass}
        tabIndex={isFocusable && !disableKeyboardA11y ? 0 : undefined}
        role={edge.ariaRole ?? (isFocusable ? 'group' : 'img')}
        aria-roledescription="edge"
        aria-label={
          (edge.ariaLabel as unknown) === null
            ? undefined
            : (edge.ariaLabel ?? `Edge from ${edge.source} to ${edge.target}`)
        }
        aria-describedby={disableKeyboardA11y || !isFocusable ? undefined : `wasm-flow__edge-desc-${rfId}`}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        onMouseEnter={onMouseEnter}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        onContextMenu={onContextMenu}
        onKeyDown={isFocusable ? onKeyDown : undefined}
        style={defaultMarkerColor ? ({ '--xy-edge-stroke': defaultMarkerColor } as any) : undefined}
      >
        {EdgeComponent ? (
          <EdgeComponent
            id={id}
            source={edge.source}
            target={edge.target}
            sourceX={geom.position.sourceX}
            sourceY={geom.position.sourceY}
            targetX={geom.position.targetX}
            targetY={geom.position.targetY}
            sourcePosition={geom.position.sourcePosition}
            targetPosition={geom.position.targetPosition}
            sourceHandleId={edge.sourceHandle}
            targetHandleId={edge.targetHandle}
            data={edge.data}
            type={type}
            selected={edge.selected}
            animated={edge.animated}
            selectable={isSelectable}
            deletable={isDeletable}
            label={edge.label}
            labelStyle={edge.labelStyle}
            labelShowBg={edge.labelShowBg}
            labelBgStyle={edge.labelBgStyle}
            labelBgPadding={edge.labelBgPadding}
            labelBgBorderRadius={edge.labelBgBorderRadius}
            style={edge.style}
            markerStart={markerStart}
            markerEnd={markerEnd}
            interactionWidth={edge.interactionWidth}
            pathOptions={edge.pathOptions}
          />
        ) : null}
        {showSourceAnchor && (
          <EdgeAnchor
            position={geom.position.sourcePosition}
            centerX={geom.position.sourceX}
            centerY={geom.position.sourceY}
            radius={reconnectRadius}
            type="source"
            onPointerDown={(e) =>
              startReconnect(
                e,
                { nodeId: edge.target, id: edge.targetHandle ?? null, type: 'target' },
                'source',
              )
            }
            onMouseEnter={() => setUpdateHover(true)}
            onMouseLeave={() => setUpdateHover(false)}
          />
        )}
        {showTargetAnchor && (
          <EdgeAnchor
            position={geom.position.targetPosition}
            centerX={geom.position.targetX}
            centerY={geom.position.targetY}
            radius={reconnectRadius}
            type="target"
            onPointerDown={(e) =>
              startReconnect(
                e,
                { nodeId: edge.source, id: edge.sourceHandle ?? null, type: 'source' },
                'target',
              )
            }
            onMouseEnter={() => setUpdateHover(true)}
            onMouseLeave={() => setUpdateHover(false)}
          />
        )}
      </g>
    </svg>
  );
}

export const EdgeWrapper = memo(EdgeWrapperComponent);

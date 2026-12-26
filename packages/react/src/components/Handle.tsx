import {
  memo,
  type ForwardedRef,
  type HTMLAttributes,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type TouchEvent as ReactTouchEvent,
} from 'react';
import {
  ConnectionMode,
  errorMessages,
  isClickAfterConnectionDrag,
  Position,
  startHandleConnection,
  type Connection,
  type HandleType,
} from '@wasmflow-rs/system';
import { useNodeId, useStoreApi } from '../contexts';
import { useHandleConfig } from '../contexts/HandleConfigContext';
import { useConnectionStateForHandle, useOptionsStore } from '../hooks';
import { addEdge } from '../utils/edges';
import { fixedForwardRef } from '../utils/general';
import type { Edge } from '../types';

export type HandleProps = Omit<HTMLAttributes<HTMLDivElement>, 'id'> & {
  type: HandleType;
  position: Position;
  id?: string | null;
  isConnectable?: boolean;
  isConnectableStart?: boolean;
  isConnectableEnd?: boolean;
  isValidConnection?: (connection: Connection) => boolean;
  onConnect?: (connection: Connection) => void;
};

function HandleComponent(
  {
    type = 'source',
    position = Position.Top,
    id = null,
    isConnectable = true,
    isConnectableStart = true,
    isConnectableEnd = true,
    isValidConnection,
    onConnect,
    className,
    style,
    onMouseDown,
    onTouchStart,
    onPointerDown: onPointerDownProp,
    onClick: onClickProp,
    children,
    ...rest
  }: HandleProps,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const handleId = id ?? null;
  const nodeId = useNodeId();
  const store = useStoreApi();
  const { connectOnClick, noPanClassName, rfId, connectionMode } = useHandleConfig();
  const ariaLabel = useOptionsStore((s) => s.ariaLabelConfig['handle.ariaLabel']);

  if (!nodeId) {
    store.optionsStore.getState().onError?.('010', errorMessages.error010());
  }

  const { connection, clickStartHandle } = useConnectionStateForHandle({
    nodeId: nodeId ?? '',
    type,
    id: handleId,
  });

  const isTarget = type === 'target';
  const connectingFrom =
    connection.inProgress &&
    connection.fromHandle.nodeId === nodeId &&
    connection.fromHandle.type === type &&
    (connection.fromHandle.id ?? null) === handleId;
  const connectingTo =
    connection.inProgress &&
    connection.toHandle?.nodeId === nodeId &&
    connection.toHandle?.type === type &&
    (connection.toHandle?.id ?? null) === handleId;
  const clickConnecting =
    clickStartHandle !== null &&
    clickStartHandle.nodeId === nodeId &&
    clickStartHandle.type === type &&
    clickStartHandle.id === handleId;
  const isPossibleEndHandle =
    !connection.inProgress ||
    (connectionMode === ConnectionMode.Strict
      ? connection.fromHandle.type !== type
      : nodeId !== connection.fromHandle.nodeId || handleId !== connection.fromHandle.id);

  const onConnectExtended = (params: Connection) => {
    const opts = store.optionsStore.getState();
    const edgeParams = {
      ...opts.defaultEdgeOptions,
      ...params,
    };
    if (opts.hasDefaultEdges) {
      const edges = store.edgesStore.getState().edges;
      opts.setEdges(
        addEdge(edgeParams as Edge, edges, { onError: opts.onError }) as Edge[],
      );
    }
    opts.onConnect?.(edgeParams);
    onConnect?.(edgeParams);
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    onPointerDownProp?.(event);
    const isTouchOrPen = event.pointerType === 'touch' || event.pointerType === 'pen';
    if (
      !nodeId ||
      (!isTouchOrPen && event.button !== 0) ||
      !isConnectable ||
      !isConnectableStart
    ) {
      return;
    }
    const opts = store.optionsStore.getState();
    event.stopPropagation();

    startHandleConnection({
      engine: store.engine,
      event: event.nativeEvent,
      nodeId,
      handleId,
      handleType: type,
      domNode: opts.domNode,
      flowId: opts.rfId,
      lib: 'wasm',
      connectionRadius: opts.connectionRadius,
      dragThreshold: opts.connectionDragThreshold,
      autoPanOnConnect: opts.autoPanOnConnect,
      autoPanSpeed: opts.autoPanSpeed,
      panBy: (delta) => opts.panZoom?.panBy(delta.x, delta.y) ?? false,
      isValidConnection: (conn) =>
        (isValidConnection ? isValidConnection(conn) : true) &&
        (opts.isValidConnection ? opts.isValidConnection(conn) : true),
      updateConnection: store.updateConnection,
      cancelConnection: store.cancelConnection,
      onConnectStart: opts.onConnectStart,
      onConnect: onConnectExtended,
      onConnectEnd: opts.onConnectEnd,
      handleDomNode: event.currentTarget,
    });
  };

  const handleTouchStart = (event: ReactTouchEvent<HTMLDivElement>) => {
    onTouchStart?.(event);
    if (!nodeId || !isConnectable || !isConnectableStart || event.touches.length !== 1) {
      return;
    }
    const opts = store.optionsStore.getState();
    event.stopPropagation();

    startHandleConnection({
      engine: store.engine,
      event: event.nativeEvent,
      nodeId,
      handleId,
      handleType: type,
      domNode: opts.domNode,
      flowId: opts.rfId,
      lib: 'wasm',
      connectionRadius: opts.connectionRadius,
      dragThreshold: opts.connectionDragThreshold,
      autoPanOnConnect: opts.autoPanOnConnect,
      autoPanSpeed: opts.autoPanSpeed,
      panBy: (delta) => opts.panZoom?.panBy(delta.x, delta.y) ?? false,
      isValidConnection: (conn) =>
        (isValidConnection ? isValidConnection(conn) : true) &&
        (opts.isValidConnection ? opts.isValidConnection(conn) : true),
      updateConnection: store.updateConnection,
      cancelConnection: store.cancelConnection,
      onConnectStart: opts.onConnectStart,
      onConnect: onConnectExtended,
      onConnectEnd: opts.onConnectEnd,
      handleDomNode: event.currentTarget,
    });
  };

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    onMouseDown?.(event);
  };

  const onClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    onClickProp?.(event);
    if (!nodeId || !isConnectable || isClickAfterConnectionDrag(event.currentTarget)) {
      return;
    }
    const opts = store.optionsStore.getState();
    if (!connectOnClick) {
      return;
    }
    event.stopPropagation();

    if (!clickStartHandle) {
      if (!isConnectableStart) {
        return;
      }
      store.updateConnectionClickStart({ nodeId, id: handleId, type });
      opts.onClickConnectStart?.(event.nativeEvent, {
        nodeId,
        handleId,
        handleType: type,
      });
      return;
    }

    if (
      clickStartHandle.nodeId === nodeId &&
      clickStartHandle.type === type &&
      clickStartHandle.id === handleId
    ) {
      store.updateConnectionClickStart(null);
      opts.onClickConnectEnd?.(event.nativeEvent, {
        isValid: null,
        from: null,
        fromHandle: null,
        fromPosition: null,
        fromNode: null,
        to: null,
        toHandle: null,
        toPosition: null,
        toNode: null,
        pointer: null,
      });
      return;
    }

    if (isConnectableEnd) {
      const fromTarget = clickStartHandle.type === 'target';
      const conn: Connection = {
        source: fromTarget ? nodeId : clickStartHandle.nodeId,
        sourceHandle: fromTarget ? handleId : clickStartHandle.id,
        target: fromTarget ? clickStartHandle.nodeId : nodeId,
        targetHandle: fromTarget ? clickStartHandle.id : handleId,
      };
      const modeOk =
        opts.connectionMode === ConnectionMode.Loose || clickStartHandle.type !== type;
      const valid =
        modeOk &&
        (isValidConnection ? isValidConnection(conn) : true) &&
        (opts.isValidConnection ? opts.isValidConnection(conn) : true);
      if (valid) {
        onConnectExtended(conn);
      }
    }
    store.updateConnectionClickStart(null);
    opts.onClickConnectEnd?.(event.nativeEvent, {
      isValid: null,
      from: null,
      fromHandle: null,
      fromPosition: null,
      fromNode: null,
      to: null,
      toHandle: null,
      toPosition: null,
      toNode: null,
      pointer: null,
    });
  };

  const classes = [
    'wasm-flow__handle',
    `wasm-flow__handle-${position}`,
    'nodrag',
    noPanClassName,
    type,
    isConnectable ? 'connectable' : '',
    isConnectableStart ? 'connectablestart' : '',
    isConnectableEnd ? 'connectableend' : '',
    isConnectable &&
    isPossibleEndHandle &&
    (connection.inProgress || clickStartHandle
      ? isConnectableEnd || clickConnecting
      : isConnectableStart)
      ? 'connectionindicator'
      : '',
    clickConnecting ? 'clickconnecting' : '',
    connectingFrom ? 'connectingfrom' : '',
    connectingTo ? 'connectingto' : '',
    connectingTo && connection.isValid === true ? 'valid' : '',
    connectingTo && connection.isValid === false ? 'invalid' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div
      {...rest}
      ref={ref}
      data-handleid={handleId ?? undefined}
      data-nodeid={nodeId ?? undefined}
      data-handlepos={position}
      data-id={`${rfId}-${nodeId}-${handleId}-${type}`}
      className={classes}
      style={style}
      onPointerDown={onPointerDown}
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      onClick={connectOnClick ? onClick : onClickProp}
      aria-label={rest['aria-label'] ?? ariaLabel}
      data-testid={isTarget ? `target-handle-${handleId ?? 'default'}` : `source-handle-${handleId ?? 'default'}`}
    >
      {children}
    </div>
  );
}

export const Handle = memo(fixedForwardRef<HTMLDivElement, HandleProps>(HandleComponent));

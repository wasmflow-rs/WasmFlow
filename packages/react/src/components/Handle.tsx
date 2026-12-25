import {
  memo,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import {
  isClickAfterConnectionDrag,
  startHandleConnection,
  type Connection,
  type HandleType,
  type Position,
} from '@wasmflow/system';
import { useNodeId, useStoreApi } from '../contexts';
import { useConnectionStore, useOptionsStore } from '../hooks';

export type HandleProps = {
  type: HandleType;
  position: Position;
  id?: string | null;
  isConnectable?: boolean;
  isConnectableStart?: boolean;
  isConnectableEnd?: boolean;
  isValidConnection?: (connection: Connection) => boolean;
  onConnect?: (connection: Connection) => void;
  className?: string;
  style?: CSSProperties;
  children?: React.ReactNode;
};

function HandleComponent({
  type,
  position,
  id = null,
  isConnectable = true,
  isConnectableStart = true,
  isConnectableEnd = true,
  isValidConnection,
  onConnect,
  className,
  style,
  children,
}: HandleProps) {
  const nodeId = useNodeId();
  const store = useStoreApi();
  const rfId = useOptionsStore((s) => s.rfId);
  const ariaLabel = useOptionsStore((s) => s.ariaLabelConfig['handle.ariaLabel']);
  const connection = useConnectionStore((s) => s.connection);
  const clickStartHandle = useConnectionStore((s) => s.clickStartHandle);

  const isTarget = type === 'target';
  const connectingFrom =
    connection.inProgress &&
    connection.fromHandle.nodeId === nodeId &&
    connection.fromHandle.type === type &&
    (connection.fromHandle.id ?? null) === (id ?? null);
  const connectingTo =
    connection.inProgress &&
    connection.toHandle?.nodeId === nodeId &&
    connection.toHandle?.type === type &&
    (connection.toHandle?.id ?? null) === (id ?? null);

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!nodeId || event.button !== 0 || !isConnectable || !isConnectableStart) {
      return;
    }
    const opts = store.optionsStore.getState();
    event.stopPropagation();

    startHandleConnection({
      engine: store.engine,
      event: event.nativeEvent,
      nodeId,
      handleId: id ?? null,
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
      onConnect: (conn) => {
        onConnect?.(conn);
        opts.onConnect?.(conn);
      },
      onConnectEnd: opts.onConnectEnd,
      handleDomNode: event.currentTarget,
    });
  };

  const onClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!nodeId || !isConnectable || isClickAfterConnectionDrag(event.currentTarget)) {
      return;
    }
    const opts = store.optionsStore.getState();
    if (!opts.connectOnClick) {
      return;
    }
    event.stopPropagation();

    if (!clickStartHandle) {
      if (!isConnectableStart) {
        return;
      }
      store.connectionStore.setState({
        clickStartHandle: { nodeId, id: id ?? null, type },
      });
      opts.onClickConnectStart?.(event.nativeEvent, { nodeId, handleId: id ?? null, handleType: type });
      return;
    }

    if (clickStartHandle.nodeId === nodeId && clickStartHandle.type === type && clickStartHandle.id === (id ?? null)) {
      store.connectionStore.setState({ clickStartHandle: null });
      return;
    }

    if (isConnectableEnd) {
      const fromTarget = clickStartHandle.type === 'target';
      const conn: Connection = {
        source: fromTarget ? nodeId : clickStartHandle.nodeId,
        sourceHandle: fromTarget ? (id ?? null) : clickStartHandle.id,
        target: fromTarget ? clickStartHandle.nodeId : nodeId,
        targetHandle: fromTarget ? clickStartHandle.id : (id ?? null),
      };
      const modeOk =
        opts.connectionMode === 'loose' || clickStartHandle.type !== type;
      const valid =
        modeOk &&
        (isValidConnection ? isValidConnection(conn) : true) &&
        (opts.isValidConnection ? opts.isValidConnection(conn) : true);
      if (valid) {
        onConnect?.(conn);
        opts.onConnect?.(conn);
      }
    }
    store.connectionStore.setState({ clickStartHandle: null });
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
    'nopan',
    type,
    isConnectable ? 'connectable' : '',
    isConnectableStart ? 'connectablestart' : '',
    isConnectableEnd ? 'connectableend' : '',
    isConnectable ? 'connectionindicator' : '',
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
      data-handleid={id ?? undefined}
      data-nodeid={nodeId ?? undefined}
      data-handlepos={position}
      data-id={`${rfId}-${nodeId}-${id ?? null}-${type}`}
      className={classes}
      style={style}
      onPointerDown={onPointerDown}
      onClick={onClick}
      aria-label={ariaLabel}
      data-testid={isTarget ? `target-handle-${id ?? 'default'}` : `source-handle-${id ?? 'default'}`}
    >
      {children}
    </div>
  );
}

export const Handle = memo(HandleComponent);

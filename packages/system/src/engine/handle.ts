import type {
  Connection,
  ConnectionState,
  FinalConnectionState,
  HandleBounds,
  HandleType,
  OnConnect,
  OnConnectEnd,
  OnConnectStart,
  XYPosition,
} from '../types';
import { calcAutoPan } from '../utils';
import { getHostForElement } from '../utils/dom';
import type { WasmFlowEngine } from '../wasm';

export type WasmHandlePointerDownParams = {
  engine: WasmFlowEngine;
  event: PointerEvent | MouseEvent;
  nodeId: string;
  handleId: string | null;
  handleType: HandleType;
  domNode: HTMLElement | null;
  flowId: string;
  lib: string;
  connectionRadius: number;
  dragThreshold: number;
  autoPanOnConnect: boolean;
  autoPanSpeed: number;
  panBy: (delta: XYPosition) => boolean;
  isValidConnection?: (connection: Connection) => boolean;
  updateConnection: (state: ConnectionState) => void;
  cancelConnection: () => void;
  onConnectStart?: OnConnectStart;
  onConnect?: OnConnect;
  onConnectEnd?: OnConnectEnd;
  onReconnectEnd?: (event: MouseEvent | TouchEvent | PointerEvent, state: FinalConnectionState) => void;
  handleDomNode: Element;
};

const dragEndedOn = new WeakSet<Element>();

export function isClickAfterConnectionDrag(el: Element): boolean {
  const ended = dragEndedOn.has(el);
  dragEndedOn.delete(el);
  return ended;
}

/**
 * Starts a native pointer drag gesture for connecting handles or reconnecting edges.
 * All geometry, proximity lookup, and mode validation run inside Rust `ConnectionEngine`.
 */
export function startHandleConnection(params: WasmHandlePointerDownParams): void {
  const {
    engine,
    event,
    nodeId,
    handleId,
    handleType,
    domNode,
    flowId,
    lib,
    connectionRadius,
    dragThreshold,
    autoPanOnConnect,
    autoPanSpeed,
    panBy,
    isValidConnection,
    updateConnection,
    cancelConnection,
    onConnectStart,
    onConnect,
    onConnectEnd,
    onReconnectEnd,
    handleDomNode,
  } = params;

  const doc = getHostForElement(event.target);
  const bounds = domNode?.getBoundingClientRect();
  if (!bounds) {
    return;
  }

  dragEndedOn.delete(handleDomNode);
  const startClientX = event.clientX;
  const startClientY = event.clientY;
  let started = false;
  let autoPanRaf: number | null = null;
  let lastPointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  let lastConnection: Connection | null = null;
  let lastIsValid: boolean | null = null;

  const startGesture = () => {
    const state = engine.startConnection(
      nodeId,
      handleType,
      handleId ?? undefined,
      lastPointer.x,
      lastPointer.y,
    ) as ConnectionState | undefined;
    if (!state) {
      return false;
    }
    started = true;
    updateConnection(state);
    onConnectStart?.(event, { nodeId, handleId, handleType });
    return true;
  };

  if (dragThreshold === 0) {
    if (!startGesture()) {
      return;
    }
  }

  const runAutoPan = () => {
    if (!autoPanOnConnect || !started) {
      autoPanRaf = null;
      return;
    }
    const [dx, dy] = calcAutoPan(
      lastPointer,
      { width: bounds.width, height: bounds.height },
      autoPanSpeed,
      40,
    );
    if (dx !== 0 || dy !== 0) {
      panBy({ x: dx, y: dy });
    }
    autoPanRaf = requestAnimationFrame(runAutoPan);
  };

  const resolveHoveredHandle = (clientX: number, clientY: number): { handle: HandleBounds | undefined; connectable: boolean } => {
    const elUnder = doc.elementFromPoint(clientX, clientY);
    const flow = engine.screenToFlowPosition(clientX - bounds.left, clientY - bounds.top, false) as XYPosition;
    const closest = engine.getClosestHandle(
      flow.x,
      flow.y,
      nodeId,
      handleType,
      handleId ?? undefined,
      connectionRadius,
    ) as HandleBounds | undefined;

    const handleClass = `${lib}-flow__handle`;
    const domHandle =
      elUnder?.classList.contains(handleClass)
        ? elUnder
        : closest
          ? doc.querySelector(
              `.${handleClass}[data-id="${flowId}-${closest.nodeId}-${closest.id ?? null}-${closest.type}"]`,
            )
          : null;

    if (domHandle) {
      const hNodeId = domHandle.getAttribute('data-nodeid');
      const hId = domHandle.getAttribute('data-handleid');
      const hType: HandleType | null = domHandle.classList.contains('target')
        ? 'target'
        : domHandle.classList.contains('source')
          ? 'source'
          : null;
      const hPos = (domHandle.getAttribute('data-handlepos') ?? 'top') as HandleBounds['position'];
      if (hNodeId && hType) {
        const connectable =
          domHandle.classList.contains('connectable') && domHandle.classList.contains('connectableend');
        return {
          handle: {
            id: hId || null,
            nodeId: hNodeId,
            type: hType,
            position: hPos,
            x: 0,
            y: 0,
            width: 0,
            height: 0,
          },
          connectable,
        };
      }
    }

    return { handle: closest, connectable: Boolean(closest) };
  };

  const onMove = (moveEvent: PointerEvent | MouseEvent) => {
    lastPointer = { x: moveEvent.clientX - bounds.left, y: moveEvent.clientY - bounds.top };
    if (!started) {
      const dx = moveEvent.clientX - startClientX;
      const dy = moveEvent.clientY - startClientY;
      if (dx * dx + dy * dy <= dragThreshold * dragThreshold) {
        return;
      }
      if (!startGesture()) {
        onUp(moveEvent);
        return;
      }
      if (autoPanOnConnect && autoPanRaf === null) {
        autoPanRaf = requestAnimationFrame(runAutoPan);
      }
    }

    const { handle, connectable } = resolveHoveredHandle(moveEvent.clientX, moveEvent.clientY);
    let customValid: boolean | undefined;
    if (handle && isValidConnection) {
      const isTargetOrigin = handleType === 'target';
      const candidate: Connection = {
        source: isTargetOrigin ? handle.nodeId : nodeId,
        sourceHandle: isTargetOrigin ? (handle.id ?? null) : handleId,
        target: isTargetOrigin ? nodeId : handle.nodeId,
        targetHandle: isTargetOrigin ? handleId : (handle.id ?? null),
      };
      customValid = isValidConnection(candidate);
    }

    const res = engine.updateConnection(
      lastPointer.x,
      lastPointer.y,
      handle,
      connectable,
      customValid,
    ) as { state: ConnectionState; connection: Connection | null };

    lastConnection = res.connection;
    lastIsValid = res.state.isValid;
    updateConnection(res.state);
  };

  const onUp = (upEvent: PointerEvent | MouseEvent) => {
    if (autoPanRaf !== null) {
      cancelAnimationFrame(autoPanRaf);
      autoPanRaf = null;
    }
    doc.removeEventListener('pointermove', onMove as EventListener);
    doc.removeEventListener('pointerup', onUp as EventListener);
    doc.removeEventListener('pointercancel', onUp as EventListener);

    if (started) {
      if (lastConnection && lastIsValid) {
        onConnect?.(lastConnection);
      }
      const finalState = engine.endConnection() as FinalConnectionState;
      onConnectEnd?.(upEvent, finalState);
      onReconnectEnd?.(upEvent, finalState);
      dragEndedOn.add(handleDomNode);
    }
    cancelConnection();
  };

  doc.addEventListener('pointermove', onMove as EventListener);
  doc.addEventListener('pointerup', onUp as EventListener);
  doc.addEventListener('pointercancel', onUp as EventListener);
}

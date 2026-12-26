import {
  getEventPosition,
  Position,
  startHandleConnection,
  type Connection,
  type HandleType,
} from '@wasmflow-rs/system';
import { isRef, toRaw, type MaybeRefOrGetter } from 'vue';
import type { InternalNode, MouseTouchEvent, VueFinalConnectionState, VueIsValidConnection } from '../types';
import { useVueFlow } from './useVueFlow';
import { useVueFlowStore } from './useVueFlowStore';

export interface UseHandleProps {
  handleId: MaybeRefOrGetter<string | null>;
  nodeId: MaybeRefOrGetter<string>;
  type: MaybeRefOrGetter<HandleType>;
  isValidConnection?: MaybeRefOrGetter<VueIsValidConnection | null>;
  reconnectHandleType?: MaybeRefOrGetter<HandleType>;
  onReconnectStart?: (event: MouseTouchEvent) => void;
  onReconnect?: (event: MouseTouchEvent, connection: Connection) => void;
  onReconnectEnd?: (event: MouseTouchEvent, connectionState: VueFinalConnectionState<InternalNode>) => void;
}

export function useHandle({
  handleId,
  nodeId,
  type,
  isValidConnection,
  reconnectHandleType,
  onReconnectStart,
  onReconnect,
  onReconnectEnd,
}: UseHandleProps) {
  const { id: flowId, engine, getNode, getInternalNode, panBy, updateConnection, cancelConnection, emits } =
    useVueFlow();
  const store = useVueFlowStore();

  function unwrap<T>(val: MaybeRefOrGetter<T> | undefined): T | undefined {
    if (val === undefined) return undefined;
    return isRef(val) ? val.value : (val as T);
  }

  function getIsValidConnection(): VueIsValidConnection | undefined {
    return unwrap(isValidConnection) || store.isValidConnection || undefined;
  }

  function handlePointerDown(event: MouseTouchEvent) {
    const handleDomNode = event.currentTarget as Element | null;
    if (!handleDomNode || !store.vueFlowRef) {
      return;
    }

    const evtPos = getEventPosition(event);
    const pointerEvent =
      event instanceof MouseEvent
        ? event
        : ({
            ...event,
            target: event.target,
            currentTarget: event.currentTarget,
            clientX: evtPos.x,
            clientY: evtPos.y,
            button: 0,
          } as unknown as MouseEvent);

    startHandleConnection({
      engine: toRaw(engine),
      event: pointerEvent,
      nodeId: unwrap(nodeId) ?? '',
      handleId: unwrap(handleId) ?? null,
      handleType: unwrap(type) ?? 'source',
      domNode: store.vueFlowRef,
      flowId,
      lib: 'wasm',
      connectionRadius: store.connectionRadius,
      dragThreshold: store.connectionDragThreshold,
      autoPanOnConnect: store.autoPanOnConnect,
      autoPanSpeed: store.autoPanSpeed,
      panBy,
      isValidConnection: getIsValidConnection() as any,
      updateConnection: (next) => updateConnection(next as any),
      cancelConnection,
      onConnectStart: (evt, params) => {
        emits.connectStart.trigger({
          event: evt,
          nodeId: params.nodeId,
          handleId: params.handleId,
          handleType: params.handleType,
        });
        if (unwrap(reconnectHandleType)) {
          onReconnectStart?.(evt);
        }
      },
      onConnect: (connection) => {
        if (onReconnect) {
          onReconnect(event, connection);
        } else {
          emits.connect.trigger(connection);
        }
      },
      onConnectEnd: (evt, connectionState) => {
        emits.connectEnd.trigger({ event: evt, connectionState: connectionState as any });
      },
      onReconnectEnd: (evt, connectionState) => {
        if (unwrap(reconnectHandleType)) {
          onReconnectEnd?.(evt, connectionState as any);
        }
      },
      handleDomNode,
    });
  }

  function handleClick(event: MouseEvent) {
    if (!store.connectOnClick) {
      return;
    }

    const currentNodeId = unwrap(nodeId) ?? '';
    const currentHandleId = unwrap(handleId) ?? null;
    const currentType = unwrap(type) ?? 'source';

    if (!store.connectionClickStartHandle) {
      emits.clickConnectStart.trigger({
        event,
        nodeId: currentNodeId,
        handleId: currentHandleId,
        handleType: currentType,
      });

      const handlePosAttr = (event.currentTarget as Element | null)?.getAttribute('data-handlepos') as Position | null;
      store.connectionClickStartHandle = {
        nodeId: currentNodeId,
        type: currentType,
        id: currentHandleId,
        position: handlePosAttr ?? Position.Top,
        width: 0,
        height: 0,
        ...getEventPosition(event),
      };
      return;
    }

    const node = getNode(currentNodeId);
    if (node && (typeof node.connectable === 'undefined' ? store.nodesConnectable : node.connectable) === false) {
      return;
    }

    const fromHandle = store.connectionClickStartHandle;
    const isSourceFrom = fromHandle.type === 'source';
    const candidate: Connection = isSourceFrom
      ? {
          source: fromHandle.nodeId,
          sourceHandle: fromHandle.id ?? null,
          target: currentNodeId,
          targetHandle: currentHandleId,
        }
      : {
          source: currentNodeId,
          sourceHandle: currentHandleId,
          target: fromHandle.nodeId,
          targetHandle: fromHandle.id ?? null,
        };

    const validator = getIsValidConnection();
    const isOwnNode = candidate.source === candidate.target;
    const modeValid =
      store.connectionMode === 'loose'
        ? !(fromHandle.nodeId === currentNodeId && fromHandle.id === currentHandleId)
        : fromHandle.type !== currentType;
    const isValid = modeValid && !isOwnNode && (validator ? validator(candidate) : true);

    if (isValid) {
      emits.connect.trigger(candidate);
    }

    const fromNode = getInternalNode(fromHandle.nodeId);
    const toNode = getInternalNode(currentNodeId) ?? null;
    const pointer = getEventPosition(event);
    const connectionState: VueFinalConnectionState<InternalNode> = fromNode
      ? {
          isValid,
          from: { x: fromHandle.x, y: fromHandle.y },
          fromHandle: { ...fromHandle, width: 0, height: 0 },
          fromPosition: fromHandle.position,
          fromNode,
          to: pointer,
          toHandle: {
            nodeId: currentNodeId,
            id: currentHandleId,
            type: currentType,
            position: Position.Top,
            x: pointer.x,
            y: pointer.y,
            width: 0,
            height: 0,
          },
          toPosition: Position.Top,
          toNode,
          pointer,
        }
      : {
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
        };

    emits.clickConnectEnd.trigger({ event, connectionState });
    store.connectionClickStartHandle = null;
  }

  return {
    handlePointerDown,
    handleClick,
  };
}

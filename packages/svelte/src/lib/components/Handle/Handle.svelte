<script lang="ts">
  import {
    getConnectionStatus,
    isClickAfterConnectionDrag,
    startHandleConnection,
    type Connection,
  } from '@wasmflow-rs/system';
  import { getNodeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { useNodeConnections } from '../../hooks/useNodeConnections.svelte.js';
  import type { HandleProps } from './types.js';

  let {
    id = null,
    type = 'source',
    position,
    isConnectable = true,
    isConnectableStart = true,
    isConnectableEnd = true,
    isValidConnection,
    onconnect,
    ondisconnect,
    class: className,
    style,
    children,
    onpointerdown,
    onclick,
    ...rest
  }: HandleProps = $props();

  const store = useSvelteFlowStore();
  const nodeId = getNodeIdContext() ?? '';

  // svelte-ignore state_referenced_locally
  if (onconnect || ondisconnect) {
    useNodeConnections(() => ({
      id: nodeId,
      handleType: type,
      handleId: id,
      onConnect: onconnect,
      onDisconnect: ondisconnect,
    }));
  }

  const connectingFrom = $derived(
    store.connection.inProgress &&
      store.connection.fromHandle?.nodeId === nodeId &&
      store.connection.fromHandle?.type === type &&
      (store.connection.fromHandle?.id ?? null) === (id ?? null),
  );

  const connectingTo = $derived(
    store.connection.inProgress &&
      store.connection.toHandle?.nodeId === nodeId &&
      store.connection.toHandle?.type === type &&
      (store.connection.toHandle?.id ?? null) === (id ?? null),
  );

  const clickConnecting = $derived(
    store.clickStartHandle?.nodeId === nodeId &&
      store.clickStartHandle?.type === type &&
      (store.clickStartHandle?.id ?? null) === (id ?? null),
  );

  const validStatus = $derived(
    connectingTo ? getConnectionStatus(store.connection.isValid) : null,
  );

  const handleDataId = $derived(`${store.flowId}-${nodeId}-${id ?? null}-${type}`);

  function resolveValidator(connection: Connection): boolean {
    if (isValidConnection) {
      return isValidConnection(connection);
    }
    if (store.isValidConnection) {
      return store.isValidConnection(connection);
    }
    return true;
  }

  function handlePointerDown(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onpointerdown?.(event);
    if (!isConnectable || !isConnectableStart || !nodeId) return;
    if (event.button !== 0 && event.pointerType === 'mouse') return;

    event.stopPropagation();
    const targetEl = event.currentTarget;

    startHandleConnection({
      engine: store.engine,
      event,
      nodeId,
      handleId: id ?? null,
      handleType: type,
      domNode: store.domNode,
      flowId: store.flowId,
      lib: 'wasm',
      connectionRadius: store.connectionRadius,
      dragThreshold: store.connectionDragThreshold,
      autoPanOnConnect: store.autoPanOnConnect,
      autoPanSpeed: store.autoPanSpeed,
      panBy: (delta) => {
        void store.panBy(delta);
        return true;
      },
      isValidConnection: isValidConnection || store.isValidConnection ? resolveValidator : undefined,
      updateConnection: (next) => store.updateConnection(next as never),
      cancelConnection: () => store.cancelConnection(),
      onConnectStart: store.onconnectstart,
      onConnect: (conn) => {
        let finalConn: Connection | null = conn;
        if (store.onbeforeconnect) {
          const modified = store.onbeforeconnect(conn);
          if (modified === false || modified === null) return;
          if (modified && typeof modified === 'object') {
            store.addEdge(modified as never);
            store.onconnect?.(conn);
            return;
          }
        }
        if (finalConn) {
          store.addEdge(finalConn);
          store.onconnect?.(finalConn);
        }
      },
      onConnectEnd: store.onconnectend as never,
      handleDomNode: targetEl,
    });
  }

  function handleClick(event: MouseEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onclick?.(event);
    if (!store.clickConnect || !isConnectable || !nodeId) return;
    if (isClickAfterConnectionDrag(event.currentTarget)) return;

    if (!store.clickStartHandle) {
      if (!isConnectableStart) return;
      store.clickStartHandle = { nodeId, id: id ?? null, type };
      store.onclickconnectstart?.(event, { nodeId, handleId: id ?? null, handleType: type });
      return;
    }

    const start = store.clickStartHandle;
    if (start.nodeId === nodeId && start.type === type && start.id === (id ?? null)) {
      store.clickStartHandle = null;
      return;
    }

    if (isConnectableEnd) {
      const conn: Connection =
        start.type === 'target'
          ? { source: nodeId, sourceHandle: id ?? null, target: start.nodeId, targetHandle: start.id }
          : { source: start.nodeId, sourceHandle: start.id, target: nodeId, targetHandle: id ?? null };
      if (resolveValidator(conn)) {
        store.addEdge(conn);
        store.onconnect?.(conn);
      }
    }
    store.clickStartHandle = null;
  }
</script>

<div
  data-handleid={id ?? undefined}
  data-nodeid={nodeId}
  data-handlepos={position}
  data-id={handleDataId}
  class={[
    'wasm-flow__handle',
    `wasm-flow__handle-${position}`,
    'nodrag',
    'nopan',
    type,
    {
      connectable: isConnectable,
      connectablestart: isConnectable && isConnectableStart,
      connectableend: isConnectable && isConnectableEnd,
      connectionindicator: isConnectable && (isConnectableStart || isConnectableEnd),
      connectingfrom: connectingFrom,
      connectingto: connectingTo,
      clickconnecting: clickConnecting,
      valid: validStatus === 'valid',
      invalid: validStatus === 'invalid',
    },
    className,
  ]}
  {style}
  role="button"
  tabindex={isConnectable ? 0 : -1}
  aria-label={rest['aria-label'] ?? store.ariaLabelConfig['handle.ariaLabel']}
  onpointerdown={handlePointerDown}
  onclick={handleClick}
  {...rest}
>
  {@render children?.()}
</div>

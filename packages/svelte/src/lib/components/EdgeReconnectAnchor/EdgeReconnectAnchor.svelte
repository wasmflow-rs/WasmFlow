<script lang="ts">
  import { startHandleConnection, type Connection } from '@wasmflow-rs/system';
  import { getEdgeIdContext, useSvelteFlowStore } from '../../store/index.js';
  import { mergeStyles, reconnectEdge } from '../../utils/index.js';
  import type { EdgeReconnectAnchorProps } from './types.js';

  let {
    type,
    reconnecting = $bindable(false),
    style,
    class: className,
    position,
    size = 10,
    dragThreshold = 1,
    children,
    onpointerdown,
    ...rest
  }: EdgeReconnectAnchorProps = $props();

  const store = useSvelteFlowStore();
  const edgeId = getEdgeIdContext();

  const anchorStyle = $derived(
    mergeStyles(
      'position: absolute; pointer-events: all',
      position
        ? `left: ${position.x}px; top: ${position.y}px; width: ${size}px; height: ${size}px; transform: translate(-50%, -50%)`
        : undefined,
      style,
    ),
  );

  function handlePointerDown(event: PointerEvent & { currentTarget: EventTarget & HTMLDivElement }) {
    onpointerdown?.(event);
    if (!edgeId || event.button !== 0) return;
    const edge = store.edgeLookup.get(edgeId);
    if (!edge) return;

    event.stopPropagation();
    const fixedNodeId = type === 'target' ? edge.source : edge.target;
    const fixedHandleId = type === 'target' ? (edge.sourceHandle ?? null) : (edge.targetHandle ?? null);
    const fixedHandleType = type === 'target' ? 'source' : 'target';

    reconnecting = true;
    store.onreconnectstart?.(event, edge, type);

    startHandleConnection({
      engine: store.engine,
      event,
      nodeId: fixedNodeId,
      handleId: fixedHandleId,
      handleType: fixedHandleType,
      domNode: store.domNode,
      flowId: store.flowId,
      lib: 'wasm',
      connectionRadius: store.connectionRadius,
      dragThreshold,
      autoPanOnConnect: store.autoPanOnConnect,
      autoPanSpeed: store.autoPanSpeed,
      panBy: (delta) => {
        void store.panBy(delta);
        return true;
      },
      isValidConnection: store.isValidConnection as ((c: Connection) => boolean) | undefined,
      updateConnection: (next) => store.updateConnection(next as never),
      cancelConnection: () => store.cancelConnection(),
      onConnect: (newConn) => {
        const nextEdges = reconnectEdge(edge, newConn, store.edges);
        const nextEdge = nextEdges.find((e) => e.source === newConn.source && e.target === newConn.target);
        if (store.onbeforereconnect && nextEdge) {
          const modified = store.onbeforereconnect(nextEdge, edge);
          if (modified === false || modified === null) return;
          store.setEdges(nextEdges.map((e) => (e === nextEdge && modified ? modified : e)));
        } else {
          store.setEdges(nextEdges);
        }
        store.onreconnect?.(edge as never, newConn);
      },
      onReconnectEnd: (ev, state) => {
        reconnecting = false;
        store.onreconnectend?.(ev, edge, type, state as never);
      },
      handleDomNode: event.currentTarget,
    });
  }
</script>

<div
  class={[
    'wasm-flow__edgeupdater',
    `wasm-flow__edgeupdater-${type}`,
    'nodrag',
    'nopan',
    { updating: reconnecting },
    className,
  ]}
  style={anchorStyle}
  onpointerdown={handlePointerDown}
  {...rest}
>
  {@render children?.()}
</div>

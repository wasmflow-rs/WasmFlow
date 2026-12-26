<script lang="ts">
  import {
    ConnectionLineType,
    getBezierPath,
    getConnectionStatus,
    getSimpleBezierPath,
    getSmoothStepPath,
    getStepPath,
    getStraightPath,
  } from '@wasmflow-rs/system';
  import { useSvelteFlowStore } from '../../store/index.js';

  const store = useSvelteFlowStore();

  const conn = $derived(store.connection);
  const status = $derived(conn.inProgress ? getConnectionStatus(conn.isValid) : null);
  const CustomLine = $derived(store.connectionLineComponent);

  const path = $derived.by(() => {
    if (!conn.inProgress) return '';
    const params = {
      sourceX: conn.from.x,
      sourceY: conn.from.y,
      sourcePosition: conn.fromPosition,
      targetX: conn.to.x,
      targetY: conn.to.y,
      targetPosition: conn.toPosition,
    };
    switch (store.connectionLineType) {
      case ConnectionLineType.Straight:
        return getStraightPath({
          sourceX: params.sourceX,
          sourceY: params.sourceY,
          targetX: params.targetX,
          targetY: params.targetY,
        })[0];
      case ConnectionLineType.Step:
        return getStepPath(params)[0];
      case ConnectionLineType.SmoothStep:
        return getSmoothStepPath(params)[0];
      case ConnectionLineType.SimpleBezier:
        return getSimpleBezierPath(params)[0];
      case ConnectionLineType.Bezier:
      default:
        return getBezierPath(params)[0];
    }
  });
</script>

{#if conn.inProgress}
  <svg
    class="wasm-flow__edges wasm-flow__connectionline"
    style={store.connectionLineContainerStyle}
  >
    <g class={['wasm-flow__connection', status]}>
      {#if CustomLine}
        <CustomLine
          fromX={conn.from.x}
          fromY={conn.from.y}
          fromPosition={conn.fromPosition}
          toX={conn.to.x}
          toY={conn.to.y}
          toPosition={conn.toPosition}
          connectionLineType={store.connectionLineType}
          connectionLineStyle={store.connectionLineStyle}
          connectionStatus={status}
        />
      {:else}
        <path
          d={path}
          fill="none"
          class="wasm-flow__connection-path"
          style={store.connectionLineStyle}
        />
      {/if}
    </g>
  </svg>
{/if}

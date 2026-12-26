<script lang="ts">
  import {
    Background,
    Panel,
    SvelteFlow,
    useNodeConnections,
    useSvelteFlow,
    type Edge,
    type Node,
    type OnConnectEnd,
  } from '@wasmflow-rs/svelte';
  import type { ExampleProps } from '../../types';

  let { colorMode }: ExampleProps = $props();

  let nodes = $state.raw<Node[]>([
    { id: '0', type: 'input', data: { label: 'Drag handle to pane' }, position: { x: 0, y: 50 } },
  ]);
  let edges = $state.raw<Edge[]>([]);

  let connectingNodeId: string | null = '0';
  let nextId = 1;
  let roundTripStatus = $state('Ready');

  const { screenToFlowPosition, flowToScreenPosition } = useSvelteFlow();
  const connections = useNodeConnections(() => ({ id: '0', handleType: 'source' }));

  const handleConnectEnd: OnConnectEnd = (event) => {
    if (!connectingNodeId) {
      return;
    }
    const targetIsPane = (event.target as Partial<Element> | null)?.classList?.contains(
      'wasm-flow__pane',
    );
    if (targetIsPane && 'clientX' in event && 'clientY' in event) {
      const id = String(nextId++);
      const screenPos = { x: event.clientX, y: event.clientY };
      const flowPos = screenToFlowPosition(screenPos);
      const back = flowToScreenPosition(flowPos);
      const ok = Math.abs(screenPos.x - back.x) < 1 && Math.abs(screenPos.y - back.y) < 1;
      roundTripStatus = `round-trip ${ok ? 'OK' : 'drift'} (${flowPos.x.toFixed(0)}, ${flowPos.y.toFixed(0)})`;

      nodes = [
        ...nodes,
        {
          id,
          data: { label: `Node ${id}` },
          position: flowPos,
          origin: [0.5, 0],
        },
      ];
      edges = [
        ...edges,
        {
          id: `${connectingNodeId}--${id}`,
          source: connectingNodeId,
          target: id,
        },
      ];
    }
  };
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {colorMode}
  class="add-node-drop-flow"
  fitView
  fitViewOptions={{ padding: 2 }}
  onconnectstart={(_, { nodeId }) => {
    connectingNodeId = nodeId;
  }}
  onconnectend={handleConnectEnd}
>
  <Background />
  <Panel position="top-right">
    <div class="hud-panel">
      <strong>Nodes: {nodes.length} · Root connections: {connections.current.length}</strong>
      <span style="font-size: 11px; color: var(--text-muted);">{roundTripStatus}</span>
    </div>
  </Panel>
</SvelteFlow>

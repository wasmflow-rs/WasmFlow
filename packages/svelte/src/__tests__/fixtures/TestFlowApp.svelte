<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    ControlButton,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    SvelteFlowProvider,
    ViewportPortal,
    type Edge,
    type Node,
    type NodeTypes,
    type EdgeTypes,
  } from '../../lib/index.js';
  import CustomEdge from './CustomEdge.svelte';
  import CustomNode from './CustomNode.svelte';
  import HooksProbe from './HooksProbe.svelte';

  let {
    nodes = [],
    edges = [],
    bgVariant = BackgroundVariant.Dots,
    colorMode = 'light',
    onSnapshot = () => {},
  }: {
    nodes?: Node[];
    edges?: Edge[];
    bgVariant?: BackgroundVariant;
    colorMode?: 'light' | 'dark' | 'system';
    onSnapshot?: (snap: Record<string, unknown>) => void;
  } = $props();

  const nodeTypes: NodeTypes = { custom: CustomNode };
  const edgeTypes: EdgeTypes = { customEdge: CustomEdge };
</script>

<SvelteFlowProvider>
  <SvelteFlow
    id="test-flow"
    width={800}
    height={600}
    {nodes}
    {edges}
    {nodeTypes}
    {edgeTypes}
    {colorMode}
  >
    <Background variant={bgVariant} gap={16} />
    <Controls orientation="horizontal">
      <ControlButton class="custom-ctrl-btn" aria-label="Custom">*</ControlButton>
    </Controls>
    <MiniMap pannable zoomable />
    <Panel position="top-left">
      <span data-testid="hud-panel">HUD</span>
    </Panel>
    <ViewportPortal target="front">
      <span data-testid="portal-front">Front</span>
    </ViewportPortal>
    <ViewportPortal target="back">
      <span data-testid="portal-back">Back</span>
    </ViewportPortal>
    <HooksProbe {onSnapshot} />
  </SvelteFlow>
</SvelteFlowProvider>

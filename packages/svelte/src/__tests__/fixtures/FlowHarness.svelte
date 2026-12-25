<script lang="ts">
  import {
    Background,
    BackgroundVariant,
    Controls,
    MiniMap,
    Panel,
    SvelteFlow,
    SvelteFlowProvider,
    ViewportPortal,
    useConnection,
    useEdge,
    useEdges,
    useInitialized,
    useInternalNode,
    useNode,
    useNodeConnections,
    useNodes,
    useNodesInitialized,
    useOnSelectionChange,
    useSvelteFlow,
    useSvelteFlowStore,
    useUpdateNodeInternals,
    useViewport,
    useViewportInitialized,
    type Edge,
    type Node,
    type NodeConnection,
    type OnSelectionChange,
    type SvelteFlowProps,
    type SvelteFlowStore,
  } from '../../lib/index.js';
  import type { MiniMapProps } from '../../lib/plugins/Minimap/types.js';
  import type { BackgroundProps } from '../../lib/plugins/Background/types.js';
  import HarnessProbe from './HarnessProbe.svelte';
  import ProviderProbe from './ProviderProbe.svelte';

  export type FlowHarnessHandle = {
    store: SvelteFlowStore;
    flow: ReturnType<typeof useSvelteFlow>;
    nodes: ReturnType<typeof useNodes>;
    node1: ReturnType<typeof useNode>;
    edges: ReturnType<typeof useEdges>;
    edge1: ReturnType<typeof useEdge>;
    viewport: ReturnType<typeof useViewport>;
    connection: ReturnType<typeof useConnection>;
    nodeData1: { current: Pick<Node, 'id' | 'type' | 'data'> | null };
    nodesDataPair: { current: Array<Pick<Node, 'id' | 'type' | 'data'>> };
    edgeData1: { current: Pick<Edge, 'id' | 'type' | 'data'> | null };
    edgesDataPair: { current: Array<Pick<Edge, 'id' | 'type' | 'data'>> };
    nodeConns1: ReturnType<typeof useNodeConnections>;
    internalNode1: ReturnType<typeof useInternalNode>;
    nodesInitialized: ReturnType<typeof useNodesInitialized>;
    viewportInitialized: ReturnType<typeof useViewportInitialized>;
    initialized: ReturnType<typeof useInitialized>;
    updateInternals: ReturnType<typeof useUpdateNodeInternals>;
  };

  let {
    flowProps,
    withBackground = false,
    backgroundProps = {},
    withControls = false,
    withMiniMap = false,
    miniMapProps = {},
    withPanel = false,
    withPortals = false,
    withProvider = false,
    providerReady,
    onReady,
    onSelectionHook,
    onConnHookConnect,
    onConnHookDisconnect,
    watchNodeId = '1',
    watchEdgeId = 'e1-2',
    watchNodePair = ['1', '2'],
    watchEdgePair = ['e1-2', 'e2-3'],
  }: {
    flowProps: SvelteFlowProps<Node, Edge>;
    withBackground?: boolean;
    backgroundProps?: BackgroundProps;
    withControls?: boolean;
    withMiniMap?: boolean;
    miniMapProps?: MiniMapProps;
    withPanel?: boolean;
    withPortals?: boolean;
    withProvider?: boolean;
    providerReady?: (store: SvelteFlowStore) => void;
    onReady?: (handle: FlowHarnessHandle) => void;
    onSelectionHook?: OnSelectionChange<Node, Edge>;
    onConnHookConnect?: (connections: NodeConnection[]) => void;
    onConnHookDisconnect?: (connections: NodeConnection[]) => void;
    watchNodeId?: string;
    watchEdgeId?: string;
    watchNodePair?: string[];
    watchEdgePair?: string[];
  } = $props();
</script>

{#snippet innerContent()}
  <SvelteFlow {...flowProps}>
    {#if withBackground}
      <Background variant={BackgroundVariant.Dots} {...backgroundProps} />
    {/if}
    {#if withControls}
      <Controls />
    {/if}
    {#if withMiniMap}
      <MiniMap {...miniMapProps} />
    {/if}
    {#if withPanel}
      <Panel position="top-right"><span data-testid="harness-panel">P</span></Panel>
    {/if}
    {#if withPortals}
      <ViewportPortal target="front"><span data-testid="harness-front">F</span></ViewportPortal>
      <ViewportPortal target="back"><span data-testid="harness-back">B</span></ViewportPortal>
    {/if}
    {#if onReady || onSelectionHook || onConnHookConnect || onConnHookDisconnect}
      <HarnessProbe
        {onReady}
        {onSelectionHook}
        {onConnHookConnect}
        {onConnHookDisconnect}
        {watchNodeId}
        {watchEdgeId}
        {watchNodePair}
        {watchEdgePair}
      />
    {/if}
  </SvelteFlow>
{/snippet}

{#if withProvider}
  <SvelteFlowProvider>
    {@render innerContent()}
    {#if providerReady}
      <ProviderProbe {providerReady} />
    {/if}
  </SvelteFlowProvider>
{:else}
  {@render innerContent()}
{/if}

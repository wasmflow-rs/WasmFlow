<script lang="ts">
  import {
    useConnection,
    useEdge,
    useEdges,
    useEdgesData,
    useInitialized,
    useInternalNode,
    useNode,
    useNodeConnections,
    useNodes,
    useNodesData,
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
  } from '../../lib/index.js';
  import type { FlowHarnessHandle } from './FlowHarness.svelte';

  let {
    onReady,
    onSelectionHook,
    onConnHookConnect,
    onConnHookDisconnect,
    watchNodeId = '1',
    watchEdgeId = 'e1-2',
    watchNodePair = ['1', '2'],
    watchEdgePair = ['e1-2', 'e2-3'],
  }: {
    onReady?: (handle: FlowHarnessHandle) => void;
    onSelectionHook?: OnSelectionChange<Node, Edge>;
    onConnHookConnect?: (connections: NodeConnection[]) => void;
    onConnHookDisconnect?: (connections: NodeConnection[]) => void;
    watchNodeId?: string;
    watchEdgeId?: string;
    watchNodePair?: string[];
    watchEdgePair?: string[];
  } = $props();

  const store = useSvelteFlowStore();
  const flow = useSvelteFlow();
  const nodes = useNodes();
  // svelte-ignore state_referenced_locally
  const node1 = useNode(watchNodeId);
  const edges = useEdges();
  // svelte-ignore state_referenced_locally
  const edge1 = useEdge(watchEdgeId);
  const viewport = useViewport();
  const connection = useConnection();
  const nodeData1 = useNodesData(() => ({ nodeIds: watchNodeId }));
  const nodesDataPair = useNodesData(() => ({ nodeIds: watchNodePair }));
  const edgeData1 = useEdgesData(() => ({ edgeIds: watchEdgeId }));
  const edgesDataPair = useEdgesData(() => ({ edgeIds: watchEdgePair }));
  const nodeConns1 = useNodeConnections(() => ({
    id: watchNodeId,
    onConnect: onConnHookConnect,
    onDisconnect: onConnHookDisconnect,
  }));
  const internalNode1 = useInternalNode(() => ({ id: watchNodeId }));
  const nodesInitialized = useNodesInitialized();
  const viewportInitialized = useViewportInitialized();
  const initialized = useInitialized();
  const updateInternals = useUpdateNodeInternals();

  useOnSelectionChange(() => ({
    onChange: (params) => {
      onSelectionHook?.(params);
    },
  }));

  $effect(() => {
    onReady?.({
      store,
      flow,
      nodes,
      node1,
      edges,
      edge1,
      viewport,
      connection,
      nodeData1,
      nodesDataPair,
      edgeData1,
      edgesDataPair,
      nodeConns1,
      internalNode1,
      nodesInitialized,
      viewportInitialized,
      initialized,
      updateInternals,
    });
  });
</script>

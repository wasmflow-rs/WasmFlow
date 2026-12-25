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
  } from '../../lib/index.js';

  let { onSnapshot }: { onSnapshot: (snap: Record<string, unknown>) => void } = $props();

  const store = useSvelteFlowStore();
  const flow = useSvelteFlow();
  const nodes = useNodes();
  const firstNode = useNode('1');
  const edges = useEdges();
  const firstEdge = useEdge('e1-2');
  const viewport = useViewport();
  const connection = useConnection();
  const nodeConns = useNodeConnections(() => ({ id: '1' }));
  const nodeData = useNodesData(() => ({ nodeIds: '1' }));
  const nodesDataArr = useNodesData(() => ({ nodeIds: ['1', '2'] }));
  const edgeData = useEdgesData(() => ({ edgeIds: 'e1-2' }));
  const internalNode = useInternalNode(() => ({ id: '1' }));
  const nodesInit = useNodesInitialized();
  const vpInit = useViewportInitialized();
  const init = useInitialized();
  const updateInternals = useUpdateNodeInternals();

  let selectionEvents = $state(0);
  useOnSelectionChange(() => ({
    onChange: () => {
      selectionEvents += 1;
    },
  }));

  $effect(() => {
    onSnapshot({
      storeFlowId: store.flowId,
      nodeCount: nodes.current.length,
      firstNodeLabel: firstNode.current?.data?.label,
      edgeCount: edges.current.length,
      firstEdgeId: firstEdge.current?.id,
      viewport: { ...viewport.current },
      connectionInProgress: connection.current.inProgress,
      nodeConnCount: nodeConns.current.length,
      nodeDataLabel: nodeData.current?.data?.label,
      nodesDataCount: nodesDataArr.current.length,
      edgeDataId: edgeData.current?.id,
      hasInternalNode: Boolean(internalNode.current),
      nodesInitialized: nodesInit.current,
      viewportInitialized: vpInit.current,
      initialized: init.current,
      selectionEvents,
      hasUpdateInternals: typeof updateInternals === 'function',
      zoom: flow.getZoom(),
      objectNodes: flow.toObject().nodes.length,
      intersectingCount: flow.getIntersectingNodes({ id: '1' }).length,
      boundsWidth: flow.getNodesBounds(['1', '2']).width,
      setStoreSelection: (ids: string[]) => store.addSelectedNodes(ids),
      triggerConnection: () => {
        const fromNode = store.nodeLookup.get('1');
        if (!fromNode) return;
        store.updateConnection({
          inProgress: true,
          isValid: true,
          from: { x: 0, y: 0 },
          fromHandle: { id: null, nodeId: '1', x: 0, y: 0, width: 6, height: 6, position: 'bottom' as never, type: 'source' },
          fromPosition: 'bottom' as never,
          fromNode,
          to: { x: 100, y: 100 },
          toHandle: null,
          toPosition: 'top' as never,
          toNode: null,
          pointer: { x: 100, y: 100 },
        });
      },
      triggerSelectionRect: () => {
        store.userSelectionActive = true;
        store.selectionRect = { x: 10, y: 10, width: 200, height: 150, startX: 10, startY: 10 };
      },
      clearOverlays: () => {
        store.cancelConnection();
        store.userSelectionActive = false;
        store.selectionRect = null;
      },
      addAndDeleteNode: async () => {
        flow.addNodes({ id: 'tmp', position: { x: 500, y: 500 }, data: { label: 'Tmp' } });
        const added = Boolean(flow.getNode('tmp'));
        await flow.deleteElements({ nodes: [{ id: 'tmp' }] });
        const deleted = !flow.getNode('tmp');
        return { added, deleted };
      },
    });
  });
</script>

<div data-testid="hooks-probe">
  nodes:{nodes.current.length}|edges:{edges.current.length}|zoom:{viewport.current.zoom}
</div>

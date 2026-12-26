import { useCallback, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MarkerType,
  MiniMap,
  Panel,
  Position,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type CoordinateExtent,
  type Edge,
  type EdgeMarker,
  type Node,
  type Viewport,
} from '@wasmflow-rs/react';
import { DevToolsWidget } from './DevToolsWidget';

type Props = { colorMode: 'light' | 'dark' };

/* -------------------------------------------------------------------------- */
/* 1. ControlledUncontrolled                                                  */
/* -------------------------------------------------------------------------- */

const cuDefaultNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light' },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const cuDefaultEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
];

const cuDefaultEdgeOptions = { animated: true };

function ControlledUncontrolledInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(cuDefaultNodes);
  const [edges, , onEdgesChange] = useEdgesState(cuDefaultEdges);
  const instance = useReactFlow();

  const logToObject = () => console.log(instance.toObject());
  const resetTransform = () => void instance.setViewport({ x: 0, y: 0, zoom: 1 });

  const updateNodePositions = () => {
    instance.setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        position: { x: Math.random() * 400, y: Math.random() * 400 },
      })),
    );
  };

  const updateEdgeColors = () => {
    instance.setEdges((eds) =>
      eds.map((edge) => ({
        ...edge,
        style: { stroke: '#ff5050' },
      })),
    );
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      defaultNodes={cuDefaultNodes}
      defaultEdges={cuDefaultEdges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      defaultEdgeOptions={cuDefaultEdgeOptions}
      fitView
      colorMode={colorMode}
    >
      <Background variant={BackgroundVariant.Lines} />
      <Panel position="top-right" className="wf-p1-panel">
        <div className="wf-p1-row">
          <button type="button" onClick={resetTransform}>reset transform</button>
          <button type="button" onClick={updateNodePositions}>change pos</button>
          <button type="button" onClick={updateEdgeColors}>red edges</button>
          <button type="button" onClick={logToObject}>toObject</button>
        </div>
      </Panel>
    </WasmFlow>
  );
}

export function ControlledUncontrolledExample(props: Props) {
  return (
    <WasmFlowProvider>
      <ControlledUncontrolledInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. ControlledViewport                                                      */
/* -------------------------------------------------------------------------- */

const cvInitNodes: Node[] = [
  { id: '1a', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light', ariaLabel: 'Input Node 1' },
  { id: '2a', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light', ariaLabel: 'Default Node 2' },
  { id: '3a', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4a', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const cvInitEdges: Edge[] = [
  { id: 'e1-2', source: '1a', target: '2a', ariaLabel: undefined },
  { id: 'e1-3', source: '1a', target: '3a' },
];

function ControlledViewportInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(cvInitNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(cvInitEdges);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [viewport2, setViewport2] = useState<Viewport>({ x: 100, y: 100, zoom: 1.5 });
  const [currentViewport, setCurrentViewport] = useState(0);
  const { fitView } = useReactFlow();

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  const setter = currentViewport === 0 ? setViewport : setViewport2;

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      viewport={currentViewport === 0 ? viewport : viewport2}
      onViewportChange={setter}
      colorMode={colorMode}
    >
      <Panel position="top-left" className="wf-p1-panel">
        <div className="wf-p1-row">
          <button type="button" onClick={() => setter((vp) => ({ ...vp, y: vp.y + 10 }))}>
            update viewport
          </button>
          <button type="button" onClick={() => void fitView()}>
            fitView
          </button>
          <button type="button" onClick={() => setCurrentViewport((c) => (c === 0 ? 1 : 0))}>
            toggle viewport
          </button>
        </div>
      </Panel>
      <MiniMap />
      <Background />
      <Controls />
    </WasmFlow>
  );
}

export function ControlledViewportExample(props: Props) {
  return (
    <WasmFlowProvider>
      <ControlledViewportInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. DevTools                                                                */
/* -------------------------------------------------------------------------- */

function DevToolsInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(cvInitNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(cvInitEdges);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      fitView
      colorMode={colorMode}
    >
      <DevToolsWidget />
    </WasmFlow>
  );
}

export function DevToolsExample(props: Props) {
  return (
    <WasmFlowProvider>
      <DevToolsInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. Layouting (inline cycle-safe topological layered layout, zero dagre)    */
/* -------------------------------------------------------------------------- */

const layoutInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'input' }, position: { x: 0, y: 0 } },
  { id: '2', data: { label: 'node 2' }, position: { x: 0, y: 0 } },
  { id: '2a', data: { label: 'node 2a' }, position: { x: 0, y: 0 } },
  { id: '2b', data: { label: 'node 2b' }, position: { x: 0, y: 0 } },
  { id: '2c', data: { label: 'node 2c' }, position: { x: 0, y: 0 } },
  { id: '2d', data: { label: 'node 2d' }, position: { x: 0, y: 0 } },
  { id: '3', data: { label: 'node 3' }, position: { x: 0, y: 0 } },
  { id: '4', data: { label: 'node 4' }, position: { x: 0, y: 0 } },
  { id: '5', data: { label: 'node 5' }, position: { x: 0, y: 0 } },
  { id: '6', type: 'output', data: { label: 'output' }, position: { x: 0, y: 0 } },
  { id: '7', type: 'output', data: { label: 'output' }, position: { x: 400, y: 450 } },
];

const layoutInitialEdges: Edge[] = [
  { id: 'e12', source: '1', target: '2', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e13', source: '1', target: '3', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e22a', source: '2', target: '2a', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e22b', source: '2', target: '2b', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e22c', source: '2', target: '2c', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e2c2d', source: '2c', target: '2d', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e45', source: '4', target: '5', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e56', source: '5', target: '6', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
  { id: 'e57', source: '5', target: '7', type: 'smoothstep', markerEnd: { type: MarkerType.Arrow } },
];

const layoutNodeExtent: CoordinateExtent = [
  [0, 0],
  [1000, 1000],
];

const LAYOUT_NODE_W = 150;
const LAYOUT_NODE_H = 50;

function computeTopologicalLayout(nodes: Node[], edges: Edge[], direction: 'TB' | 'LR'): Node[] {
  const isHorizontal = direction === 'LR';
  const nodeIds = new Set(nodes.map((n) => n.id));
  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  for (const node of nodes) {
    incoming.set(node.id, []);
    outgoing.set(node.id, []);
    inDegree.set(node.id, 0);
  }

  for (const edge of edges) {
    if (edge.source === edge.target || !nodeIds.has(edge.source) || !nodeIds.has(edge.target)) {
      continue;
    }
    outgoing.get(edge.source)!.push(edge.target);
    incoming.get(edge.target)!.push(edge.source);
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1);
  }

  // Kahn's algorithm assigning longest-path rank (layer) to every node.
  const rank = new Map<string, number>();
  const queue: string[] = [];
  for (const node of nodes) {
    if ((inDegree.get(node.id) ?? 0) === 0) {
      rank.set(node.id, 0);
      queue.push(node.id);
    }
  }

  let head = 0;
  while (head < queue.length) {
    const id = queue[head++];
    const currRank = rank.get(id) ?? 0;
    for (const nextId of outgoing.get(id) ?? []) {
      rank.set(nextId, Math.max(rank.get(nextId) ?? 0, currRank + 1));
      const nextDeg = (inDegree.get(nextId) ?? 1) - 1;
      inDegree.set(nextId, nextDeg);
      if (nextDeg === 0) {
        queue.push(nextId);
      }
    }
  }

  // Cycle fallback: place any remaining unvisited nodes cleanly after their predecessors.
  if (rank.size < nodes.length) {
    for (const node of nodes) {
      if (!rank.has(node.id)) {
        const predRanks = (incoming.get(node.id) ?? []).map((p) => rank.get(p) ?? 0);
        rank.set(node.id, predRanks.length ? Math.max(...predRanks) + 1 : 0);
      }
    }
  }

  const layers = new Map<number, Node[]>();
  let maxLayer = 0;
  for (const node of nodes) {
    const r = rank.get(node.id) ?? 0;
    if (r > maxLayer) maxLayer = r;
    const bucket = layers.get(r);
    if (bucket) {
      bucket.push(node);
    } else {
      layers.set(r, [node]);
    }
  }

  // Simple barycenter ordering per layer to reduce edge crossings.
  const orderIndex = new Map<string, number>();
  for (let r = 0; r <= maxLayer; r++) {
    const bucket = layers.get(r);
    if (!bucket) continue;
    if (r > 0) {
      bucket.sort((a, b) => {
        const avg = (id: string) => {
          const preds = (incoming.get(id) ?? []).filter((p) => orderIndex.has(p));
          if (!preds.length) return Number.MAX_SAFE_INTEGER;
          return preds.reduce((sum, p) => sum + (orderIndex.get(p) ?? 0), 0) / preds.length;
        };
        return avg(a.id) - avg(b.id);
      });
    }
    bucket.forEach((n, idx) => orderIndex.set(n.id, idx));
  }

  const nodeSep = isHorizontal ? 86 : 195;
  const rankSep = isHorizontal ? 210 : 120;
  let maxCount = 1;
  for (const bucket of layers.values()) {
    if (bucket.length > maxCount) maxCount = bucket.length;
  }
  const span = (maxCount - 1) * nodeSep;

  const positions = new Map<string, { x: number; y: number }>();
  for (const [r, bucket] of layers.entries()) {
    const layerSpan = (bucket.length - 1) * nodeSep;
    const offset = (span - layerSpan) / 2;
    bucket.forEach((node, idx) => {
      const along = offset + idx * nodeSep + 40;
      const depth = r * rankSep + 40;
      const rawX = isHorizontal ? depth : along;
      const rawY = isHorizontal ? along : depth;
      positions.set(node.id, {
        x: Math.min(Math.max(rawX, layoutNodeExtent[0][0]), layoutNodeExtent[1][0] - LAYOUT_NODE_W),
        y: Math.min(Math.max(rawY, layoutNodeExtent[0][1]), layoutNodeExtent[1][1] - LAYOUT_NODE_H),
      });
    });
  }

  return nodes.map((node) => ({
    ...node,
    targetPosition: isHorizontal ? Position.Left : Position.Top,
    sourcePosition: isHorizontal ? Position.Right : Position.Bottom,
    position: positions.get(node.id) ?? node.position,
  }));
}

function LayoutingInner({ colorMode }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(layoutInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(layoutInitialEdges);
  const { fitView } = useReactFlow();

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );

  const onLayout = useCallback(
    (direction: 'TB' | 'LR') => {
      setNodes((nds) => computeTopologicalLayout(nds, edges, direction));
    },
    [edges, setNodes],
  );

  const unselect = () => {
    setNodes((nds) => nds.map((n) => ({ ...n, selected: false })));
  };

  const changeMarker = () => {
    setEdges((eds) =>
      eds.map((e) => ({
        ...e,
        markerEnd: {
          type:
            (e.markerEnd as EdgeMarker | undefined)?.type === MarkerType.Arrow
              ? MarkerType.ArrowClosed
              : MarkerType.Arrow,
        },
      })),
    );
  };

  return (
    <div className="wf-p1-layouting">
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onConnect={onConnect}
        nodeExtent={layoutNodeExtent}
        onInit={() => onLayout('TB')}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        colorMode={colorMode}
      >
        <Controls />
        <DevToolsWidget />
        <Panel position="top-right" className="wf-p1-panel">
          <div className="wf-p1-row">
            <button type="button" onClick={() => onLayout('TB')}>vertical layout</button>
            <button type="button" onClick={() => onLayout('LR')}>horizontal layout</button>
            <button type="button" onClick={unselect}>unselect nodes</button>
            <button type="button" onClick={changeMarker}>change marker</button>
            <button type="button" onClick={() => void fitView()}>fitView</button>
            <button type="button" onClick={() => void fitView({ nodes: nodes.slice(0, 2) })}>
              fitView partially
            </button>
          </div>
        </Panel>
      </WasmFlow>
    </div>
  );
}

export function LayoutingExample(props: Props) {
  return (
    <WasmFlowProvider>
      <LayoutingInner {...props} />
    </WasmFlowProvider>
  );
}

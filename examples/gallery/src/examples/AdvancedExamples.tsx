import { useCallback, useMemo, useState } from 'react';
import {
  addEdge,
  Background,
  BaseEdge,
  ConnectionMode,
  Controls,
  getBezierPath,
  MiniMap,
  PanOnScrollMode,
  Panel,
  Position,
  SelectionMode,
  useConnection,
  useEdgesState,
  useInternalNode,
  useNodesState,
  useWasmFlow,
  WasmFlow,
  type Connection,
  type Edge,
  type EdgeProps,
  type EngineMetrics,
  type Node,
} from '@wasmflow/react';

type DemoProps = { colorMode: 'light' | 'dark' };

// 8. Validation & Connection Modes
function ConnectionStatusHud() {
  const conn = useConnection();
  return (
    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
      Connection: {conn.inProgress ? `dragging (${conn.isValid === true ? 'valid' : conn.isValid === false ? 'invalid' : 'searching'})` : 'idle'}
    </div>
  );
}

export function ValidationExample({ colorMode }: DemoProps) {
  const [mode, setMode] = useState<ConnectionMode>(ConnectionMode.Strict);
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'a', position: { x: 80, y: 140 }, data: { label: 'Node A (no self / no C)' } },
    { id: 'b', position: { x: 320, y: 60 }, data: { label: 'Node B (allowed)' } },
    { id: 'c', position: { x: 320, y: 240 }, data: { label: 'Node C (blocked from A)' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const isValidConnection = useCallback((c: Connection | Edge) => {
    if (c.source === c.target) {
      return false;
    }
    if (c.source === 'a' && c.target === 'c') {
      return false;
    }
    return true;
  }, []);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      connectionMode={mode}
      isValidConnection={isValidConnection}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <Panel position="top-right" className="hud-panel">
        <strong>Connection Validation</strong>
        <div className="hud-row">
          <button type="button" className={`btn ${mode === ConnectionMode.Strict ? 'primary' : ''}`} onClick={() => setMode(ConnectionMode.Strict)}>
            Strict
          </button>
          <button type="button" className={`btn ${mode === ConnectionMode.Loose ? 'primary' : ''}`} onClick={() => setMode(ConnectionMode.Loose)}>
            Loose
          </button>
        </div>
        <ConnectionStatusHud />
      </Panel>
    </WasmFlow>
  );
}

// 9. Interactions & Selection
export function InteractionsExample({ colorMode }: DemoProps) {
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [panOnScroll, setPanOnScroll] = useState(false);
  const [selectionMode, setSelectionMode] = useState<SelectionMode>(SelectionMode.Partial);
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'i1', position: { x: 60, y: 60 }, data: { label: 'Shift+drag box select' } },
    { id: 'i2', position: { x: 260, y: 120 }, data: { label: 'Snap 20×20' } },
    { id: 'i3', position: { x: 460, y: 60 }, data: { label: 'Multi-drag ready' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'ei1-2', source: 'i1', target: 'i2' },
    { id: 'ei2-3', source: 'i2', target: 'i3' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      snapToGrid={snapToGrid}
      snapGrid={[20, 20]}
      panOnScroll={panOnScroll}
      panOnScrollMode={PanOnScrollMode.Free}
      selectionMode={selectionMode}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background gap={20} />
      <Controls />
      <Panel position="top-right" className="hud-panel">
        <strong>Interactions</strong>
        <label><input type="checkbox" checked={snapToGrid} onChange={(e) => setSnapToGrid(e.target.checked)} /> snapToGrid (20px)</label>
        <label><input type="checkbox" checked={panOnScroll} onChange={(e) => setPanOnScroll(e.target.checked)} /> panOnScroll</label>
        <div className="hud-row">
          <button type="button" className={`btn ${selectionMode === SelectionMode.Partial ? 'primary' : ''}`} onClick={() => setSelectionMode(SelectionMode.Partial)}>Partial</button>
          <button type="button" className={`btn ${selectionMode === SelectionMode.Full ? 'primary' : ''}`} onClick={() => setSelectionMode(SelectionMode.Full)}>Full</button>
        </div>
      </Panel>
    </WasmFlow>
  );
}

// 10. Save, Restore & Viewport Controls
function SaveRestorePanel() {
  const { toObject, setNodes, setEdges, setViewport, fitView, setCenter, zoomTo } = useWasmFlow();
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <Panel position="top-right" className="hud-panel">
      <strong>Save / Restore / Camera</strong>
      <div className="hud-row">
        <button type="button" className="btn primary" onClick={() => setSaved(JSON.stringify(toObject()))}>Save</button>
        <button
          type="button"
          className="btn"
          disabled={!saved}
          onClick={() => {
            if (!saved) {
              return;
            }
            const parsed = JSON.parse(saved);
            setNodes(parsed.nodes);
            setEdges(parsed.edges);
            void setViewport(parsed.viewport, { duration: 300 });
          }}
        >
          Restore
        </button>
        <button
          type="button"
          className="btn"
          onClick={() =>
            setNodes((nds) => [
              ...nds,
              {
                id: `n-${nds.length + 1}`,
                position: { x: Math.round(Math.random() * 400), y: Math.round(Math.random() * 260) },
                data: { label: `Node ${nds.length + 1}` },
              },
            ])
          }
        >
          + Node
        </button>
      </div>
      <div className="hud-row">
        <button type="button" className="btn" onClick={() => void fitView({ duration: 350, interpolate: 'smooth' })}>Fit (Smooth)</button>
        <button type="button" className="btn" onClick={() => void setCenter(200, 140, { zoom: 1.5, duration: 300, interpolate: 'linear' })}>Center (Linear)</button>
        <button type="button" className="btn" onClick={() => void zoomTo(1, { duration: 250 })}>Zoom 1x</button>
      </div>
    </Panel>
  );
}

export function SaveRestoreExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 's1', type: 'input', position: { x: 80, y: 80 }, data: { label: 'Snapshot Source' } },
    { id: 's2', type: 'output', position: { x: 300, y: 180 }, data: { label: 'Snapshot Target' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'es1-2', source: 's1', target: 's2' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <SaveRestorePanel />
    </WasmFlow>
  );
}

// 12. Interactive MiniMap
export function InteractiveMiniMapExample({ colorMode }: DemoProps) {
  const [inversePan, setInversePan] = useState(false);
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'm1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Input' } },
    { id: 'm2', position: { x: 260, y: 140 }, data: { label: 'Transform' } },
    { id: 'm3', position: { x: 540, y: 20 }, data: { label: 'Validate' } },
    { id: 'm4', type: 'output', position: { x: 760, y: 240 }, data: { label: 'Output' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'em1-2', source: 'm1', target: 'm2' },
    { id: 'em2-3', source: 'm2', target: 'm3' },
    { id: 'em3-4', source: 'm3', target: 'm4' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <MiniMap
        pannable
        zoomable
        inversePan={inversePan}
        nodeColor={(n) => (n.type === 'input' ? '#3b82f6' : n.type === 'output' ? '#10b981' : '#ff0073')}
      />
      <Panel position="top-right" className="hud-panel">
        <strong>Interactive MiniMap</strong>
        <span>Drag & scroll directly inside the MiniMap.</span>
        <label><input type="checkbox" checked={inversePan} onChange={(e) => setInversePan(e.target.checked)} /> inversePan</label>
      </Panel>
    </WasmFlow>
  );
}

// 13. Floating Edges
function FloatingEdge({ id, source, target, markerEnd }: EdgeProps) {
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  if (!sourceNode || !targetNode) {
    return null;
  }
  const sw = sourceNode.measured.width ?? 150;
  const sh = sourceNode.measured.height ?? 40;
  const tw = targetNode.measured.width ?? 150;
  const th = targetNode.measured.height ?? 40;
  const sx = sourceNode.internals.positionAbsolute.x + sw / 2;
  const sy = sourceNode.internals.positionAbsolute.y + sh / 2;
  const tx = targetNode.internals.positionAbsolute.x + tw / 2;
  const ty = targetNode.internals.positionAbsolute.y + th / 2;
  const dx = tx - sx;
  const dy = ty - sy;
  const sourcePosition = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? Position.Right : Position.Left) : dy > 0 ? Position.Bottom : Position.Top;
  const targetPosition = sourcePosition === Position.Left ? Position.Right : sourcePosition === Position.Right ? Position.Left : sourcePosition === Position.Top ? Position.Bottom : Position.Top;

  const [path] = getBezierPath({
    sourceX: sx,
    sourceY: sy,
    sourcePosition,
    targetX: tx,
    targetY: ty,
    targetPosition,
  });

  return <BaseEdge id={id} path={path} markerEnd={markerEnd} />;
}

const floatingEdgeTypes = { floating: FloatingEdge };

export function FloatingEdgesExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'f1', position: { x: 120, y: 120 }, data: { label: 'Drag around' } },
    { id: 'f2', position: { x: 380, y: 200 }, data: { label: 'Dynamic Center' } },
    { id: 'f3', position: { x: 240, y: 320 }, data: { label: 'Proximity r=60' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'ef1-2', source: 'f1', target: 'f2', type: 'floating' },
    { id: 'ef2-3', source: 'f2', target: 'f3', type: 'floating' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      edgeTypes={floatingEdgeTypes}
      connectionRadius={60}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge({ ...c, type: 'floating' } as Edge, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
    </WasmFlow>
  );
}

// 14. Keyboard & A11y
export function A11yExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'k1', position: { x: 120, y: 120 }, data: { label: 'Tab → Enter → Arrows' }, ariaLabel: 'First accessible node' },
    { id: 'k2', position: { x: 360, y: 220 }, data: { label: 'Press Delete to remove' }, ariaLabel: 'Second accessible node' },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'ek1-2', source: 'k1', target: 'k2', ariaLabel: 'Edge from First to Second node' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <Panel position="top-right" className="hud-panel">
        <strong>Keyboard Accessibility</strong>
        <span>Tab to focus, Enter/Space to select, Arrow keys to move, Shift+Arrow for 4x step, Delete to remove, Escape to cancel.</span>
      </Panel>
    </WasmFlow>
  );
}

// 15. Stress Test (WASM SpatialGrid Benchmark)
function buildGrid(count: number): { nodes: Node[]; edges: Edge[] } {
  const cols = Math.ceil(Math.sqrt(count));
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  for (let i = 0; i < count; i++) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    nodes.push({
      id: `n-${i}`,
      position: { x: col * 190, y: row * 90 },
      data: { label: `WASM #${i}` },
      measured: { width: 150, height: 42 },
    });
    if (col > 0) {
      edges.push({
        id: `e-${i - 1}-${i}`,
        source: `n-${i - 1}`,
        target: `n-${i}`,
      });
    }
  }
  return { nodes, edges };
}

function MetricsHud({ count, setCount, cull, setCull }: { count: number; setCount: (n: number) => void; cull: boolean; setCull: (b: boolean) => void }) {
  const { getEngineMetrics, fitView } = useWasmFlow();
  const [metrics, setMetrics] = useState<EngineMetrics | null>(null);

  return (
    <Panel position="top-right" className="hud-panel">
      <strong>Rust/WASM Stress Benchmark</strong>
      <div className="hud-row">
        {[200, 500, 1000, 2000].map((n) => (
          <button key={n} type="button" className={`btn ${count === n ? 'primary' : ''}`} onClick={() => setCount(n)}>
            {n}
          </button>
        ))}
      </div>
      <label>
        <input type="checkbox" checked={cull} onChange={(e) => setCull(e.target.checked)} /> onlyRenderVisibleElements (SpatialGrid)
      </label>
      <div className="hud-row">
        <button type="button" className="btn" onClick={() => setMetrics(getEngineMetrics())}>Refresh Telemetry</button>
        <button type="button" className="btn" onClick={() => void fitView({ duration: 250 })}>Fit All</button>
      </div>
      {metrics && (
        <div style={{ fontFamily: 'monospace', fontSize: 11 }}>
          nodes: {metrics.nodeCount} (visible: {metrics.visibleNodeCount})<br />
          edges: {metrics.edgeCount} (visible: {metrics.visibleEdgeCount})<br />
          zoom: {metrics.zoom.toFixed(2)} | adopt: {metrics.lastAdoptMs.toFixed(2)}ms
        </div>
      )}
    </Panel>
  );
}

export function StressTestExample({ colorMode }: DemoProps) {
  const [count, setCount] = useState(500);
  const [cull, setCull] = useState(true);
  const initial = useMemo(() => buildGrid(count), [count]);
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>(initial.edges);

  const handleSetCount = useCallback(
    (nextCount: number) => {
      const next = buildGrid(nextCount);
      setCount(nextCount);
      setNodes(next.nodes);
      setEdges(next.edges);
    },
    [setNodes, setEdges],
  );

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      minZoom={0.1}
      onlyRenderVisibleElements={cull}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      colorMode={colorMode}
      defaultViewport={{ x: 20, y: 20, zoom: 0.7 }}
    >
      <Background />
      <Controls />
      <MiniMap />
      <MetricsHud count={count} setCount={handleSetCount} cull={cull} setCull={setCull} />
    </WasmFlow>
  );
}

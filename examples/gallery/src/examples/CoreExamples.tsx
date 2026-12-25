import { useCallback, useState } from 'react';
import {
  addEdge,
  Background,
  BackgroundVariant,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  EdgeToolbar,
  getBezierPath,
  Handle,
  MarkerType,
  MiniMap,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
  reconnectEdge,
  useEdgesState,
  useNodesData,
  useNodesState,
  useWasmFlow,
  WasmFlow,
  type Connection,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeProps,
  type ZIndexMode,
} from '@wasmflow/react';

type DemoProps = { colorMode: 'light' | 'dark' };

// 1. Overview
export function OverviewExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: '1', type: 'input', position: { x: 250, y: 30 }, data: { label: 'WasmFlow Input' } },
    { id: '2', position: { x: 80, y: 150 }, data: { label: 'Rust SpatialGrid' } },
    { id: '3', position: { x: 420, y: 150 }, data: { label: 'Zero-D3 PanZoom' } },
    { id: '4', position: { x: 250, y: 280 }, data: { label: 'SVG Path Engine' } },
    { id: '5', type: 'output', position: { x: 250, y: 400 }, data: { label: 'React Bindings' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'e1-2', source: '1', target: '2', animated: true, markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e1-3', source: '1', target: '3', type: 'smoothstep', label: 'wasm-bindgen' },
    { id: 'e2-4', source: '2', target: '4', type: 'step', markerEnd: { type: MarkerType.Arrow } },
    { id: 'e3-4', source: '3', target: '4', type: 'simplebezier', animated: true },
    { id: 'e4-5', source: '4', target: '5', type: 'straight', label: '60 FPS', markerEnd: { type: MarkerType.ArrowClosed, color: '#ff0073' }, style: { stroke: '#ff0073', strokeWidth: 2 } },
  ]);

  const onConnect = useCallback((c: Connection) => setEdges((eds) => addEdge(c, eds)), [setEdges]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      colorMode={colorMode}
      fitView
    >
      <Background variant={BackgroundVariant.Dots} gap={18} />
      <Controls />
      <MiniMap />
      <Panel position="top-right" className="hud-panel">
        <strong>Overview</strong>
        <span>Drag nodes, pan/zoom canvas, or connect handles.</span>
      </Panel>
    </WasmFlow>
  );
}

// 2. Edge Types & Labels
function DeletableButtonEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  label,
}: EdgeProps) {
  const { setEdges } = useWasmFlow();
  const [path, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={path} markerEnd={markerEnd} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            pointerEvents: 'all',
          }}
        >
          {label ? <span className="toolbar-pill">{label}</span> : null}
          <button
            type="button"
            className="edge-delete-btn"
            aria-label="Delete edge"
            onClick={() => setEdges((eds) => eds.filter((e) => e.id !== id))}
          >
            ×
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

const edgeTypesDemo = { button: DeletableButtonEdge };

export function EdgeTypesExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 's', type: 'input', position: { x: 40, y: 200 }, sourcePosition: Position.Right, data: { label: 'Source' } },
    { id: 't1', type: 'output', position: { x: 440, y: 20 }, targetPosition: Position.Left, data: { label: 'Bezier' } },
    { id: 't2', type: 'output', position: { x: 440, y: 110 }, targetPosition: Position.Left, data: { label: 'SimpleBezier' } },
    { id: 't3', type: 'output', position: { x: 440, y: 200 }, targetPosition: Position.Left, data: { label: 'SmoothStep' } },
    { id: 't4', type: 'output', position: { x: 440, y: 290 }, targetPosition: Position.Left, data: { label: 'Step' } },
    { id: 't5', type: 'output', position: { x: 440, y: 380 }, targetPosition: Position.Left, data: { label: 'Straight' } },
    { id: 't6', type: 'output', position: { x: 440, y: 470 }, targetPosition: Position.Left, data: { label: 'Custom Button Edge' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'e1', source: 's', target: 't1', type: 'default', label: 'Bezier', markerEnd: { type: MarkerType.ArrowClosed } },
    { id: 'e2', source: 's', target: 't2', type: 'simplebezier', label: 'SimpleBezier' },
    { id: 'e3', source: 's', target: 't3', type: 'smoothstep', label: 'SmoothStep', pathOptions: { borderRadius: 12 } },
    { id: 'e4', source: 's', target: 't4', type: 'step', label: 'Step', markerEnd: { type: MarkerType.Arrow } },
    { id: 'e5', source: 's', target: 't5', type: 'straight', label: 'Straight', animated: true },
    { id: 'e6', source: 's', target: 't6', type: 'button', label: 'Click ×', markerEnd: { type: MarkerType.ArrowClosed, color: '#ff0073' } },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      edgeTypes={edgeTypesDemo}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background variant={BackgroundVariant.Lines} gap={24} />
      <Controls />
    </WasmFlow>
  );
}

// 3. Custom Nodes & Drag Handle
function ControlNode({ id, data }: NodeProps) {
  const { updateNodeData } = useWasmFlow();
  const color = String(data.color ?? '#ff0073');
  const value = Number(data.value ?? 50);

  return (
    <div className="custom-node-card">
      <div className="custom-drag-handle">⋮⋮ Drag Handle Only</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <label className="nodrag" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>Accent</span>
          <input
            type="color"
            value={color}
            onChange={(e) => updateNodeData(id, { color: e.target.value })}
          />
        </label>
        <label className="nodrag" style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span>Value: {value}</span>
          <input
            type="range"
            min={0}
            max={100}
            value={value}
            onChange={(e) => updateNodeData(id, { value: Number(e.target.value) })}
          />
        </label>
      </div>
      <Handle type="source" position={Position.Right} id="out" />
    </div>
  );
}

function ReceiverNode() {
  const upstream = useNodesData('ctrl') as { data: { color?: string; value?: number } } | null;
  const color = upstream?.data?.color ?? '#ff0073';
  const value = upstream?.data?.value ?? 50;

  return (
    <div className="custom-node-card" style={{ borderColor: color, borderWidth: 2 }}>
      <Handle type="target" position={Position.Left} id="in" />
      <div style={{ fontWeight: 700, marginBottom: 6 }}>Live useNodesData()</div>
      <div style={{ height: 10, background: 'var(--surface-muted)', borderRadius: 99, overflow: 'hidden' }}>
        <div style={{ width: `${value}%`, height: '100%', background: color }} />
      </div>
      <div style={{ marginTop: 4, color: 'var(--text-muted)' }}>Received value: {value}</div>
    </div>
  );
}

const customNodeTypes = { control: ControlNode, receiver: ReceiverNode };

export function CustomNodesExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'ctrl', type: 'control', dragHandle: '.custom-drag-handle', position: { x: 80, y: 120 }, data: { color: '#ff0073', value: 65 } },
    { id: 'recv', type: 'receiver', position: { x: 380, y: 140 }, data: {} },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'e-ctrl-recv', source: 'ctrl', sourceHandle: 'out', target: 'recv', targetHandle: 'in', animated: true },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={customNodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
    </WasmFlow>
  );
}

// 4. Subflows & Z-Index
export function SubflowsExample({ colorMode }: DemoProps) {
  const [zIndexMode, setZIndexMode] = useState<ZIndexMode>('auto');
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'g1', type: 'group', position: { x: 40, y: 40 }, style: { width: 320, height: 240 }, data: { label: 'Group A' } },
    { id: 'c1', parentId: 'g1', extent: 'parent', position: { x: 24, y: 24 }, data: { label: 'Clamped Child' } },
    { id: 'c2', parentId: 'g1', expandParent: true, position: { x: 140, y: 130 }, data: { label: 'Expand-Parent Child' } },
    { id: 'g2', type: 'group', position: { x: 280, y: 160 }, style: { width: 260, height: 200 }, data: { label: 'Group B' } },
    { id: 'c3', parentId: 'g2', position: { x: 40, y: 60 }, data: { label: 'Subflow B Node' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'ec1-c2', source: 'c1', target: 'c2' },
    { id: 'ec2-c3', source: 'c2', target: 'c3', animated: true },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      zIndexMode={zIndexMode}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <Panel position="top-right" className="hud-panel">
        <strong>zIndexMode</strong>
        <div className="hud-row">
          {(['auto', 'basic', 'manual'] as ZIndexMode[]).map((m) => (
            <button
              key={m}
              type="button"
              className={`btn ${zIndexMode === m ? 'primary' : ''}`}
              onClick={() => setZIndexMode(m)}
            >
              {m}
            </button>
          ))}
        </div>
      </Panel>
    </WasmFlow>
  );
}

// 5. Node Resizer
function ResizableCard({ data, selected }: NodeProps) {
  return (
    <>
      <NodeResizer
        isVisible={selected || Boolean(data.alwaysVisible)}
        minWidth={110}
        minHeight={60}
        keepAspectRatio={Boolean(data.keepAspectRatio)}
        color="#ff0073"
      />
      <Handle type="target" position={Position.Left} />
      <div style={{ padding: 8, fontSize: 12 }}>
        <strong>{String(data.label)}</strong>
        <div style={{ color: 'var(--text-muted)', marginTop: 4 }}>
          {data.keepAspectRatio ? 'Aspect locked' : 'Free resize'}
        </div>
      </div>
      <Handle type="source" position={Position.Right} />
    </>
  );
}

const resizerNodeTypes = { resizable: ResizableCard };

export function NodeResizerExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'r1', type: 'resizable', position: { x: 80, y: 120 }, width: 180, height: 90, selected: true, data: { label: 'Selected Resizable', alwaysVisible: true } },
    { id: 'r2', type: 'resizable', position: { x: 360, y: 120 }, width: 180, height: 120, data: { label: 'Keep Aspect Ratio', keepAspectRatio: true, alwaysVisible: true } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'er1-r2', source: 'r1', target: 'r2' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={resizerNodeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
    </WasmFlow>
  );
}

// 6. Node & Edge Toolbars
function ToolbarNode({ id, data }: NodeProps) {
  const { updateNodeData, deleteElements } = useWasmFlow();
  const pos = (data.toolbarPosition as Position) ?? Position.Top;
  return (
    <>
      <NodeToolbar isVisible position={pos} offset={12}>
        <div className="toolbar-pill">
          <button type="button" className="btn" onClick={() => updateNodeData(id, { count: Number(data.count ?? 0) + 1 })}>
            +1
          </button>
          <button type="button" className="btn" onClick={() => void deleteElements({ nodes: [{ id }] })}>
            Delete
          </button>
        </div>
      </NodeToolbar>
      <Handle type="target" position={Position.Left} />
      <div>
        <strong>{String(data.label)}</strong>
        <div>Clicks: {Number(data.count ?? 0)}</div>
      </div>
      <Handle type="source" position={Position.Right} />
    </>
  );
}

function ToolbarEdge(props: EdgeProps) {
  const { setEdges } = useWasmFlow();
  const [path, lx, ly] = getBezierPath({
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition,
  });
  return (
    <>
      <BaseEdge {...props} path={path} />
      <EdgeToolbar edgeId={props.id} x={lx} y={ly} isVisible>
        <div className="toolbar-pill">
          <span>Edge Toolbar</span>
          <button type="button" className="btn" onClick={() => setEdges((eds) => eds.filter((e) => e.id !== props.id))}>
            Remove
          </button>
        </div>
      </EdgeToolbar>
    </>
  );
}

const toolbarNodeTypes = { toolbarNode: ToolbarNode };
const toolbarEdgeTypes = { toolbarEdge: ToolbarEdge };

export function ToolbarsExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 't1', type: 'toolbarNode', position: { x: 80, y: 180 }, data: { label: 'Top Toolbar', toolbarPosition: Position.Top, count: 0 } },
    { id: 't2', type: 'toolbarNode', position: { x: 420, y: 180 }, data: { label: 'Bottom Toolbar', toolbarPosition: Position.Bottom, count: 0 } },
  ]);
  const [edges, , onEdgesChange] = useEdgesState<Edge>([
    { id: 'te1', source: 't1', target: 't2', type: 'toolbarEdge' },
  ]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      nodeTypes={toolbarNodeTypes}
      edgeTypes={toolbarEdgeTypes}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
    </WasmFlow>
  );
}

// 7. Reconnect Edges
export function ReconnectEdgeExample({ colorMode }: DemoProps) {
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: '1', type: 'input', position: { x: 250, y: 20 }, data: { label: 'Source 1' } },
    { id: '2', position: { x: 100, y: 180 }, data: { label: 'Target A' } },
    { id: '3', position: { x: 400, y: 180 }, data: { label: 'Target B' } },
    { id: '4', type: 'output', position: { x: 250, y: 320 }, data: { label: 'Target C' } },
  ]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([
    { id: 'e1-2', source: '1', target: '2', label: 'Drag my endpoint', reconnectable: true },
  ]);

  const onReconnect = useCallback(
    (oldEdge: Edge, newConnection: Connection) => {
      setEdges((eds) => reconnectEdge(oldEdge, newConnection, eds));
    },
    [setEdges],
  );

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onReconnect={onReconnect}
      onConnect={(c) => setEdges((eds) => addEdge(c, eds))}
      edgesReconnectable
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <Panel position="top-right" className="hud-panel">
        <strong>Edge Reconnection</strong>
        <span>Hover near an edge endpoint and drag it to another handle.</span>
      </Panel>
    </WasmFlow>
  );
}

// 11. Backgrounds
export function BackgroundsExample({ colorMode }: DemoProps) {
  const [variant, setVariant] = useState<'dots' | 'lines' | 'cross' | 'blueprint'>('blueprint');
  const [nodes, , onNodesChange] = useNodesState<Node>([
    { id: 'b1', position: { x: 180, y: 140 }, data: { label: 'Switch grid variant ↗' } },
  ]);

  return (
    <WasmFlow nodes={nodes} onNodesChange={onNodesChange} colorMode={colorMode} fitView>
      {variant === 'blueprint' ? (
        <>
          <Background id="minor" variant={BackgroundVariant.Lines} gap={16} color={colorMode === 'dark' ? '#1e293b' : '#e2e8f0'} />
          <Background id="major" variant={BackgroundVariant.Lines} gap={80} lineWidth={1.5} color={colorMode === 'dark' ? '#334155' : '#cbd5e1'} />
        </>
      ) : (
        <Background variant={variant} gap={22} size={variant === 'cross' ? 8 : 2} />
      )}
      <Controls />
      <Panel position="top-right" className="hud-panel">
        <strong>Background Variant</strong>
        <div className="hud-row">
          {(['dots', 'lines', 'cross', 'blueprint'] as const).map((v) => (
            <button key={v} type="button" className={`btn ${variant === v ? 'primary' : ''}`} onClick={() => setVariant(v)}>
              {v}
            </button>
          ))}
        </div>
      </Panel>
    </WasmFlow>
  );
}

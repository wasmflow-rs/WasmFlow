import { memo, useCallback, useEffect, useState, type ChangeEvent, type CSSProperties, type MouseEvent } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Panel,
  Position,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  applyNodeChanges,
  useEdgesState,
  useNodesState,
  useOnViewportChange,
  type Connection,
  type Edge,
  type MiniMapNodeProps,
  type Node,
  type NodeProps,
  type NodeTypes,
  type OnBeforeDelete,
  type OnConnect,
  type OnInit,
  type OnNodeDrag,
  type OnNodesChange,
  type SnapGrid,
  type Viewport,
  type WasmFlowInstance,
} from '@wasmflow-rs/react';
import { DevToolsWidget } from './DevToolsWidget';

type Props = { colorMode: 'light' | 'dark' };

/* -------------------------------------------------------------------------- */
/* 1. BrokenNodes                                                             */
/* -------------------------------------------------------------------------- */

const brokenNodesInit: Node[] = [
  { id: '1a', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light', ariaLabel: 'Input Node 1' },
  { id: '2a', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light', ariaLabel: 'Default Node 2' },
  { id: '3a', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4a', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const brokenEdgesInit: Edge[] = [
  { id: 'e1-2', source: '1a', target: '2a', ariaLabel: undefined },
  { id: 'e1-3', source: '1a', target: '3a' },
];

const noop = () => {};

function BrokenNodesInner({ colorMode }: Props) {
  const [nodes, setNodes] = useState(brokenNodesInit);
  const [edges, setEdges] = useState(brokenEdgesInit);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [],
  );

  const onNodeDrag: OnNodeDrag = useCallback((_, node) => {
    if (Number.isNaN(node.position.x) || Number.isNaN(node.position.y)) {
      console.log('received NaN', node.position);
    }
    setNodes((nds) =>
      nds.map((item) =>
        item.id === node.id
          ? { ...item, position: { x: node.position.x, y: node.position.y } }
          : item,
      ),
    );
  }, []);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={noop}
      onEdgesChange={noop}
      onConnect={onConnect}
      onNodeDrag={onNodeDrag}
      colorMode={colorMode}
    />
  );
}

export function BrokenNodesExample(props: Props) {
  return (
    <WasmFlowProvider>
      <BrokenNodesInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. CustomMiniMapNode                                                       */
/* -------------------------------------------------------------------------- */

const cmNodeClick = (_: MouseEvent, node: Node) => console.log('click', node);
const cmNodeDragStop: OnNodeDrag = (_, node) => console.log('drag stop', node);
const cmOnInit = (instance: WasmFlowInstance) => console.log('flow loaded:', instance);

function CustomMiniMapCircleNode({ x, y, width, height }: MiniMapNodeProps) {
  return (
    <circle
      cx={x + width / 2}
      cy={y + height / 2}
      r={Math.max(width, height) / 2}
      fill="#ffcc00"
    />
  );
}

function CustomMiniMapNodeInner({ colorMode }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [hideAllNodes, setHideAllNodes] = useState(false);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((els) => addEdge(params, els)),
    [setEdges],
  );

  const addRandomNode = () => {
    const nodeId = (nodes.length + 1).toString();
    const newNode: Node = {
      id: nodeId,
      data: { label: `Node: ${nodeId}` },
      position: {
        x: Math.random() * 550,
        y: Math.random() * 350,
      },
      hidden: hideAllNodes,
    };
    setNodes((nds) => nds.concat(newNode));
  };

  const toggleHideAllNodes = () => {
    setHideAllNodes((prev) => {
      const next = !prev;
      setNodes((nds) => nds.map((n) => ({ ...n, hidden: next })));
      setEdges((eds) => eds.map((e) => ({ ...e, hidden: next })));
      return next;
    });
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onInit={cmOnInit}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={cmNodeClick}
      onConnect={onConnect}
      onNodeDragStop={cmNodeDragStop}
      onlyRenderVisibleElements
      colorMode={colorMode}
    >
      <Controls />
      <Background variant={BackgroundVariant.Lines} />
      <MiniMap nodeComponent={CustomMiniMapCircleNode} />
      <Panel position="top-left" className="wf-p1-panel">
        <div className="wf-p1-row">
          <button type="button" onClick={addRandomNode}>add node</button>
          <button type="button" onClick={toggleHideAllNodes}>
            {hideAllNodes ? 'show all nodes' : 'hide all nodes'}
          </button>
        </div>
      </Panel>
    </WasmFlow>
  );
}

export function CustomMiniMapNodeExample(props: Props) {
  return (
    <WasmFlowProvider>
      <CustomMiniMapNodeInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. CustomNode                                                              */
/* -------------------------------------------------------------------------- */

type ColorSelectorNodeData = {
  color: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
};

type ColorSelectorNodeType = Node<ColorSelectorNodeData, 'selectorNode'>;

const targetHandleStyle: CSSProperties = { background: '#555' };
const sourceHandleStyleA: CSSProperties = { ...targetHandleStyle, top: 10 };
const sourceHandleStyleB: CSSProperties = { ...targetHandleStyle, bottom: 10, top: 'auto' };

const ColorSelectorNode = memo(function ColorSelectorNode({
  data,
  isConnectable,
}: NodeProps<ColorSelectorNodeType>) {
  const onStart = useCallback((viewport: Viewport) => console.log('onStart', viewport), []);
  const onChange = useCallback((viewport: Viewport) => console.log('onChange', viewport), []);
  const onEnd = useCallback((viewport: Viewport) => console.log('onEnd', viewport), []);

  useOnViewportChange({ onStart, onChange, onEnd });

  return (
    <div style={{ background: '#fff', color: '#111', borderRadius: 4, padding: 4 }}>
      <Handle
        type="target"
        position={Position.Left}
        style={targetHandleStyle}
        onConnect={(params) => console.log('handle onConnect', params)}
      />
      <div style={{ marginBottom: 4 }}>
        Custom Color Picker Node: <strong>{data.color}</strong>
      </div>
      <input
        className="nodrag nokey"
        type="color"
        onChange={data.onChange}
        defaultValue={data.color}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="a"
        style={sourceHandleStyleA}
        isConnectable={isConnectable}
        onMouseDown={(e) => console.log('You trigger mousedown event', e)}
      />
      <Handle
        type="source"
        position={Position.Right}
        id="b"
        style={sourceHandleStyleB}
        isConnectable={isConnectable}
      />
    </div>
  );
});

const customNodeInitBgColor = '#1A192B';
const customNodeConnectionLineStyle: CSSProperties = { stroke: '#fff' };
const customNodeSnapGrid: SnapGrid = [16, 16];
const customNodeTypes: NodeTypes = {
  selectorNode: ColorSelectorNode,
};
const customNodeOnInit: OnInit<Node, Edge> = (instance) => console.log('flow loaded:', instance);

function CustomNodeInner({ colorMode }: Props) {
  const [nodes, setNodes] = useState<Node[]>([]);
  const onNodesChange: OnNodesChange<Node> = useCallback(
    (changes) => setNodes((nds) => applyNodeChanges(changes, nds)),
    [],
  );
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [bgColor, setBgColor] = useState(customNodeInitBgColor);

  useEffect(() => {
    const onChange = (event: ChangeEvent<HTMLInputElement>) => {
      const color = event.target.value;
      setBgColor(color);
      setNodes((nds) =>
        nds.map((node) => {
          if (node.id !== '2' || node.type !== 'selectorNode') {
            return node;
          }
          return {
            ...node,
            data: { ...node.data, color },
          };
        }),
      );
    };

    setNodes([
      {
        id: '1',
        type: 'input',
        data: { label: 'An input node' },
        position: { x: 0, y: 50 },
        sourcePosition: Position.Right,
      },
      {
        id: '2',
        type: 'selectorNode',
        data: { onChange, color: customNodeInitBgColor },
        style: { border: '1px solid #777', padding: 10 },
        position: { x: 250, y: 50 },
      },
      {
        id: '3',
        type: 'output',
        data: { label: 'Output A' },
        position: { x: 550, y: 25 },
        targetPosition: Position.Left,
      },
      {
        id: '4',
        type: 'output',
        data: { label: 'Output B' },
        position: { x: 550, y: 100 },
        targetPosition: Position.Left,
      },
    ]);

    setEdges([
      { id: 'e1-2', source: '1', target: '2', animated: true, style: { stroke: '#fff' } },
      { id: 'e2a-3', source: '2', sourceHandle: 'a', target: '3', animated: true, style: { stroke: '#fff' } },
      { id: 'e2b-4', source: '2', sourceHandle: 'b', target: '4', animated: true, style: { stroke: '#fff' } },
    ]);
  }, [setEdges]);

  const onConnect: OnConnect = useCallback(
    (connection) =>
      setEdges((eds) => addEdge({ ...connection, animated: true, style: { stroke: '#fff' } }, eds)),
    [setEdges],
  );

  const onBeforeDelete: OnBeforeDelete = useCallback(async () => true, []);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={cmNodeClick}
      onConnect={onConnect}
      onNodeDragStop={cmNodeDragStop}
      onInit={customNodeOnInit}
      nodeTypes={customNodeTypes}
      connectionLineStyle={customNodeConnectionLineStyle}
      snapToGrid
      snapGrid={customNodeSnapGrid}
      fitView
      minZoom={0.3}
      maxZoom={2}
      onBeforeDelete={onBeforeDelete}
      colorMode={colorMode}
    >
      <MiniMap
        nodeStrokeColor={(n) => {
          if (n.type === 'input') return '#0041d0';
          if (n.type === 'selectorNode') return bgColor;
          if (n.type === 'output') return '#ff0072';
          return '#eee';
        }}
        nodeColor={(n) => (n.type === 'selectorNode' ? bgColor : '#fff')}
      />
      <Controls />
      <Background bgColor={bgColor} />
    </WasmFlow>
  );
}

export function CustomNodeExample(props: Props) {
  return (
    <WasmFlowProvider>
      <CustomNodeInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. DefaultNodeOverwrite                                                    */
/* -------------------------------------------------------------------------- */

const dnoInitialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, type: 'unregistered', position: { x: 100, y: 100 }, className: 'light' },
];

function OverwrittenDefaultNode(_: NodeProps) {
  return <div>Custom node</div>;
}

const dnoNodeTypes: NodeTypes = {
  default: OverwrittenDefaultNode,
};

export function DefaultNodeOverwriteExample({ colorMode }: Props) {
  return (
    <WasmFlowProvider>
      <WasmFlow defaultNodes={dnoInitialNodes} nodeTypes={dnoNodeTypes} fitView colorMode={colorMode}>
        <Background variant={BackgroundVariant.Lines} />
      </WasmFlow>
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. DetachedHandle                                                          */
/* -------------------------------------------------------------------------- */

const detachedInitialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 50, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 450, y: 100 } },
];

function DetachedHandleNode(_: NodeProps) {
  return (
    <>
      <Handle type="target" position={Position.Left} />
      <div>Custom node</div>
      <Handle type="source" position={Position.Right}>
        <button type="button" className="wf-p1-detached-handle" aria-label="Drag handle">
          -&gt;
        </button>
      </Handle>
    </>
  );
}

const detachedNodeTypes: NodeTypes = {
  default: DetachedHandleNode,
};

export function DetachedHandleExample({ colorMode }: Props) {
  return (
    <WasmFlowProvider>
      <WasmFlow
        defaultNodes={detachedInitialNodes}
        defaultEdges={[]}
        connectionRadius={10}
        nodeTypes={detachedNodeTypes}
        fitView
        colorMode={colorMode}
      >
        <Background variant={BackgroundVariant.Lines} />
      </WasmFlow>
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. DragHandle                                                              */
/* -------------------------------------------------------------------------- */

const dhLabelStyle: CSSProperties = {
  display: 'flex',
  alignItems: 'center',
};

const dhHandleStyle: CSSProperties = {
  display: 'inline-block',
  width: 25,
  height: 25,
  backgroundColor: 'teal',
  marginLeft: 6,
  borderRadius: '50%',
  cursor: 'grab',
};

const DragHandleNode = memo(function DragHandleNode() {
  return (
    <>
      <Handle
        type="target"
        position={Position.Left}
        onConnect={(params) => console.log('handle onConnect', params)}
      />
      <div style={dhLabelStyle}>
        Only draggable here -&gt; <span className="custom-drag-handle" style={dhHandleStyle} />
      </div>
      <Handle type="source" position={Position.Right} />
    </>
  );
});

const dragHandleNodeTypes: NodeTypes = {
  dragHandleNode: DragHandleNode,
};

const dragHandleInitialNodes: Node[] = [
  {
    id: '2',
    type: 'dragHandleNode',
    dragHandle: '.custom-drag-handle',
    style: { border: '1px solid #ddd', padding: '20px 40px', borderRadius: 6 },
    position: { x: 200, y: 200 },
    data: {},
  },
];

function DragHandleInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(dragHandleInitialNodes);
  const [edges] = useEdgesState<Edge>([]);

  return (
    <WasmFlow
      nodes={nodes}
      onNodesChange={onNodesChange}
      edges={edges}
      nodeTypes={dragHandleNodeTypes}
      onNodeClick={cmNodeClick}
      nodeDragThreshold={0}
      colorMode={colorMode}
    />
  );
}

export function DragHandleExample(props: Props) {
  return (
    <WasmFlowProvider>
      <DragHandleInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Hidden                                                                  */
/* -------------------------------------------------------------------------- */

const hiddenInitialNodes: Node[] = [
  { id: '1', type: 'input', hidden: true, data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', hidden: true, data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', hidden: true, data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  { id: '4', hidden: true, data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
];

const hiddenInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e3-4', source: '3', target: '4' },
];

function HiddenInner({ colorMode }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(hiddenInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(hiddenInitialEdges);
  const [isHidden, setIsHidden] = useState(true);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );

  useEffect(() => {
    setNodes((els) => els.map((e) => ({ ...e, hidden: isHidden })));
    setEdges((els) => els.map((e) => ({ ...e, hidden: isHidden })));
  }, [isHidden, setEdges, setNodes]);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onConnect={onConnect}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      colorMode={colorMode}
    >
      <MiniMap />
      <Controls />
      <DevToolsWidget position="top-right" />
      <Panel position="top-left" className="wf-p1-panel">
        <label htmlFor="wf-p1-ishidden">
          <input
            id="wf-p1-ishidden"
            type="checkbox"
            checked={isHidden}
            onChange={(event) => setIsHidden(event.target.checked)}
          />
          isHidden
        </label>
      </Panel>
    </WasmFlow>
  );
}

export function HiddenExample(props: Props) {
  return (
    <WasmFlowProvider>
      <HiddenInner {...props} />
    </WasmFlowProvider>
  );
}

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type DragEvent,
  type MouseEvent as ReactMouseEvent,
  type WheelEvent,
} from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  PanOnScrollMode,
  Panel,
  SelectionMode,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  useReactFlowStoreApi,
  type Connection,
  type Edge,
  type Node,
  type NodeMouseHandler,
  type NodeOrigin,
  type OnConnect,
  type OnConnectEnd,
  type OnConnectStart,
  type OnNodeDrag,
  type Viewport,
  type WasmFlowInstance,
} from '@wasmflow-rs/react';

type Props = { colorMode: 'light' | 'dark' };

/* -------------------------------------------------------------------------- */
/* 1. AddNodeOnEdgeDrop                                                       */
/* -------------------------------------------------------------------------- */

const edgeDropInitialNodes: Node[] = [
  { id: '0', type: 'input', data: { label: 'Node' }, position: { x: 0, y: 50 } },
];

function AddNodeOnEdgeDropInner({ colorMode }: Props) {
  const nextIdRef = useRef(1);
  const connectingNodeId = useRef<string | null>(null);
  const [nodes, setNodes, onNodesChange] = useNodesState(edgeDropInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const { screenToFlowPosition } = useReactFlow();

  const onConnect: OnConnect = useCallback(
    (params) => {
      connectingNodeId.current = null;
      setEdges((eds) => addEdge(params, eds));
    },
    [setEdges],
  );

  const onConnectStart: OnConnectStart = useCallback((_, { nodeId }) => {
    connectingNodeId.current = nodeId;
  }, []);

  const onConnectEnd: OnConnectEnd = useCallback(
    (event) => {
      const fromId = connectingNodeId.current;
      connectingNodeId.current = null;
      if (!fromId) {
        return;
      }

      const target = event.target as Partial<Element> | null;
      const targetIsPane =
        target?.classList?.contains('wasm-flow__pane') ||
        target?.classList?.contains('react-flow__pane');

      if (targetIsPane && 'clientX' in event && 'clientY' in event) {
        const id = `${nextIdRef.current++}`;
        const newNode: Node = {
          id,
          position: screenToFlowPosition({ x: event.clientX, y: event.clientY }),
          data: { label: `Node ${id}` },
          origin: [0.5, 0.0],
        };
        const newEdge: Edge = {
          id,
          source: fromId,
          target: id,
        };
        setNodes((nds) => nds.concat(newNode));
        setEdges((eds) => eds.concat(newEdge));
      }
    },
    [screenToFlowPosition, setEdges, setNodes],
  );

  return (
    <div className="wf-p1-root">
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onConnectStart={onConnectStart}
        onConnectEnd={onConnectEnd}
        fitView
        colorMode={colorMode}
      />
    </div>
  );
}

export function AddNodeOnEdgeDropExample(props: Props) {
  return (
    <WasmFlowProvider>
      <AddNodeOnEdgeDropInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. CancelConnection                                                        */
/* -------------------------------------------------------------------------- */

const cancelInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light' },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const cancelInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

const CANCEL_AFTER = 5;

function useCountdown(callback: () => void) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const [remaining, setRemaining] = useState(0);

  const stop = useCallback(() => {
    if (intervalRef.current !== null) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setRemaining(0);
  }, []);

  const start = useCallback(
    (duration: number) => {
      stop();
      setRemaining(duration);
      intervalRef.current = setInterval(() => {
        setRemaining((prev) => {
          if (prev <= 1) {
            if (intervalRef.current !== null) {
              clearInterval(intervalRef.current);
              intervalRef.current = null;
            }
            callbackRef.current();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    },
    [stop],
  );

  useEffect(() => stop, [stop]);

  return { start, stop, remaining, counting: remaining > 0 };
}

function CancelConnectionInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(cancelInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(cancelInitialEdges);
  const { cancelConnection } = useReactFlowStoreApi();

  const countdown = useCountdown(cancelConnection);
  const onConnectStart: OnConnectStart = useCallback(
    () => countdown.start(CANCEL_AFTER),
    [countdown],
  );
  const onConnectEnd: OnConnectEnd = useCallback(() => countdown.stop(), [countdown]);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  const percentage = 100 - (countdown.remaining / CANCEL_AFTER) * 100;

  return (
    <div className="wf-p1-root">
      <div className={countdown.counting ? 'wf-p1-timer show' : 'wf-p1-timer'}>
        <div className="wf-p1-timer-progress" style={{ width: `${percentage}%` }} />
        Connection will be canceled in {countdown.remaining} seconds
      </div>
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnectStart={onConnectStart}
        onConnectEnd={onConnectEnd}
        onConnect={onConnect}
        fitView
        maxZoom={2}
        colorMode={colorMode}
      >
        <Background />
        <MiniMap />
      </WasmFlow>
    </div>
  );
}

export function CancelConnectionExample(props: Props) {
  return (
    <WasmFlowProvider>
      <CancelConnectionInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. ClickDistance                                                           */
/* -------------------------------------------------------------------------- */

const clickDistNodes: Node[] = [
  { id: '1a', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light', ariaLabel: 'Input Node 1' },
  { id: '2a', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light', ariaLabel: 'Default Node 2' },
  { id: '3a', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4a', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const clickDistEdges: Edge[] = [
  { id: 'e1-2', source: '1a', target: '2a', ariaLabel: undefined },
  { id: 'e1-3', source: '1a', target: '3a' },
];

function ClickDistanceInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(clickDistNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(clickDistEdges);
  const [paneDragThreshold, setPaneDragThreshold] = useState(0);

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
      paneDragThreshold={paneDragThreshold}
      onPaneClick={() => console.log('pane click')}
      colorMode={colorMode}
    >
      <Panel position="top-right" className="wf-p1-panel">
        <label>
          <input
            type="range"
            min={0}
            max={100}
            value={paneDragThreshold}
            onChange={(evt) => setPaneDragThreshold(+evt.target.value)}
          />
          pane drag threshold: {paneDragThreshold}
        </label>
      </Panel>
    </WasmFlow>
  );
}

export function ClickDistanceExample(props: Props) {
  return (
    <WasmFlowProvider>
      <ClickDistanceInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. DragNDrop                                                               */
/* -------------------------------------------------------------------------- */

const dndInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'input node' }, position: { x: 250, y: 5 } },
];

const dndNodeOrigin: NodeOrigin = [0.5, 0.5];

const onDndDragOver = (event: DragEvent) => {
  event.preventDefault();
  event.dataTransfer.dropEffect = 'move';
};

const onDndDragStart = (event: DragEvent, nodeType: string) => {
  event.dataTransfer.setData('application/reactflow', nodeType);
  event.dataTransfer.effectAllowed = 'move';
};

function DragNDropInner({ colorMode }: Props) {
  const nextIdRef = useRef(0);
  const [instance, setInstance] = useState<WasmFlowInstance>();
  const [nodes, setNodes, onNodesChange] = useNodesState(dndInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  const onDrop = useCallback(
    (event: DragEvent) => {
      event.preventDefault();
      if (!instance) {
        return;
      }
      const type = event.dataTransfer.getData('application/reactflow');
      if (!type) {
        return;
      }
      const position = instance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const newNode: Node = {
        id: `dndnode_${nextIdRef.current++}`,
        type,
        position,
        data: { label: `${type} node` },
      };
      setNodes((nds) => nds.concat(newNode));
    },
    [instance, setNodes],
  );

  return (
    <div className="wf-p1-dnd">
      <div className="wf-p1-dnd-wrapper">
        <WasmFlow
          nodes={nodes}
          edges={edges}
          onEdgesChange={onEdgesChange}
          onNodesChange={onNodesChange}
          onConnect={onConnect}
          onInit={setInstance}
          onDrop={onDrop}
          onDragOver={onDndDragOver}
          nodeOrigin={dndNodeOrigin}
          colorMode={colorMode}
        >
          <Controls />
        </WasmFlow>
      </div>
      <aside className="wf-p1-dnd-aside">
        <div>You can drag these nodes to the pane on the left.</div>
        <div
          className="wf-p1-dnd-item input"
          onDragStart={(event) => onDndDragStart(event, 'input')}
          draggable
        >
          Input Node
        </div>
        <div
          className="wf-p1-dnd-item"
          onDragStart={(event) => onDndDragStart(event, 'default')}
          draggable
        >
          Default Node
        </div>
        <div
          className="wf-p1-dnd-item output"
          onDragStart={(event) => onDndDragStart(event, 'output')}
          draggable
        >
          Output Node
        </div>
      </aside>
    </div>
  );
}

export function DragNDropExample(props: Props) {
  return (
    <WasmFlowProvider>
      <DragNDropInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. DragThreshold                                                           */
/* -------------------------------------------------------------------------- */

const dragThresholdInitNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 0, y: 0 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 200, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 0, y: 200 } },
];

const panOnDragOptions: Record<string, boolean | number[]> = {
  true: true,
  false: false,
  '[1, 2]': [1, 2],
  '[0, 1, 2]': [0, 1, 2],
  '[2]': [2],
};

function DragThresholdInner({ colorMode }: Props) {
  const clickCountRef = useRef(0);
  const [nodes, , onNodesChange] = useNodesState(dragThresholdInitNodes);
  const [dragThreshold, setDragThreshold] = useState(1);
  const [paneDragThreshold, setPaneDragThreshold] = useState(1);
  const [selectionOnDrag, setSelectionOnDrag] = useState(true);
  const [panOnDrag, setPanOnDrag] = useState('[1, 2]');
  const [snapGridSize, setSnapGridSize] = useState(0);
  const [messages, setMessages] = useState<string[]>([]);

  const log = useCallback((msg: string) => {
    clickCountRef.current += 1;
    const entry = `#${clickCountRef.current} ${msg}`;
    setMessages((msgs) => [entry, ...msgs].slice(0, 10));
  }, []);

  const onNodeClick: NodeMouseHandler = useCallback(
    (_, node) => log(`node click: node ${node.id}`),
    [log],
  );
  const onPaneClick = useCallback(() => log('pane click'), [log]);
  const onPaneContextMenu = useCallback(
    (event: ReactMouseEvent | MouseEvent) => {
      event.preventDefault();
      log('pane context menu');
    },
    [log],
  );
  const onMoveStart = useCallback(() => log('move start'), [log]);
  const onMoveEnd = useCallback(() => log('move end'), [log]);
  const onSelectionStart = useCallback(() => log('selection start'), [log]);
  const onSelectionEnd = useCallback(() => log('selection end'), [log]);

  const snapToGrid = snapGridSize > 0;

  return (
    <WasmFlow
      nodes={nodes}
      onNodesChange={onNodesChange}
      onNodeClick={onNodeClick}
      onPaneClick={onPaneClick}
      onPaneContextMenu={onPaneContextMenu}
      onMoveStart={onMoveStart}
      onMoveEnd={onMoveEnd}
      onSelectionStart={onSelectionStart}
      onSelectionEnd={onSelectionEnd}
      nodeDragThreshold={dragThreshold}
      paneDragThreshold={paneDragThreshold}
      snapToGrid={snapToGrid}
      snapGrid={snapToGrid ? [snapGridSize, snapGridSize] : undefined}
      selectionOnDrag={selectionOnDrag}
      panOnDrag={panOnDragOptions[panOnDrag]}
      fitView
      colorMode={colorMode}
    >
      <Background gap={snapToGrid ? snapGridSize : undefined} />
      <Panel position="top-left" className="wf-p1-panel">
        <label>
          nodeDragThreshold
          <input
            type="number"
            min={0}
            value={dragThreshold}
            style={{ width: 64 }}
            onChange={(evt) => setDragThreshold(+evt.target.value)}
          />
        </label>
        <label>
          paneDragThreshold
          <input
            type="number"
            min={0}
            value={paneDragThreshold}
            style={{ width: 64 }}
            onChange={(evt) => setPaneDragThreshold(+evt.target.value)}
          />
        </label>
        <label>
          panOnDrag
          <select value={panOnDrag} onChange={(evt) => setPanOnDrag(evt.target.value)}>
            {Object.keys(panOnDragOptions).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <label>
          selectionOnDrag
          <input
            type="checkbox"
            checked={selectionOnDrag}
            onChange={(evt) => setSelectionOnDrag(evt.target.checked)}
          />
        </label>
        <label>
          snapGrid size (0 = off)
          <input
            type="number"
            min={0}
            value={snapGridSize}
            style={{ width: 64 }}
            onChange={(evt) => setSnapGridSize(+evt.target.value)}
          />
        </label>
        <button type="button" onClick={() => setMessages([])} style={{ alignSelf: 'flex-start' }}>
          clear
        </button>
        <ul style={{ margin: 0, paddingLeft: 18 }}>
          {messages.map((msg) => (
            <li key={msg}>{msg}</li>
          ))}
        </ul>
      </Panel>
    </WasmFlow>
  );
}

export function DragThresholdExample(props: Props) {
  return (
    <WasmFlowProvider>
      <DragThresholdInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Figma                                                                   */
/* -------------------------------------------------------------------------- */

const FIGMA_MULTI_SELECT_KEY = ['Meta', 'Shift'];
const figmaPanOnDrag = [1, 2];

const figmaInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light' },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const figmaInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

const figmaPreventContextMenu = (e: ReactMouseEvent | MouseEvent) => {
  e.preventDefault();
  console.log('context menu');
};

function FigmaInner({ colorMode }: Props) {
  return (
    <WasmFlow
      defaultNodes={figmaInitialNodes}
      defaultEdges={figmaInitialEdges}
      selectionOnDrag
      selectionMode={SelectionMode.Partial}
      panOnDrag={figmaPanOnDrag}
      panOnScroll
      paneDragThreshold={1}
      zoomActivationKeyCode="Meta"
      multiSelectionKeyCode={FIGMA_MULTI_SELECT_KEY}
      onPaneContextMenu={figmaPreventContextMenu}
      onSelectionContextMenu={figmaPreventContextMenu}
      fitView
      selectNodesOnDrag={false}
      onMoveStart={(e) => console.log('move start', e)}
      onMove={(e) => console.log('move', e)}
      onMoveEnd={(e) => console.log('move end', e)}
      onPaneClick={(e) => console.log('pane click', e)}
      onSelectionStart={(e) => console.log('on selection start', e)}
      onSelectionEnd={(e) => console.log('on selection end', e)}
      colorMode={colorMode}
    >
      <Background variant={BackgroundVariant.Cross} />
      <Controls />
      <Panel position="top-right" className="wf-p1-panel">
        <input type="text" placeholder="name" />
      </Panel>
    </WasmFlow>
  );
}

export function FigmaExample(props: Props) {
  return (
    <WasmFlowProvider>
      <FigmaInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Interaction                                                             */
/* -------------------------------------------------------------------------- */

const interactionInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
];

const interactionInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

const interactionOnNodeDragStart: OnNodeDrag = (_, node) => console.log('drag start', node);
const interactionOnNodeDragStop: OnNodeDrag = (_, node) => console.log('drag stop', node);
const interactionOnNodeClick = (_: ReactMouseEvent, node: Node) => console.log('click', node);
const interactionOnEdgeClick = (_: ReactMouseEvent, edge: Edge) => console.log('click', edge);
const interactionOnPaneClick = (event: ReactMouseEvent) => console.log('onPaneClick', event);
const interactionOnPaneScroll = (event?: WheelEvent) => console.log('onPaneScroll', event);
const interactionOnPaneContextMenu = (event: ReactMouseEvent | MouseEvent) =>
  console.log('onPaneContextMenu', event);
const interactionOnMoveEnd = (_: TouchEvent | MouseEvent | null, viewport: Viewport) =>
  console.log('onMoveEnd', viewport);

function InteractionInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(interactionInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(interactionInitialEdges);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((els) => addEdge(params, els)),
    [setEdges],
  );

  const [isSelectable, setIsSelectable] = useState(false);
  const [isDraggable, setIsDraggable] = useState(false);
  const [isConnectable, setIsConnectable] = useState(false);
  const [zoomOnScroll, setZoomOnScroll] = useState(false);
  const [zoomOnPinch, setZoomOnPinch] = useState(false);
  const [panOnScroll, setPanOnScroll] = useState(false);
  const [panOnScrollMode, setPanOnScrollMode] = useState<PanOnScrollMode>(PanOnScrollMode.Free);
  const [zoomOnDoubleClick, setZoomOnDoubleClick] = useState(false);
  const [panOnDrag, setPanOnDrag] = useState(true);
  const [captureZoomClick, setCaptureZoomClick] = useState(false);
  const [captureZoomScroll, setCaptureZoomScroll] = useState(false);
  const [captureElementClick, setCaptureElementClick] = useState(false);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      elementsSelectable={isSelectable}
      nodesConnectable={isConnectable}
      nodesDraggable={isDraggable}
      zoomOnScroll={zoomOnScroll}
      zoomOnPinch={zoomOnPinch}
      panOnScroll={panOnScroll}
      panOnScrollMode={panOnScrollMode}
      zoomOnDoubleClick={zoomOnDoubleClick}
      onConnect={onConnect}
      onNodeClick={captureElementClick ? interactionOnNodeClick : undefined}
      onEdgeClick={captureElementClick ? interactionOnEdgeClick : undefined}
      onNodeDragStart={interactionOnNodeDragStart}
      onNodeDragStop={interactionOnNodeDragStop}
      panOnDrag={panOnDrag}
      onPaneClick={captureZoomClick ? interactionOnPaneClick : undefined}
      onPaneScroll={captureZoomScroll ? interactionOnPaneScroll : undefined}
      onPaneContextMenu={captureZoomClick ? interactionOnPaneContextMenu : undefined}
      nodeDragThreshold={0}
      onMoveEnd={interactionOnMoveEnd}
      colorMode={colorMode}
    >
      <MiniMap />
      <Controls />
      <Panel position="top-left" className="wf-p1-panel">
        <label><input type="checkbox" checked={isDraggable} onChange={(e) => setIsDraggable(e.target.checked)} /> nodesDraggable</label>
        <label><input type="checkbox" checked={isConnectable} onChange={(e) => setIsConnectable(e.target.checked)} /> nodesConnectable</label>
        <label><input type="checkbox" checked={isSelectable} onChange={(e) => setIsSelectable(e.target.checked)} /> elementsSelectable</label>
        <label><input type="checkbox" checked={zoomOnScroll} onChange={(e) => setZoomOnScroll(e.target.checked)} /> zoomOnScroll</label>
        <label><input type="checkbox" checked={zoomOnPinch} onChange={(e) => setZoomOnPinch(e.target.checked)} /> zoomOnPinch</label>
        <label><input type="checkbox" checked={panOnScroll} onChange={(e) => setPanOnScroll(e.target.checked)} /> panOnScroll</label>
        <label>
          panOnScrollMode
          <select value={panOnScrollMode} onChange={(e) => setPanOnScrollMode(e.target.value as PanOnScrollMode)}>
            <option value="free">free</option>
            <option value="horizontal">horizontal</option>
            <option value="vertical">vertical</option>
          </select>
        </label>
        <label><input type="checkbox" checked={zoomOnDoubleClick} onChange={(e) => setZoomOnDoubleClick(e.target.checked)} /> zoomOnDoubleClick</label>
        <label><input type="checkbox" checked={panOnDrag} onChange={(e) => setPanOnDrag(e.target.checked)} /> panOnDrag</label>
        <label><input type="checkbox" checked={captureZoomClick} onChange={(e) => setCaptureZoomClick(e.target.checked)} /> capture onPaneClick</label>
        <label><input type="checkbox" checked={captureZoomScroll} onChange={(e) => setCaptureZoomScroll(e.target.checked)} /> capture onPaneScroll</label>
        <label><input type="checkbox" checked={captureElementClick} onChange={(e) => setCaptureElementClick(e.target.checked)} /> capture onElementClick</label>
      </Panel>
    </WasmFlow>
  );
}

export function InteractionExample(props: Props) {
  return (
    <WasmFlowProvider>
      <InteractionInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. Intersection                                                            */
/* -------------------------------------------------------------------------- */

const intersectionInitialNodes: Node[] = [
  {
    id: '0',
    data: { label: 'rectangle' },
    position: { x: 0, y: 0 },
    width: 100,
    height: 100,
    draggable: false,
    style: { opacity: 0.5 },
  },
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 0, y: 0 }, width: 200, height: 100 },
  { id: '2', data: { label: 'Node 2' }, position: { x: 0, y: 150 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 250, y: 0 } },
  { id: '4', data: { label: 'Node' }, position: { x: 350, y: 150 }, style: { width: 50, height: 50 } },
];

const intersectionDefaultEdgeOptions = { zIndex: 0 };

function IntersectionInner({ colorMode }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState(intersectionInitialNodes);
  const { getIntersectingNodes, isNodeIntersecting } = useReactFlow();

  const onNodeDrag: OnNodeDrag = useCallback(
    (_, node) => {
      const intersections = getIntersectingNodes(node).map((n) => n.id);
      const isIntersecting = isNodeIntersecting(node, { x: 0, y: 0, width: 100, height: 100 });
      console.log(isIntersecting);

      setNodes((ns) =>
        ns.map((n) => ({
          ...n,
          className: intersections.includes(n.id) ? 'highlight' : '',
        })),
      );
    },
    [getIntersectingNodes, isNodeIntersecting, setNodes],
  );

  return (
    <div className="wf-p1-intersection wf-p1-root">
      <WasmFlow
        nodes={nodes}
        edges={[]}
        onNodesChange={onNodesChange}
        onNodeClick={interactionOnNodeClick}
        onNodeDragStop={interactionOnNodeDragStop}
        onNodeDrag={onNodeDrag}
        className="react-flow-basic-example"
        minZoom={0.2}
        maxZoom={4}
        fitView
        defaultEdgeOptions={intersectionDefaultEdgeOptions}
        selectNodesOnDrag={false}
        colorMode={colorMode}
      >
        <Background />
        <MiniMap />
        <Controls />
      </WasmFlow>
    </div>
  );
}

export function IntersectionExample(props: Props) {
  return (
    <WasmFlowProvider>
      <IntersectionInner {...props} />
    </WasmFlowProvider>
  );
}

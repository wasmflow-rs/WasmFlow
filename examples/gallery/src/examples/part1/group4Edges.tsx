import { useCallback, useMemo, type CSSProperties, type MouseEvent } from 'react';
import {
  Background,
  BackgroundVariant,
  BaseEdge,
  Controls,
  EdgeLabelRenderer,
  EdgeText,
  EdgeToolbar,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  useConnection,
  useEdgesState,
  useInternalNode,
  useNodesState,
  useNodesStore,
  useReactFlow,
  type Connection,
  type ConnectionLineComponentProps,
  type Edge,
  type EdgeProps,
  type EdgeTypes,
  type InternalNode,
  type Node,
  type NodeProps,
  type NodeTypes,
  type OnConnect,
  type OnNodeDrag,
  type WasmFlowInstance,
  type XYPosition,
} from '@wasmflow-rs/react';

type Props = { colorMode: 'light' | 'dark' };

const logNodeDragStop: OnNodeDrag = (_, node) => console.log('drag stop', node);
const logNodeClick = (_: MouseEvent, node: Node) => console.log('click', node);
const logEdgeClick = (_: MouseEvent, edge: Edge) => console.log('click', edge);
const logEdgeDoubleClick = (_: MouseEvent, edge: Edge) => console.log('dblclick', edge);
const logEdgeMouseEnter = (_: MouseEvent, edge: Edge) => console.log('enter', edge);
const logEdgeMouseMove = (_: MouseEvent, edge: Edge) => console.log('move', edge);
const logEdgeMouseLeave = (_: MouseEvent, edge: Edge) => console.log('leave', edge);

/* Shared safe intersection helpers for EasyConnect & FloatingEdges */
function getNodeSize(node: InternalNode): { width: number; height: number } {
  return {
    width: node.measured?.width ?? node.width ?? node.initialWidth ?? 150,
    height: node.measured?.height ?? node.height ?? node.initialHeight ?? 40,
  };
}

function getNodeAbsPos(node: InternalNode): XYPosition {
  return node.internals?.positionAbsolute ?? node.position;
}

function getNodeIntersection(intersectionNode: InternalNode, targetNode: InternalNode): XYPosition {
  const { width: iw, height: ih } = getNodeSize(intersectionNode);
  const { width: tw, height: th } = getNodeSize(targetNode);
  const ip = getNodeAbsPos(intersectionNode);
  const tp = getNodeAbsPos(targetNode);

  const w = iw / 2;
  const h = ih / 2;
  if (!w || !h) {
    return { x: ip.x + w, y: ip.y + h };
  }

  const x2 = ip.x + w;
  const y2 = ip.y + h;
  const x1 = tp.x + tw / 2;
  const y1 = tp.y + th / 2;

  const xx1 = (x1 - x2) / (2 * w) - (y1 - y2) / (2 * h);
  const yy1 = (x1 - x2) / (2 * w) + (y1 - y2) / (2 * h);
  const a = 1 / (Math.abs(xx1) + Math.abs(yy1) || 1);
  const xx3 = a * xx1;
  const yy3 = a * yy1;

  return {
    x: w * (xx3 + yy3) + x2,
    y: h * (-xx3 + yy3) + y2,
  };
}

function getEdgePosition(node: InternalNode, intersectionPoint: XYPosition): Position {
  const pos = getNodeAbsPos(node);
  const { width, height } = getNodeSize(node);
  const nx = Math.round(pos.x);
  const ny = Math.round(pos.y);
  const px = Math.round(intersectionPoint.x);
  const py = Math.round(intersectionPoint.y);

  if (px <= nx + 1) return Position.Left;
  if (px >= nx + width - 1) return Position.Right;
  if (py <= ny + 1) return Position.Top;
  if (py >= ny + height - 1) return Position.Bottom;
  return Position.Top;
}

function getEdgeParams(source: InternalNode, target: InternalNode) {
  const sourceIntersectionPoint = getNodeIntersection(source, target);
  const targetIntersectionPoint = getNodeIntersection(target, source);
  return {
    sx: sourceIntersectionPoint.x,
    sy: sourceIntersectionPoint.y,
    tx: targetIntersectionPoint.x,
    ty: targetIntersectionPoint.y,
    sourcePos: getEdgePosition(source, sourceIntersectionPoint),
    targetPos: getEdgePosition(target, targetIntersectionPoint),
  };
}

function makeSyntheticTargetNode(x: number, y: number): InternalNode {
  const userNode: Node = {
    id: 'connection-target',
    position: { x, y },
    width: 1,
    height: 1,
    data: {},
  };
  return {
    ...userNode,
    measured: { width: 1, height: 1 },
    internals: {
      positionAbsolute: { x, y },
      z: 0,
      isParent: false,
      userNode,
    },
  };
}

/* -------------------------------------------------------------------------- */
/* 1. CustomConnectionLine                                                    */
/* -------------------------------------------------------------------------- */

function CustomConnLineComponent({ fromX, fromY, toX, toY }: ConnectionLineComponentProps) {
  return (
    <g>
      <path
        fill="none"
        stroke="#222"
        strokeWidth={1.5}
        className="animated"
        d={`M${fromX},${fromY} C ${fromX} ${toY} ${fromX} ${toY} ${toX},${toY}`}
      />
      <circle cx={toX} cy={toY} fill="#fff" r={3} stroke="#222" strokeWidth={1.5} />
    </g>
  );
}

const cclInitialNodes: Node[] = [
  { id: '1', type: 'default', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
];

function CustomConnectionLineInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(cclInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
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
      connectionLineComponent={CustomConnLineComponent}
      onConnect={onConnect}
      connectionDragThreshold={25}
      colorMode={colorMode}
    >
      <Background variant={BackgroundVariant.Lines} />
    </WasmFlow>
  );
}

export function CustomConnectionLineExample(props: Props) {
  return (
    <WasmFlowProvider>
      <CustomConnectionLineInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. DefaultEdgeOverwrite                                                    */
/* -------------------------------------------------------------------------- */

const deoInitialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light' },
];

const deoInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'unregistered' },
];

function OverwrittenDefaultEdge({ sourceX, sourceY, targetX, targetY }: EdgeProps) {
  const [edgePath] = getBezierPath({ sourceX, sourceY, targetX, targetY });
  return <path d={edgePath} stroke="red" strokeWidth={3} fill="none" strokeDasharray="5,5" />;
}

const deoEdgeTypes: EdgeTypes = {
  default: OverwrittenDefaultEdge,
};

export function DefaultEdgeOverwriteExample({ colorMode }: Props) {
  return (
    <WasmFlowProvider>
      <WasmFlow
        defaultNodes={deoInitialNodes}
        defaultEdges={deoInitialEdges}
        edgeTypes={deoEdgeTypes}
        fitView
        colorMode={colorMode}
      >
        <Background variant={BackgroundVariant.Lines} />
      </WasmFlow>
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. EasyConnect                                                             */
/* -------------------------------------------------------------------------- */

function EasyConnectNode({ id }: NodeProps) {
  const connection = useConnection();
  const isTarget = connection.inProgress && connection.fromNode.id !== id;
  const label = isTarget ? 'Drop here' : 'Drag to connect';

  return (
    <div className="wf-p1-easy-node">
      <div
        className="wf-p1-easy-node-body"
        style={{
          borderStyle: isTarget ? 'dashed' : 'solid',
          backgroundColor: isTarget ? '#ffcce3' : '#ccd9f6',
        }}
      >
        {!connection.inProgress && (
          <Handle className="wf-p1-easy-handle" position={Position.Right} type="source" />
        )}
        {(!connection.inProgress || isTarget) && (
          <Handle
            className="wf-p1-easy-handle"
            position={Position.Left}
            type="target"
            isConnectableStart={false}
          />
        )}
        {label}
      </div>
    </div>
  );
}

function EasyConnectFloatingEdge({ id, source, target, markerEnd, style }: EdgeProps) {
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  if (!sourceNode || !targetNode) {
    return null;
  }
  const { sx, sy, tx, ty } = getEdgeParams(sourceNode, targetNode);
  const [edgePath] = getStraightPath({ sourceX: sx, sourceY: sy, targetX: tx, targetY: ty });
  return (
    <path
      id={id}
      className="wasm-flow__edge-path"
      d={edgePath}
      markerEnd={markerEnd}
      style={style}
    />
  );
}

function EasyConnectConnLine({ fromX, fromY, toX, toY, connectionLineStyle }: ConnectionLineComponentProps) {
  const [edgePath] = getStraightPath({ sourceX: fromX, sourceY: fromY, targetX: toX, targetY: toY });
  return (
    <g>
      <path style={connectionLineStyle} fill="none" d={edgePath} />
      <circle cx={toX} cy={toY} fill="black" r={3} stroke="black" strokeWidth={1.5} />
    </g>
  );
}

const easyInitialNodes: Node[] = [
  { id: '1', type: 'custom', position: { x: 0, y: 0 }, data: {} },
  { id: '2', type: 'custom', position: { x: 250, y: 320 }, data: {} },
  { id: '3', type: 'custom', position: { x: 40, y: 300 }, data: {} },
  { id: '4', type: 'custom', position: { x: 300, y: 0 }, data: {} },
];

const easyConnectionLineStyle: CSSProperties = { strokeWidth: 3, stroke: 'black' };
const easyNodeTypes: NodeTypes = { custom: EasyConnectNode };
const easyEdgeTypes: EdgeTypes = { floating: EasyConnectFloatingEdge };
const easyDefaultEdgeOptions = {
  style: { strokeWidth: 3, stroke: 'black' },
  type: 'floating',
  markerEnd: { type: MarkerType.ArrowClosed, color: 'black' },
};

function EasyConnectInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(easyInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const onConnect: OnConnect = useCallback(
    (params) => setEdges((eds) => addEdge(params, eds)),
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
      nodeTypes={easyNodeTypes}
      edgeTypes={easyEdgeTypes}
      defaultEdgeOptions={easyDefaultEdgeOptions}
      connectionLineComponent={EasyConnectConnLine}
      connectionLineStyle={easyConnectionLineStyle}
      colorMode={colorMode}
    />
  );
}

export function EasyConnectExample(props: Props) {
  return (
    <WasmFlowProvider>
      <EasyConnectInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* Shared Custom Edges for EdgeRenderer & Edges                               */
/* -------------------------------------------------------------------------- */

function InteractiveLabelEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const isConnectedNodeDragging = useNodesStore((s) =>
    Boolean(s.nodes.find((n) => n.dragging && (target === n.id || source === n.id))),
  );
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  const onClick = (event: MouseEvent) => {
    event.preventDefault();
    event.stopPropagation();
    console.log('click', data?.text);
  };

  return (
    <>
      <path id={id} className="wasm-flow__edge-path" d={edgePath} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            background: '#ffcc00',
            color: '#111',
            padding: 8,
            borderRadius: 4,
            fontSize: 11,
            zIndex: isConnectedNodeDragging ? 10 : 0,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          {String(data?.text ?? '')}
          <input style={{ display: 'block', marginTop: 4 }} />
          <button type="button" onClick={onClick} style={{ marginTop: 4 }}>
            send
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

function SimpleLabelEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const isConnectedNodeDragging = useNodesStore((s) =>
    Boolean(s.nodes.find((n) => n.dragging && (target === n.id || source === n.id))),
  );
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <path id={id} className="wasm-flow__edge-path" d={edgePath} />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            background: 'white',
            color: '#111',
            border: '1px solid #555',
            padding: 5,
            fontSize: 11,
            zIndex: isConnectedNodeDragging ? 10 : 0,
          }}
        >
          {String(data?.text ?? '')}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}

function TextPathEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const [edgePath] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge path={edgePath} id={id} />
      <text>
        <textPath href={`#${id}`} style={{ fontSize: '12px' }} startOffset="50%" textAnchor="middle">
          {String(data?.text ?? '')}
        </textPath>
      </text>
    </>
  );
}

function StyledEdgeTextEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <BaseEdge id={id} path={edgePath} />
      <EdgeText
        x={labelX}
        y={labelY}
        label={String(data?.text ?? '')}
        labelStyle={{ fill: 'white' }}
        labelShowBg
        labelBgStyle={{ fill: 'red' }}
        labelBgPadding={[2, 4]}
        labelBgBorderRadius={2}
        onClick={() => console.log(data)}
      />
    </>
  );
}

function AnimatedDashEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
}: EdgeProps) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
  });

  return (
    <>
      <path id={id} className="wasm-flow__edge-path" d={edgePath} fill="none" pathLength={100} />
      <path
        d={edgePath}
        fill="none"
        strokeOpacity={0}
        strokeWidth={20}
        className="wasm-flow__edge-interaction"
      />
      <EdgeText
        x={labelX}
        y={labelY - 5}
        label={String(data?.text ?? '')}
        labelBgStyle={{ fill: 'transparent' }}
        onClick={() => console.log(data)}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. EdgeRenderer                                                            */
/* -------------------------------------------------------------------------- */

const erInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Input 1' }, position: { x: 250, y: 0 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 150, y: 100 } },
  { id: '2a', data: { label: 'Node 2a' }, position: { x: 0, y: 180 } },
  { id: '2b', data: { label: 'Node 2b' }, position: { x: -40, y: 300 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 250, y: 200 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 300 } },
  { id: '3a', data: { label: 'Node 3a' }, position: { x: 150, y: 300 } },
  { id: '5', data: { label: 'Node 5' }, position: { x: 250, y: 400 } },
  { id: '6', type: 'output', data: { label: 'Output 6' }, position: { x: 50, y: 550 } },
  { id: '7', type: 'output', data: { label: 'Output 7' }, position: { x: 250, y: 550 } },
  { id: '8', type: 'output', data: { label: 'Output 8' }, position: { x: 525, y: 600 } },
  { id: '9', type: 'output', data: { label: 'Output 9' }, position: { x: 675, y: 500 } },
];

const erInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', label: 'bezier edge (default)', className: 'normal-edge' },
  { id: 'e2-2a', source: '2', target: '2a', type: 'smoothstep', label: 'smoothstep edge' },
  { id: 'e2a-2b', source: '2a', target: '2b', type: 'simplebezier', label: 'simple bezier edge' },
  { id: 'e2-3', source: '2', target: '3', type: 'step', label: 'step edge' },
  { id: 'e3-4', source: '3', target: '4', type: 'straight', label: 'straight edge' },
  { id: 'e3-3a', source: '3', target: '3a', type: 'straight', label: 'label only edge', style: { stroke: 'none' } },
  { id: 'e3-5', source: '4', target: '5', animated: true, label: 'animated styled edge', style: { stroke: 'red' } },
  {
    id: 'e5-7',
    source: '5',
    target: '7',
    label: 'label with styled bg',
    labelBgPadding: [8, 4],
    labelBgBorderRadius: 4,
    labelBgStyle: { fill: '#FFCC00', color: '#fff', fillOpacity: 0.7 },
    markerEnd: { type: MarkerType.ArrowClosed },
  },
  { id: 'e5-8', source: '5', target: '8', type: 'custom', data: { text: 'custom edge' } },
  { id: 'e5-9', source: '5', target: '9', type: 'custom2', data: { text: 'custom edge 2' } },
  {
    id: 'e5-6',
    source: '5',
    target: '6',
    label: (
      <>
        <tspan>i am using</tspan>
        <tspan dy={10} x={0}>{'<tspan>'}</tspan>
      </>
    ),
    labelStyle: { fill: 'red', fontWeight: 700 },
    style: { stroke: '#ffcc00' },
    markerEnd: {
      type: MarkerType.Arrow,
      color: '#FFCC00',
      markerUnits: 'userSpaceOnUse',
      width: 20,
      height: 20,
      strokeWidth: 2,
    },
    markerStart: {
      type: MarkerType.ArrowClosed,
      color: '#FFCC00',
      orient: 'auto-start-reverse',
      markerUnits: 'userSpaceOnUse',
      width: 20,
      height: 20,
    },
  },
];

const erEdgeTypes: EdgeTypes = {
  custom: InteractiveLabelEdge,
  custom2: SimpleLabelEdge,
};

function EdgeRendererInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(erInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(erInitialEdges);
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
      onNodeClick={logNodeClick}
      onConnect={onConnect}
      onNodeDragStop={logNodeDragStop}
      snapToGrid
      edgeTypes={erEdgeTypes}
      onEdgeClick={logEdgeClick}
      onEdgeDoubleClick={logEdgeDoubleClick}
      onEdgeMouseEnter={logEdgeMouseEnter}
      onEdgeMouseMove={logEdgeMouseMove}
      onEdgeMouseLeave={logEdgeMouseLeave}
      colorMode={colorMode}
    >
      <MiniMap />
      <Controls />
      <Background />
    </WasmFlow>
  );
}

export function EdgeRendererExample(props: Props) {
  return (
    <WasmFlowProvider>
      <EdgeRendererInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. EdgeRouting                                                             */
/* -------------------------------------------------------------------------- */

const routingNodeStyle = { background: 'rgba(255,255,255,0.5)' };

const routingNodes: Node[] = [
  { id: '1', position: { x: 50, y: -100 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '2', position: { x: -100, y: 0 }, data: { label: 'Target' }, sourcePosition: Position.Left, targetPosition: Position.Left, style: routingNodeStyle },
  { id: '3', position: { x: -100, y: 250 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '4', position: { x: 50, y: 150 }, data: { label: 'Target' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '5', position: { x: -100, y: 450 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '6', position: { x: 100, y: 400 }, data: { label: 'Target' }, sourcePosition: Position.Top, targetPosition: Position.Top, style: routingNodeStyle },
  { id: '7', position: { x: 100, y: 700 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '8', position: { x: -100, y: 600 }, data: { label: 'Target' }, sourcePosition: Position.Bottom, targetPosition: Position.Bottom, style: routingNodeStyle },
  { id: '9', position: { x: 300, y: 0 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '10', position: { x: 600, y: 150 }, data: { label: 'Target' }, sourcePosition: Position.Left, targetPosition: Position.Left, style: routingNodeStyle },
  { id: '11', position: { x: 300, y: 300 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '12', position: { x: 600, y: 450 }, data: { label: 'Target' }, sourcePosition: Position.Left, targetPosition: Position.Left, style: routingNodeStyle },
  { id: '13', position: { x: 300, y: 600 }, data: { label: 'Source' }, sourcePosition: Position.Right, targetPosition: Position.Right, style: routingNodeStyle },
  { id: '14', position: { x: 600, y: 750 }, data: { label: 'Target' }, sourcePosition: Position.Left, targetPosition: Position.Left, style: routingNodeStyle },
  { id: '15', position: { x: 800, y: 0 }, data: { label: 'Source' }, sourcePosition: Position.Bottom, targetPosition: Position.Bottom, style: routingNodeStyle },
  { id: '16', position: { x: 950, y: 150 }, data: { label: 'Target' }, sourcePosition: Position.Top, targetPosition: Position.Top, style: routingNodeStyle },
  { id: '17', position: { x: 800, y: 300 }, data: { label: 'Source' }, sourcePosition: Position.Bottom, targetPosition: Position.Bottom, style: routingNodeStyle },
  { id: '18', position: { x: 950, y: 450 }, data: { label: 'Target' }, sourcePosition: Position.Top, targetPosition: Position.Top, style: routingNodeStyle },
  { id: '19', position: { x: 800, y: 600 }, data: { label: 'Source' }, sourcePosition: Position.Bottom, targetPosition: Position.Bottom, style: routingNodeStyle },
  { id: '20', position: { x: 950, y: 750 }, data: { label: 'Target' }, sourcePosition: Position.Top, targetPosition: Position.Top, style: routingNodeStyle },
];

const routingEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', pathOptions: { offset: 30 }, interactionWidth: 0 },
  { id: 'e3-4', source: '3', target: '4', pathOptions: { borderRadius: 2 }, interactionWidth: 0 },
  { id: 'e4-5', source: '5', target: '6' },
  { id: 'e7-8', source: '7', target: '8' },
  { id: 'e9-10', source: '9', target: '10', label: 'stepPosition: 0.2', pathOptions: { stepPosition: 0.2 }, interactionWidth: 0 },
  { id: 'e11-12', source: '11', target: '12', label: 'stepPosition: 0.5 (default)', pathOptions: { stepPosition: 0.5 }, interactionWidth: 0 },
  { id: 'e13-14', source: '13', target: '14', label: 'stepPosition: 0.8', pathOptions: { stepPosition: 0.8 }, interactionWidth: 0 },
  { id: 'e15-16', source: '15', target: '16', label: 'stepPosition: 0.2', pathOptions: { stepPosition: 0.2 }, interactionWidth: 0 },
  { id: 'e17-18', source: '17', target: '18', label: 'stepPosition: 0.5', pathOptions: { stepPosition: 0.5 }, interactionWidth: 0 },
  { id: 'e19-20', source: '19', target: '20', label: 'stepPosition: 0.8', pathOptions: { stepPosition: 0.8 }, interactionWidth: 0 },
];

const routingDefaultEdgeOptions = {
  label: 'Edge Label',
  type: 'smoothstep',
  markerEnd: { type: MarkerType.ArrowClosed },
  style: { strokeWidth: 1 },
};

export function EdgeRoutingExample({ colorMode }: Props) {
  return (
    <WasmFlowProvider>
      <WasmFlow
        defaultNodes={routingNodes}
        defaultEdges={routingEdges}
        fitView
        defaultEdgeOptions={routingDefaultEdgeOptions}
        colorMode={colorMode}
      />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Edges                                                                   */
/* -------------------------------------------------------------------------- */

const edgesInitialNodes: Node[] = [
  ...erInitialNodes,
  { id: '10', type: 'output', data: { label: 'Output 10' }, position: { x: 50, y: 400 } },
  { id: '11', type: 'output', data: { label: 'Output 11' }, position: { x: 825, y: 400 } },
  { id: '12', type: 'output', data: { label: 'Output 12' }, position: { x: 825, y: 300 } },
  { id: '13', type: 'output', data: { label: 'Output 13' }, position: { x: 900, y: 200 } },
  { id: '14', type: 'output', data: { label: 'Output 14' }, position: { x: 825, y: 100 } },
];

const edgesInitialEdges: Edge[] = [
  ...erInitialEdges.filter((e) => e.id !== 'e5-8' && e.id !== 'e5-9'),
  { id: 'e5-8', source: '5', target: '8', type: 'custom', data: { text: 'custom edge' } },
  { id: 'e5-9', source: '5', target: '9', type: 'custom2', data: { text: 'custom edge 2' } },
  { id: 'e3a-10', source: '3a', target: '10', type: 'custom3', data: { text: 'custom edge 3' } },
  {
    id: 'e4-11',
    source: '4',
    target: '11',
    label: 'Explicit Blue Prop Color (should override CSS)',
    className: 'css-variable-edge',
    markerEnd: { type: MarkerType.ArrowClosed, color: '#0000ff', width: 40, height: 40 },
  },
  {
    id: 'e4-12',
    source: '4',
    target: '12',
    label: 'Marker explicitly undefined Color (defaults to none)',
    className: 'css-variable-edge',
    markerEnd: { type: MarkerType.ArrowClosed, color: undefined, width: 40, height: 40 },
  },
  {
    id: 'e4-13',
    source: '4',
    target: '13',
    label: 'Marker null Color (uses --xy-edge-stroke CSS variable)',
    className: 'css-variable-edge',
    markerEnd: { type: MarkerType.ArrowClosed, color: null, width: 40, height: 40 },
  },
  {
    id: 'e4-14',
    source: '4',
    target: '14',
    label: 'Marker implicitly undefined Color (defaults to defaultMarkerColor)',
    className: 'css-variable-edge',
    markerEnd: { type: MarkerType.ArrowClosed, width: 40, height: 40 },
  },
];

const edgesCustomTypes: EdgeTypes = {
  custom: TextPathEdge,
  custom2: StyledEdgeTextEdge,
  custom3: AnimatedDashEdge,
};

const edgesDefaultOptions = {
  markerEnd: { type: MarkerType.Arrow, color: 'red', width: 20, height: 20 },
};

function EdgesInner({ colorMode }: Props) {
  const [nodes, , onNodesChange] = useNodesState(edgesInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(edgesInitialEdges);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds)),
    [setEdges],
  );

  return (
    <div className="wf-p1-edges wf-p1-root">
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={logNodeClick}
        onConnect={onConnect}
        onNodeDragStop={logNodeDragStop}
        snapToGrid
        edgeTypes={edgesCustomTypes}
        onEdgeClick={logEdgeClick}
        onEdgeDoubleClick={logEdgeDoubleClick}
        onEdgeMouseEnter={logEdgeMouseEnter}
        onEdgeMouseMove={logEdgeMouseMove}
        onEdgeMouseLeave={logEdgeMouseLeave}
        onDelete={console.log}
        defaultEdgeOptions={edgesDefaultOptions}
        defaultMarkerColor="purple"
        colorMode={colorMode}
      >
        <MiniMap />
        <Controls />
        <Background />
      </WasmFlow>
    </div>
  );
}

export function EdgesExample(props: Props) {
  return (
    <WasmFlowProvider>
      <EdgesInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. EdgeToolbar                                                             */
/* -------------------------------------------------------------------------- */

function ToolbarCustomEdge(props: EdgeProps) {
  const kind = props.data?.type;
  const align = props.data?.align as ['left' | 'center' | 'right', 'top' | 'center' | 'bottom'] | undefined;

  const [edgePath, centerX, centerY] =
    kind === 'smoothstep'
      ? getSmoothStepPath(props)
      : kind === 'straight'
        ? getStraightPath(props)
        : getBezierPath(props);

  const { setEdges } = useReactFlow();
  const deleteEdge = () => {
    setEdges((edges) => edges.filter((edge) => edge.id !== props.id));
  };

  return (
    <>
      <BaseEdge id={props.id} path={edgePath} />
      <EdgeToolbar
        edgeId={props.id}
        x={centerX}
        y={centerY}
        alignX={align?.[0] ?? 'center'}
        alignY={align?.[1] ?? 'center'}
        isVisible
      >
        <button type="button" className="wf-p1-btn" onClick={deleteEdge}>
          Delete
        </button>
      </EdgeToolbar>
    </>
  );
}

const etbEdgeTypes: EdgeTypes = {
  custom: ToolbarCustomEdge,
};

const etbInitialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1', toolbarPosition: Position.Top }, position: { x: 0, y: 0 }, className: 'wasm-flow__node-default' },
  { id: '2', data: { label: 'Node 2', toolbarPosition: Position.Top }, position: { x: 100, y: 150 }, className: 'wasm-flow__node-default' },
  { id: '3', data: { label: 'Node 3', toolbarPosition: Position.Top }, position: { x: 200, y: 0 }, className: 'wasm-flow__node-default' },
];

const etbInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', type: 'custom', data: { type: 'smoothstep', align: ['left', 'bottom'] } },
  { id: 'e3-2', source: '3', target: '2', type: 'custom', data: { type: 'bezier', align: ['right', 'bottom'] } },
  { id: 'e1-3', source: '1', target: '3', type: 'custom', data: { type: 'straight', align: ['center', 'center'] } },
];

export function EdgeToolbarExample({ colorMode }: Props) {
  return (
    <WasmFlowProvider>
      <WasmFlow
        defaultNodes={etbInitialNodes}
        defaultEdges={etbInitialEdges}
        minZoom={0.2}
        maxZoom={4}
        fitView
        edgeTypes={etbEdgeTypes}
        colorMode={colorMode}
      >
        <Background variant={BackgroundVariant.Dots} />
        <MiniMap />
        <Controls />
      </WasmFlow>
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 8. EdgeTypes                                                               */
/* -------------------------------------------------------------------------- */

function buildEdgeTypeMatrix(): { nodes: Node[]; edges: Edge[] } {
  const nodeWidth = 80;
  const nodeGapWidth = nodeWidth * 2;
  const nodeStyle = { width: nodeWidth, fontSize: 11, color: 'white' };
  const sourceTargetPositions = [
    { source: Position.Bottom, target: Position.Top },
    { source: Position.Right, target: Position.Left },
  ];
  const nodeColors = [
    ['#0c5956', '#1e9e99', '#4cb3ac', '#6ec9c0', '#8ddfd4'],
    ['#0f4c75', '#1b5d8b', '#276fa1', '#3282b8', '#4fa6e0'],
  ];
  const types = ['default', 'step', 'smoothstep', 'straight', 'simplebezier'];
  const offsets = [
    { x: 0, y: -nodeGapWidth },
    { x: nodeGapWidth, y: -nodeGapWidth },
    { x: nodeGapWidth, y: 0 },
    { x: nodeGapWidth, y: nodeGapWidth },
    { x: 0, y: nodeGapWidth },
    { x: -nodeGapWidth, y: nodeGapWidth },
    { x: -nodeGapWidth, y: 0 },
    { x: -nodeGapWidth, y: -nodeGapWidth },
  ];

  let nextId = 0;
  const getId = () => (nextId++).toString();
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  for (let st = 0; st < sourceTargetPositions.length; st++) {
    const pos = sourceTargetPositions[st];
    for (let et = 0; et < types.length; et++) {
      const currEdgeType = types[et];
      for (let oi = 0; oi < offsets.length; oi++) {
        const offset = offsets[oi];
        const style = { ...nodeStyle, background: nodeColors[st][et] };
        const sourcePosition = {
          x: oi * nodeWidth * 4,
          y: et * 300 + st * types.length * 300,
        };
        const sourceId = getId();
        const targetId = getId();
        nodes.push({
          id: sourceId,
          style,
          data: { label: `Source ${sourceId}` },
          position: sourcePosition,
          sourcePosition: pos.source,
          targetPosition: pos.target,
        });
        nodes.push({
          id: targetId,
          style,
          data: { label: `Target ${targetId}` },
          position: { x: sourcePosition.x + offset.x, y: sourcePosition.y + offset.y },
          sourcePosition: pos.source,
          targetPosition: pos.target,
        });
        edges.push({
          id: `${sourceId}-${targetId}`,
          source: sourceId,
          target: targetId,
          type: currEdgeType,
        });
      }
    }
  }

  return { nodes, edges };
}

const etMultiSelectionKeyCode = ['ShiftLeft', 'ShiftRight'];
const etDeleteKeyCode = ['AltLeft+KeyD', 'Backspace'];
const etOnInit = (instance: WasmFlowInstance) => {
  void instance.fitView();
  console.log(instance.getNodes());
};

function EdgeTypesInner({ colorMode }: Props) {
  const initial = useMemo(() => buildEdgeTypeMatrix(), []);
  const [nodes, , onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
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
      onInit={etOnInit}
      onConnect={onConnect}
      minZoom={0.2}
      selectionKeyCode="a+s"
      multiSelectionKeyCode={etMultiSelectionKeyCode}
      deleteKeyCode={etDeleteKeyCode}
      zoomActivationKeyCode="z"
      colorMode={colorMode}
    >
      <MiniMap />
      <Controls />
      <Background />
    </WasmFlow>
  );
}

export function EdgeTypesExample(props: Props) {
  return (
    <WasmFlowProvider>
      <EdgeTypesInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 9. FloatingEdges                                                           */
/* -------------------------------------------------------------------------- */

function FloatingEdgeComponent({ id, source, target, style }: EdgeProps) {
  const sourceNode = useInternalNode(source);
  const targetNode = useInternalNode(target);
  if (!sourceNode || !targetNode) {
    return null;
  }
  const { sx, sy, tx, ty, sourcePos, targetPos } = getEdgeParams(sourceNode, targetNode);
  const [path] = getBezierPath({
    sourceX: sx,
    sourceY: sy,
    sourcePosition: sourcePos,
    targetPosition: targetPos,
    targetX: tx,
    targetY: ty,
  });

  return (
    <g className="wasm-flow__connection">
      <path id={id} className="wasm-flow__edge-path" d={path} style={style} />
    </g>
  );
}

function FloatingConnLineComponent({ toX, toY, fromPosition, toPosition, fromNode }: ConnectionLineComponentProps) {
  if (!fromNode) {
    return null;
  }
  const { sx, sy } = getEdgeParams(fromNode, makeSyntheticTargetNode(toX, toY));
  const [path] = getBezierPath({
    sourceX: sx,
    sourceY: sy,
    sourcePosition: fromPosition,
    targetPosition: toPosition,
    targetX: toX,
    targetY: toY,
  });

  return (
    <g>
      <path fill="none" stroke="#222" strokeWidth={1.5} className="animated" d={path} />
      <circle cx={toX} cy={toY} fill="#fff" r={3} stroke="#222" strokeWidth={1.5} />
    </g>
  );
}

function createFloatingElements(): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const center = { x: 400, y: 300 };

  nodes.push({ id: 'target', data: { label: 'Target' }, position: center });

  for (let i = 0; i < 8; i++) {
    const degrees = i * (360 / 8);
    const radians = degrees * (Math.PI / 180);
    const x = 250 * Math.cos(radians) + center.x;
    const y = 250 * Math.sin(radians) + center.y;
    const isChild = i === 1;

    nodes.push({
      id: `${i}`,
      data: { label: isChild ? 'Child Source' : 'Source' },
      position: isChild ? { x: 0, y: 60 } : { x, y },
      parentId: isChild ? '0' : undefined,
    });
    edges.push({ id: `edge-${i}`, target: 'target', source: `${i}`, type: 'floating' });
  }

  return { nodes, edges };
}

const floatingEdgeTypes: EdgeTypes = { floating: FloatingEdgeComponent };
const floatingOnInit = (instance: WasmFlowInstance) => void instance.fitView();

function FloatingEdgesInner({ colorMode }: Props) {
  const initial = useMemo(() => createFloatingElements(), []);
  const [nodes, , onNodesChange] = useNodesState(initial.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initial.edges);
  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge(connection, eds)),
    [setEdges],
  );

  return (
    <div className="wf-p1-floating-edges">
      <WasmFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onInit={floatingOnInit}
        edgeTypes={floatingEdgeTypes}
        connectionLineComponent={FloatingConnLineComponent}
        colorMode={colorMode}
      >
        <Background />
      </WasmFlow>
    </div>
  );
}

export function FloatingEdgesExample(props: Props) {
  return (
    <WasmFlowProvider>
      <FloatingEdgesInner {...props} />
    </WasmFlowProvider>
  );
}

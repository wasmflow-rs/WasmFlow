import { useCallback, useEffect, useRef, type MouseEvent } from 'react';
import {
  Background,
  MiniMap,
  Panel,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

const initialNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: 'Node 1' },
    position: { x: 250, y: 5 },
    className: 'light',
  },
  {
    id: '2',
    data: { label: 'Node 2' },
    position: { x: 100, y: 100 },
    className: 'light',
    type: 'default',
  },
  {
    id: '3',
    data: { label: 'Node 3' },
    position: { x: 400, y: 100 },
    className: 'light',
    type: 'default',
  },
  {
    id: '4',
    data: { label: 'Node 4' },
    position: { x: 400, y: 200 },
    className: 'light',
    type: 'default',
  },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

let nextId = 5;
const getId = () => `${nextId++}`;

function UseReactFlowInner({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);
  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge(params, eds) as Edge[]),
    [setEdges],
  );
  const {
    screenToFlowPosition,
    setCenter,
    zoomIn,
    zoomOut,
    fitView,
    addNodes,
    setNodes: setNodesHook,
    addEdges,
    getNodes,
    getEdges,
    deleteElements,
    updateNodeData,
  } = useReactFlow();

  const onPaneClick = useCallback(
    (evt: MouseEvent) => {
      const projectedPosition = screenToFlowPosition({
        x: evt.clientX,
        y: evt.clientY,
      });

      setNodes((nds) =>
        nds.concat({
          id: getId(),
          position: projectedPosition,
          data: {
            label: `${Math.round(projectedPosition.x)}-${Math.round(projectedPosition.y)}`,
          },
          type: 'default',
        }),
      );
    },
    [screenToFlowPosition, setNodes],
  );

  const onNodeClick = useCallback(
    async (_: MouseEvent, node: Node) => {
      console.log('set center start');
      const { x, y } = node.position;
      await setCenter(x, y, { zoom: 1, duration: 1200 });
      console.log('set center success');
    },
    [setCenter],
  );

  const onAddNode = useCallback(() => {
    addNodes({
      id: getId(),
      position: { x: Math.random() * 500, y: Math.random() * 500 },
      data: { label: 'New Node' },
      type: 'default',
    });
  }, [addNodes]);

  const logNodes = useCallback(() => {
    console.log('nodes', getNodes());
    console.log('edges', getEdges());
  }, [getNodes, getEdges]);

  const deleteSelectedElements = useCallback(() => {
    const selectedNodes = nodes.filter((node) => node.selected);
    const selectedEdges = edges.filter((edge) => edge.selected);
    void deleteElements({ nodes: selectedNodes, edges: selectedEdges });
  }, [deleteElements, nodes, edges]);

  const deleteSomeElements = useCallback(() => {
    void deleteElements({ nodes: [{ id: '2' }], edges: [{ id: 'e1-3' }] });
  }, [deleteElements]);

  const edgeAdded = useRef(false);

  useEffect(() => {
    if (!edgeAdded.current) {
      addEdges({ id: 'e3-4', source: '3', target: '4' });
      edgeAdded.current = true;
    }
  }, [addEdges]);

  const onResetNodes = useCallback(() => setNodesHook(initialNodes), [setNodesHook]);

  const onSetNodes = () => {
    setNodes([
      { id: 'a', type: 'default', position: { x: 0, y: 0 }, data: { label: 'Node a' } },
      { id: 'b', type: 'default', position: { x: 0, y: 150 }, data: { label: 'Node b' } },
    ]);
    setEdges([{ id: 'a-b', source: 'a', target: 'b' }]);
    void fitView();
  };

  const onUpdateNode = () => {
    updateNodeData('1', { label: 'update' });
    updateNodeData('2', { label: 'update' });
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={onNodeClick}
      onConnect={onConnect}
      onPaneClick={onPaneClick}
      colorMode={colorMode}
      fitView
      maxZoom={Infinity}
      debug
    >
      <Panel position="top-right">
        <div className="hud-panel" style={{ maxWidth: 420 }}>
          <div className="hud-row">
            <button
              type="button"
              className="btn"
              onClick={async () => {
                await zoomIn({ duration: 1200 });
                console.log('zoomIn success');
              }}
            >
              zoomIn
            </button>
            <button type="button" className="btn" onClick={() => void zoomOut({ duration: 0 })}>
              zoomOut
            </button>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                console.log('fit view start');
                await fitView({ duration: 1200, padding: 0.3 });
                console.log('fit view success');
              }}
            >
              fitView default
            </button>
            <button
              type="button"
              className="btn"
              onClick={async () => {
                console.log('fit view start');
                await fitView({ duration: 1200, padding: 0.3, ease: (t) => +t });
                console.log('fit view success');
              }}
            >
              fitView linear
            </button>
            <button type="button" className="btn" onClick={onAddNode}>
              add node
            </button>
            <button type="button" className="btn" onClick={onResetNodes}>
              reset nodes
            </button>
            <button type="button" className="btn" onClick={logNodes}>
              useNodes
            </button>
            <button type="button" className="btn" onClick={deleteSelectedElements}>
              deleteSelectedElements
            </button>
            <button type="button" className="btn" onClick={deleteSomeElements}>
              deleteSomeElements
            </button>
            <button type="button" className="btn" onClick={onSetNodes}>
              setNodes
            </button>
            <button type="button" className="btn" onClick={onUpdateNode}>
              updateNode
            </button>
          </div>
        </div>
      </Panel>
      <Background />
      <MiniMap />
    </WasmFlow>
  );
}

export function UseReactFlowExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <UseReactFlowInner colorMode={colorMode} />
    </WasmFlowProvider>
  );
}

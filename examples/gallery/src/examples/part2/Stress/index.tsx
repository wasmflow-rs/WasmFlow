import { useState, useCallback, useRef, useEffect } from 'react';
import {
  WasmFlow,
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  Controls,
  Background,
  Panel,
  WasmFlowProvider,
  useWasmFlow,
  type ColorMode,
  type Connection,
  type Edge,
  type EdgeChange,
  type Node,
  type NodeChange,
} from '@wasmflow-rs/react';

import { getNodesAndEdges } from './utils';
import { FrameRecorder, generateMouseEventParamsTargetingNode, nextFrame } from './performanceUtils';

const { nodes: initialNodes, edges: initialEdges } = getNodesAndEdges(25, 25);

const StressFlow = ({ colorMode }: { colorMode: ColorMode }) => {
  const [nodes, setNodes] = useState<Node[]>(initialNodes);
  const [edges, setEdges] = useState<Edge[]>(initialEdges);
  const { fitView } = useWasmFlow();
  const onConnect = useCallback((connection: Connection) => {
    setEdges((eds) => addEdge(connection, eds));
  }, []);

  const dragInViewport = async () => {
    // Note: selecting specifically node 18, as it's normally located in the right part of the viewport –
    // which means dragging it left is safe to do without scrolling the viewport.
    const nodeElement = document.querySelector('.wasm-flow__node[data-id="18"]');
    if (!nodeElement) throw new Error('Node with id 18 not found');

    const frameRecorder = new FrameRecorder();

    frameRecorder.setStage('mousedown');
    const mouseDownEvent = generateMouseEventParamsTargetingNode(nodeElement);
    nodeElement.dispatchEvent(new MouseEvent('mousedown', mouseDownEvent));
    await nextFrame();

    frameRecorder.setStage('mousemove');
    let currentXPosition = mouseDownEvent.clientX;
    for (let iteration = 0; iteration < 20; ++iteration) {
      const movementX = -5;
      currentXPosition += movementX;

      nodeElement.dispatchEvent(
        new MouseEvent('mousemove', {
          ...mouseDownEvent,
          clientX: currentXPosition,
          screenX: currentXPosition,
          movementX,
        }),
      );
      await nextFrame();
    }

    frameRecorder.setStage('mouseup');
    nodeElement.dispatchEvent(
      new MouseEvent('mouseup', {
        ...mouseDownEvent,
        clientX: currentXPosition,
        screenX: currentXPosition,
      }),
    );
    await nextFrame();

    await frameRecorder.endRecordingAsync();
    console.log('Frame durations:', frameRecorder.getFrames());
    console.log(
      'Frame durations for Observable (copy and paste to https://observablehq.com/@iamakulov/long-frame-visualizer):',
      frameRecorder.getFramesForObservable(),
    );
  };

  const dragOutsideViewport = async () => {
    const randomNodeIndex = Math.floor(Math.random() * nodes.length);
    const nodeElement = document.querySelector(`.wasm-flow__node[data-id="${nodes[randomNodeIndex].id}"]`);
    if (!nodeElement) throw new Error('Node not found');

    const frameRecorder = new FrameRecorder();

    frameRecorder.setStage('mousedown');
    const mouseDownEvent = generateMouseEventParamsTargetingNode(nodeElement);
    nodeElement.dispatchEvent(new MouseEvent('mousedown', mouseDownEvent));
    await nextFrame();

    frameRecorder.setStage('mousemove');
    let currentYPosition = 50;
    for (let iteration = 0; iteration < 20; ++iteration) {
      const movementY = Math.random() > 0.5 ? +2 : -2;
      currentYPosition += movementY;

      nodeElement.dispatchEvent(
        new MouseEvent('mousemove', {
          ...mouseDownEvent,
          clientY: currentYPosition,
          screenY: currentYPosition,
          movementY,
        }),
      );
      await nextFrame();
    }

    frameRecorder.setStage('mouseup');
    nodeElement.dispatchEvent(
      new MouseEvent('mouseup', {
        ...mouseDownEvent,
        clientY: currentYPosition,
        screenY: currentYPosition,
      }),
    );
    await nextFrame();

    await frameRecorder.endRecordingAsync();
    console.log('Frame durations:', frameRecorder.getFrames());
    console.log(
      'Frame durations for Observable (copy and paste to https://observablehq.com/@iamakulov/long-frame-visualizer):',
      frameRecorder.getFramesForObservable(),
    );
  };

  const selectNode = async () => {
    const randomNodeIndex = Math.floor(Math.random() * nodes.length);
    const nodeElement = document.querySelector(`.wasm-flow__node[data-id="${nodes[randomNodeIndex].id}"]`);
    if (!nodeElement) throw new Error('Node not found');

    const frameRecorder = new FrameRecorder();
    const mouseEvent = generateMouseEventParamsTargetingNode(nodeElement);

    frameRecorder.setStage('mousedown');
    nodeElement.dispatchEvent(new MouseEvent('mousedown', mouseEvent));
    await nextFrame();

    frameRecorder.setStage('click');
    nodeElement.dispatchEvent(new MouseEvent('click', mouseEvent));
    await nextFrame();

    frameRecorder.setStage('mouseup');
    nodeElement.dispatchEvent(new MouseEvent('mouseup', mouseEvent));
    await nextFrame();

    await frameRecorder.endRecordingAsync();
    console.log('Frame durations:', frameRecorder.getFrames());
    console.log(
      'Frame durations for Observable (copy and paste to https://observablehq.com/@iamakulov/long-frame-visualizer):',
      frameRecorder.getFramesForObservable(),
    );
  };

  const [key, setKey] = useState(0);
  const frameRecorderRef = useRef<FrameRecorder | null>(null);
  function remount() {
    frameRecorderRef.current = new FrameRecorder();
    setKey((k) => k + 1);
  }
  useEffect(() => {
    const frameRecorder = frameRecorderRef.current;
    if (!frameRecorder) return;

    void frameRecorder.endRecordingAsync().then(() => {
      console.log('Frame durations:', frameRecorder.getFrames());
      console.log(
        'Frame durations for Observable (copy and paste to https://observablehq.com/@iamakulov/long-frame-visualizer):',
        frameRecorder.getFramesForObservable(),
      );

      frameRecorderRef.current = null;
    });
  }, [key]);

  const updatePos = () => {
    setNodes((nds) => {
      return nds.map((n) => {
        return {
          ...n,
          position: {
            x: Math.random() * window.innerWidth * 4,
            y: Math.random() * window.innerHeight * 4,
          },
        };
      });
    });
    void fitView();
  };

  const updateElements = () => {
    const grid = Math.ceil(Math.random() * 10);
    const nextElements = getNodesAndEdges(grid, grid);
    setNodes(nextElements.nodes);
    setEdges(nextElements.edges);
  };

  const onNodesChange = useCallback((changes: NodeChange<Node>[]) => {
    setNodes((ns) => applyNodeChanges(changes, ns));
  }, []);

  const onEdgeChange = useCallback((changes: EdgeChange<Edge>[]) => {
    setEdges((es) => applyEdgeChanges(changes, es));
  }, []);

  return (
    <WasmFlow
      key={key}
      nodes={nodes}
      edges={edges}
      onConnect={onConnect}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgeChange}
      minZoom={0.2}
      colorMode={colorMode}
      fitView
    >
      <Controls />
      <Background />

      <Panel position="top-right" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: 420, justifyContent: 'flex-end' }}>
        <button type="button" onClick={() => void selectNode()}>select node</button>
        <button type="button" onClick={() => void dragInViewport()}>drag node within the viewport</button>
        <button type="button" onClick={() => void dragOutsideViewport()}>drag node outside of the viewport</button>
        <button type="button" onClick={remount}>re-mount</button>
        <button type="button" onClick={updatePos}>change pos</button>
        <button type="button" onClick={updateElements}>update elements</button>
        <button
          type="button"
          onClick={() => {
            setNodes((nds) => [
              ...nds,
              { id: (nds.length + 1).toString(), position: { x: 0, y: 0 }, data: { label: `Node ${nds.length + 1}` } },
            ]);
          }}
        >
          Add element
        </button>
      </Panel>
    </WasmFlow>
  );
};

export default function StressFlowProvider({ colorMode }: { colorMode: ColorMode }) {
  return (
    <WasmFlowProvider>
      <StressFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}

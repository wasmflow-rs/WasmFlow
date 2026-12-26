import { useCallback, useEffect, useState, type ChangeEventHandler, type MouseEvent } from 'react';
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  Position,
  WasmFlow,
  WasmFlowProvider,
  addEdge,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type AriaLabelConfig,
  type BackgroundProps,
  type ColorMode,
  type Connection,
  type Edge,
  type FitViewOptions,
  type Node,
  type OnConnect,
  type OnNodeDrag,
  type WasmFlowInstance,
  type XYPosition,
} from '@wasmflow-rs/react';

type Props = { colorMode: 'light' | 'dark' };

/* -------------------------------------------------------------------------- */
/* 1. A11y                                                                    */
/* -------------------------------------------------------------------------- */

const a11yNodes: Node[] = [
  {
    id: '1',
    type: 'input',
    data: { label: 'A11y Node 1' },
    position: { x: 250, y: 5 },
    className: 'light',
    domAttributes: {
      tabIndex: 10,
      'aria-roledescription': 'A11y Node',
    },
  },
  { id: '2', data: { label: 'Node 2' }, position: { x: 1000, y: 100 } },
  {
    id: '3',
    data: { label: 'Node 3' },
    position: { x: 100, y: 100 },
    className: 'light',
    ariaRole: 'button',
  },
  { id: '4', data: { label: 'Node 4' }, position: { x: 300, y: 100 } },
  { id: '5', data: { label: 'Node 5' }, position: { x: 400, y: 200 } },
  { id: '6', data: { label: 'Node 6' }, position: { x: -1000, y: 200 } },
];

const a11yEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e1-4', source: '1', target: '4' },
  { id: 'e1-5', source: '4', target: '5' },
  { id: 'e1-6', source: '3', target: '6' },
];

const a11yLabelConfig: Partial<AriaLabelConfig> = {
  'node.a11yDescription.default': 'Custom Node Desc.',
  'node.a11yDescription.keyboardDisabled': 'Custom Keyboard Desc.',
  'node.a11yDescription.ariaLiveMessage': ({ direction, x, y }) =>
    `Custom Moved selected node ${direction}. New position, x: ${x}, y: ${y}`,
  'edge.a11yDescription.default': 'Custom Edge Desc.',
  'controls.ariaLabel': 'Custom Controls Aria Label',
  'controls.zoomIn.ariaLabel': 'Custom Zoom in',
  'controls.zoomOut.ariaLabel': 'Custom Zoom Out',
  'controls.fitView.ariaLabel': 'Custom Fit View',
  'controls.interactive.ariaLabel': 'Custom Toggle Interactivity',
  'minimap.ariaLabel': 'Custom Aria Label',
};

function A11yInner({ colorMode }: Props) {
  const [autoPanOnNodeFocus, setAutoPanOnNodeFocus] = useState(true);

  return (
    <WasmFlow
      defaultNodes={a11yNodes}
      defaultEdges={a11yEdges}
      autoPanOnNodeFocus={autoPanOnNodeFocus}
      selectNodesOnDrag={false}
      elevateEdgesOnSelect
      elevateNodesOnSelect={false}
      nodeDragThreshold={0}
      ariaLabelConfig={a11yLabelConfig}
      colorMode={colorMode}
    >
      <Background variant={BackgroundVariant.Dots} />
      <MiniMap />
      <Controls />
      <Panel position="top-right" className="wf-p1-panel">
        <label htmlFor="wf-p1-focus-pannable">
          <input
            id="wf-p1-focus-pannable"
            type="checkbox"
            checked={autoPanOnNodeFocus}
            onChange={(event) => setAutoPanOnNodeFocus(event.target.checked)}
          />
          autoPanOnNodeFocus
        </label>
      </Panel>
    </WasmFlow>
  );
}

export function A11yExample(props: Props) {
  return (
    <WasmFlowProvider>
      <A11yInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 2. Backgrounds                                                             */
/* -------------------------------------------------------------------------- */

const backgroundsInitialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 50, y: 50 } },
];

function BackgroundFlow({
  id,
  bgProps,
  colorMode,
}: {
  id: string;
  bgProps: BackgroundProps[];
  colorMode: 'light' | 'dark';
}) {
  const [nodes, , onNodesChange] = useNodesState(backgroundsInitialNodes);

  return (
    <WasmFlowProvider>
      <WasmFlow nodes={nodes} onNodesChange={onNodesChange} id={id} colorMode={colorMode}>
        {bgProps.map((props, idx) => (
          <Background key={idx} id={idx.toString()} {...props} />
        ))}
      </WasmFlow>
    </WasmFlowProvider>
  );
}

export function BackgroundsExample({ colorMode }: Props) {
  return (
    <div className="wf-p1-backgrounds">
      <BackgroundFlow id="flow-a" bgProps={[{ variant: BackgroundVariant.Dots }]} colorMode={colorMode} />
      <BackgroundFlow
        id="flow-b"
        bgProps={[{ variant: BackgroundVariant.Lines, gap: [50, 50] }]}
        colorMode={colorMode}
      />
      <BackgroundFlow
        id="flow-c"
        bgProps={[{ variant: BackgroundVariant.Cross, gap: [100, 50] }]}
        colorMode={colorMode}
      />
      <BackgroundFlow
        id="flow-d"
        bgProps={[
          { variant: BackgroundVariant.Lines, gap: 10 },
          { variant: BackgroundVariant.Lines, gap: 100, offset: 2, color: '#ccc' },
        ]}
        colorMode={colorMode}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 3. Basic                                                                   */
/* -------------------------------------------------------------------------- */

const basicInitialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light' },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const basicInitialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2', animated: true },
  { id: 'e1-3', source: '1', target: '3' },
];

const basicFitViewOptions: FitViewOptions = {
  padding: { top: '100px', left: '0%', right: '10%', bottom: 0.1 },
};

const basicOnNodeDrag: OnNodeDrag = (_, node, nodes) => console.log('drag', node, nodes);
const basicOnNodeDragStart: OnNodeDrag = (_, node, nodes) => console.log('drag start', node, nodes);
const basicOnNodeDragStop: OnNodeDrag = (_, node, nodes) => console.log('drag stop', node, nodes);
const basicOnNodeClick = (_: MouseEvent, node: Node) => console.log('click', node);
const printSelectionEvent = (name: string) => (_: Event, nodes: Node[]) =>
  console.log(name, nodes);

function BasicInner({ colorMode }: Props) {
  const {
    addNodes,
    setNodes,
    getNodes,
    setEdges,
    getEdges,
    deleteElements,
    updateNodeData,
    toObject,
    setViewport,
    fitView,
  } = useReactFlow();
  const [isHidden, setIsHidden] = useState(false);

  const updatePos = () => {
    setNodes((nodes) =>
      nodes.map((node) => ({
        ...node,
        position: { x: Math.random() * 400, y: Math.random() * 400 },
      })),
    );
  };

  const logToObject = () => console.log(toObject());
  const resetTransform = () => void setViewport({ x: 0, y: 0, zoom: 1 });

  const toggleClassnames = () => {
    setNodes((nodes) =>
      nodes.map((node) => ({
        ...node,
        className: node.className === 'light' ? 'dark' : 'light',
      })),
    );
  };

  const deleteSelectedElements = useCallback(() => {
    const selectedNodes = getNodes().filter((node) => node.selected);
    const selectedEdges = getEdges().filter((edge) => edge.selected);
    void deleteElements({ nodes: selectedNodes, edges: selectedEdges });
  }, [deleteElements, getEdges, getNodes]);

  const deleteSomeElements = useCallback(() => {
    void deleteElements({ nodes: [{ id: '2' }], edges: [{ id: 'e1-3' }] });
  }, [deleteElements]);

  const onSetNodes = () => {
    setNodes([
      { id: 'a', position: { x: 0, y: 0 }, data: { label: 'Node a' } },
      { id: 'b', position: { x: 0, y: 150 }, data: { label: 'Node b' } },
    ]);
    setEdges([{ id: 'a-b', source: 'a', target: 'b' }]);
    void fitView();
  };

  const onUpdateNode = () => {
    updateNodeData('1', { label: 'update' });
    updateNodeData('2', { label: 'update' });
  };

  const addNode = () => {
    addNodes({
      id: `${Math.random()}`,
      data: { label: 'Node' },
      position: { x: Math.random() * 300, y: Math.random() * 300 },
      className: 'light',
    });
    void fitView();
  };

  return (
    <div className="wf-p1-root">
      <WasmFlow
        defaultNodes={basicInitialNodes}
        defaultEdges={basicInitialEdges}
        onNodesChange={console.log}
        onNodeClick={basicOnNodeClick}
        onNodeDragStop={basicOnNodeDragStop}
        onNodeDragStart={basicOnNodeDragStart}
        onNodeDrag={basicOnNodeDrag}
        onSelectionDragStart={printSelectionEvent('selection drag start')}
        onSelectionDrag={printSelectionEvent('selection drag')}
        onSelectionDragStop={printSelectionEvent('selection drag stop')}
        className="react-flow-basic-example"
        style={{ display: isHidden ? 'none' : 'block' }}
        minZoom={0.2}
        maxZoom={4}
        fitView
        fitViewOptions={basicFitViewOptions}
        selectNodesOnDrag={false}
        elevateEdgesOnSelect
        elevateNodesOnSelect={false}
        autoPanOnSelection
        nodeDragThreshold={0}
        colorMode={colorMode}
      >
        <Background variant={BackgroundVariant.Dots} />
        <MiniMap />
        <Controls />
        <Panel position="top-right" className="wf-p1-panel" style={{ maxWidth: 320 }}>
          <div className="wf-p1-row">
            <button type="button" onClick={resetTransform}>reset transform</button>
            <button type="button" onClick={updatePos}>change pos</button>
            <button type="button" onClick={toggleClassnames}>toggle classnames</button>
            <button type="button" onClick={logToObject}>toObject</button>
            <button type="button" onClick={deleteSelectedElements}>deleteSelectedElements</button>
            <button type="button" onClick={deleteSomeElements}>deleteSomeElements</button>
            <button type="button" onClick={onSetNodes}>setNodes</button>
            <button type="button" onClick={onUpdateNode}>updateNode</button>
            <button type="button" onClick={addNode}>addNode</button>
          </div>
        </Panel>
      </WasmFlow>
      <button
        type="button"
        className="wf-p1-btn"
        onClick={() => setIsHidden((h) => !h)}
        style={{ position: 'absolute', zIndex: 10, right: 12, top: 120 }}
      >
        {isHidden ? 'Show' : 'Hide'} Flow
      </button>
    </div>
  );
}

export function BasicExample(props: Props) {
  return (
    <WasmFlowProvider>
      <BasicInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. ColorMode                                                               */
/* -------------------------------------------------------------------------- */

const colorModeNodeDefaults = {
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
};

const colorModeInitialNodes: Node[] = [
  { id: 'A', type: 'input', position: { x: 0, y: 150 }, data: { label: 'A' }, ...colorModeNodeDefaults },
  { id: 'B', position: { x: 250, y: 0 }, data: { label: 'B' }, ...colorModeNodeDefaults },
  { id: 'C', position: { x: 250, y: 150 }, data: { label: 'C' }, ...colorModeNodeDefaults },
  { id: 'D', position: { x: 250, y: 300 }, data: { label: 'D' }, ...colorModeNodeDefaults },
];

const colorModeInitialEdges: Edge[] = [
  { id: 'A-B', source: 'A', target: 'B' },
  { id: 'A-C', source: 'A', target: 'C' },
  { id: 'A-D', source: 'A', target: 'D' },
];

type PageTheme = 'system' | ColorMode;

function ColorModeInner({ colorMode }: Props) {
  const [pageTheme, setPageTheme] = useState<PageTheme>('system');
  const [forceColorMode, setForceColorMode] = useState<ColorMode | undefined>(undefined);
  const [nodes, , onNodesChange] = useNodesState(colorModeInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(colorModeInitialEdges);

  useEffect(() => {
    const prev = document.documentElement.getAttribute('data-theme');
    return () => {
      if (prev === null) {
        document.documentElement.removeAttribute('data-theme');
      } else {
        document.documentElement.setAttribute('data-theme', prev);
      }
    };
  }, []);

  const onConnect: OnConnect = useCallback(
    (params) => {
      console.log('on connect', params);
      setEdges((eds) => addEdge(params, eds));
    },
    [setEdges],
  );

  const onPageThemeChange: ChangeEventHandler<HTMLSelectElement> = (evt) => {
    const value = evt.target.value as PageTheme;
    setPageTheme(value);
    if (value === 'system') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', value);
    }
  };

  const onForceColorModeChange: ChangeEventHandler<HTMLSelectElement> = (evt) => {
    const value = evt.target.value;
    setForceColorMode(value === 'none' ? undefined : (value as ColorMode));
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      colorMode={colorMode}
      forceColorMode={forceColorMode}
      fitView
    >
      <MiniMap />
      <Background />
      <Controls />
      <Panel position="top-right" className="wf-p1-panel">
        <label>
          Page theme (html data-theme)
          <select onChange={onPageThemeChange} value={pageTheme} data-testid="colormode-select">
            <option value="system">system</option>
            <option value="light">light</option>
            <option value="dark">dark</option>
          </select>
        </label>
        <label>
          Force color mode (flow only)
          <select
            onChange={onForceColorModeChange}
            value={forceColorMode ?? 'none'}
            data-testid="force-colormode-select"
          >
            <option value="none">none</option>
            <option value="light">light</option>
            <option value="dark">dark</option>
          </select>
        </label>
      </Panel>
    </WasmFlow>
  );
}

export function ColorModeExample(props: Props) {
  return (
    <WasmFlowProvider>
      <ColorModeInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 5. DefaultNodes                                                            */
/* -------------------------------------------------------------------------- */

const defaultNodesList: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 }, className: 'light' },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 }, className: 'light' },
  { id: '3', type: 'output', data: { label: 'Node 3' }, position: { x: 400, y: 100 }, className: 'light' },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 }, className: 'light' },
];

const defaultEdgesList: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
];

const defaultNodesEdgeOptions = { animated: true };

function DefaultNodesInner({ colorMode }: Props) {
  const instance = useReactFlow();

  const logToObject = () => console.log(instance.toObject());
  const resetTransform = () => void instance.setViewport({ x: 0, y: 0, zoom: 1 });

  const updateNodePositions = () => {
    instance.setNodes((nodes) =>
      nodes.map((node) => ({
        ...node,
        position: { x: Math.random() * 400, y: Math.random() * 400 },
      })),
    );
  };

  const updateEdgeColors = () => {
    instance.setEdges((edges) =>
      edges.map((edge) => ({
        ...edge,
        style: { stroke: '#ff5050' },
      })),
    );
  };

  return (
    <WasmFlow
      defaultNodes={defaultNodesList}
      defaultEdges={defaultEdgesList}
      defaultEdgeOptions={defaultNodesEdgeOptions}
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

export function DefaultNodesExample(props: Props) {
  return (
    <WasmFlowProvider>
      <DefaultNodesInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 6. Empty                                                                   */
/* -------------------------------------------------------------------------- */

const emptyOnInit = (instance: WasmFlowInstance) => console.log('flow loaded:', instance);
const emptyOnNodeClick = (_: MouseEvent, node: Node) => console.log('click', node);
const emptyOnNodeDragStop: OnNodeDrag = (_, node) => console.log('drag stop', node);

function EmptyInner({ colorMode }: Props) {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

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
        x: Math.random() * 600,
        y: Math.random() * 400,
      },
    };
    setNodes((nds) => nds.concat(newNode));
  };

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onInit={emptyOnInit}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={emptyOnNodeClick}
      onConnect={onConnect}
      onNodeDragStop={emptyOnNodeDragStop}
      onlyRenderVisibleElements={false}
      colorMode={colorMode}
    >
      <Controls />
      <Background variant={BackgroundVariant.Lines} />
      <Panel position="top-left">
        <button type="button" className="wf-p1-btn" onClick={addRandomNode}>
          add node
        </button>
      </Panel>
    </WasmFlow>
  );
}

export function EmptyExample(props: Props) {
  return (
    <WasmFlowProvider>
      <EmptyInner {...props} />
    </WasmFlowProvider>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. InteractiveMinimap                                                      */
/* -------------------------------------------------------------------------- */

const minimapInitialNodes: Node[] = [
  { id: '1', data: { label: 'Node 1' }, position: { x: 0, y: 0 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 0, y: 200 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 200, y: 0 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 1000, y: 0 } },
  { id: '5', data: { label: 'Node 5' }, position: { x: 1000, y: 200 } },
  { id: '6', data: { label: 'Node 6' }, position: { x: 800, y: 0 } },
  { id: '7', data: { label: 'Node 7' }, position: { x: 0, y: 1000 } },
  { id: '8', data: { label: 'Node 8' }, position: { x: 0, y: 800 } },
  { id: '9', data: { label: 'Node 9' }, position: { x: 200, y: 1000 } },
  { id: '10', data: { label: 'Node 10' }, position: { x: 1000, y: 1000 } },
  { id: '11', data: { label: 'Node 11' }, position: { x: 800, y: 1000 } },
  { id: '12', data: { label: 'Node 12' }, position: { x: 1000, y: 800 } },
];

const minimapDefaultEdgeOptions = { zIndex: 0 };

function InteractiveMinimapInner({ colorMode }: Props) {
  const instance = useReactFlow();
  const [inverse, setInverse] = useState(false);

  const updatePos = () => {
    instance.setNodes((nodes) =>
      nodes.map((node) => ({
        ...node,
        position: { x: Math.random() * 400, y: Math.random() * 400 },
      })),
    );
  };

  const logToObject = () => console.log(instance.toObject());
  const resetTransform = () => void instance.setViewport({ x: 0, y: 0, zoom: 1 });
  const toggleInverse = () => setInverse((v) => !v);

  const toggleClassnames = () => {
    instance.setNodes((nodes) =>
      nodes.map((node) => ({
        ...node,
        className: node.className === 'light' ? 'dark' : 'light',
      })),
    );
  };

  const onMiniMapClick = useCallback((_: MouseEvent, pos: XYPosition) => {
    console.log(pos);
  }, []);

  const onMiniMapNodeClick = useCallback((_: MouseEvent, node: Node) => {
    console.log(node);
  }, []);

  return (
    <WasmFlow
      defaultNodes={minimapInitialNodes}
      defaultEdges={[]}
      onNodeClick={basicOnNodeClick}
      onNodeDragStop={basicOnNodeDragStop}
      onNodeDrag={basicOnNodeDrag}
      className="react-flow-basic-example"
      minZoom={0.2}
      maxZoom={4}
      defaultEdgeOptions={minimapDefaultEdgeOptions}
      selectNodesOnDrag={false}
      fitView
      colorMode={colorMode}
    >
      <Background variant={BackgroundVariant.Dots} />
      <MiniMap
        onClick={onMiniMapClick}
        onNodeClick={onMiniMapNodeClick}
        pannable
        zoomable
        inversePan={inverse}
      />
      <Controls />
      <Panel position="top-right" className="wf-p1-panel">
        <div className="wf-p1-row">
          <button type="button" onClick={resetTransform}>reset transform</button>
          <button type="button" onClick={updatePos}>change pos</button>
          <button type="button" onClick={toggleClassnames}>toggle classnames</button>
          <button type="button" onClick={logToObject}>toObject</button>
          <button type="button" onClick={toggleInverse}>
            {inverse ? 'un-inverse pan' : 'inverse pan'}
          </button>
        </div>
      </Panel>
    </WasmFlow>
  );
}

export function InteractiveMinimapExample(props: Props) {
  return (
    <WasmFlowProvider>
      <InteractiveMinimapInner {...props} />
    </WasmFlowProvider>
  );
}

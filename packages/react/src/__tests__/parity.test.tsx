// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { StrictMode, useCallback, useEffect, useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  addEdge,
  Background,
  BackgroundVariant,
  BaseEdge,
  BatchProvider,
  BezierEdge,
  ControlButton,
  Controls,
  EdgeLabelRenderer,
  EdgeText,
  EdgeToolbar,
  experimental_useOnEdgesChangeMiddleware,
  experimental_useOnNodesChangeMiddleware,
  getElementsDiffChanges,
  getSimpleBezierPath,
  Handle,
  initWasmSync,
  isEdge,
  isNode,
  MiniMap,
  MiniMapNode,
  NodeResizeControl,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
  ReactFlow,
  ReactFlowProvider,
  reconnectEdge,
  ResizeControlVariant,
  SelectionListener,
  SimpleBezierEdge,
  SmoothStepEdge,
  StepEdge,
  StraightEdge,
  useConnection,
  useEdge,
  useEdges,
  useEdgesData,
  useEdgesState,
  useEqualSelector,
  useHandleConnections,
  useInternalNode,
  useInternalNodes,
  useKeyPress,
  useNode,
  useNodeConnections,
  useNodeId,
  useNodes,
  useNodesData,
  useNodesInitialized,
  useNodesState,
  useOnSelectionChange,
  useOnViewportChange,
  useReactFlow,
  useReactFlowStoreApi,
  useSelectionStore,
  useShallow,
  useUpdateNodeInternals,
  useViewport,
  useViewportStore,
  useVisibleEdgeIds,
  useVisibleNodeIds,
  useWasmFlow,
  useWasmFlowStore,
  ViewportPortal,
  WasmFlow,
  WasmFlowProvider,
  type Edge,
  type EdgeChange,
  type MiniMapNodeProps,
  type Node,
  type NodeChange,
  type WasmFlowInstance,
} from '../index';

beforeAll(() => {
  const wasmBytes = readFileSync(
    resolve(import.meta.dirname, '../../../system/pkg/wasmflow_wasm_bg.wasm'),
  );
  initWasmSync(wasmBytes);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const makeNode = (id: string, x = 0, y = 0, extra?: Partial<Node>): Node => ({
  id,
  type: 'default',
  position: { x, y },
  data: { label: `Node ${id}` },
  measured: { width: 100, height: 40 },
  ...extra,
});

const makeEdge = (id: string, source: string, target: string, extra?: Partial<Edge>): Edge => ({
  id,
  source,
  target,
  ...extra,
});

describe('@wasmflow-rs/react parity exports', () => {
  it('exports all required components, hooks, guards, and runtime values', () => {
    expect(ReactFlow).toBe(WasmFlow);
    expect(ReactFlowProvider).toBe(WasmFlowProvider);
    expect(useReactFlow).toBe(useWasmFlow);
    expect(useReactFlowStoreApi).toBe(useWasmFlowStore);

    expect(ResizeControlVariant.Handle).toBe('handle');
    expect(ResizeControlVariant.Line).toBe('line');

    for (const fn of [
      Handle,
      EdgeText,
      BaseEdge,
      BezierEdge,
      SimpleBezierEdge,
      getSimpleBezierPath,
      SmoothStepEdge,
      StepEdge,
      StraightEdge,
      Panel,
      EdgeLabelRenderer,
      ViewportPortal,
      Background,
      Controls,
      ControlButton,
      MiniMap,
      MiniMapNode,
      NodeResizer,
      NodeResizeControl,
      NodeToolbar,
      EdgeToolbar,
      SelectionListener,
      BatchProvider,
      useShallow,
      useEqualSelector,
      useVisibleNodeIds,
      useVisibleEdgeIds,
      useNodes,
      useNode,
      useInternalNode,
      useInternalNodes,
      useEdges,
      useEdge,
      useNodesData,
      useEdgesData,
      useNodesInitialized,
      useNodeConnections,
      useHandleConnections,
      useConnection,
      useNodeId,
      useViewport,
      useKeyPress,
      useUpdateNodeInternals,
      useNodesState,
      useEdgesState,
      useOnViewportChange,
      useOnSelectionChange,
      experimental_useOnNodesChangeMiddleware,
      experimental_useOnEdgesChangeMiddleware,
      isNode,
      isEdge,
      addEdge,
      reconnectEdge,
    ]) {
      expect(fn).toBeDefined();
    }

    expect(BackgroundVariant.Dots).toBe('dots');
    expect(isNode(makeNode('1'))).toBe(true);
    expect(isNode(makeEdge('e1', '1', '2'))).toBe(false);
    expect(isEdge(makeEdge('e1', '1', '2'))).toBe(true);
    expect(isEdge(makeNode('1'))).toBe(false);

    const [path, lx, ly] = getSimpleBezierPath({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 100,
      targetY: 50,
      targetPosition: Position.Left,
    });
    expect(path.startsWith('M0,0 C')).toBe(true);
    expect(typeof lx).toBe('number');
    expect(typeof ly).toBe('number');

    const added = addEdge({ source: '1', target: '2', sourceHandle: null, targetHandle: null }, []);
    expect(added).toHaveLength(1);
    const reconnected = reconnectEdge(
      added[0],
      { source: '1', target: '3', sourceHandle: null, targetHandle: null },
      added,
    );
    expect(reconnected[0].target).toBe('3');
  });
});

describe('BatchProvider, diffing, and middlewares', () => {
  it('computes minimal add/replace/remove changes via getElementsDiffChanges', () => {
    const n1 = makeNode('1');
    const n2 = makeNode('2');
    const n2Updated = { ...n2, data: { label: 'Updated 2' } };
    const n3 = makeNode('3');

    const lookup = new Map<string, any>([
      ['1', { ...n1, internals: { positionAbsolute: n1.position, z: 0, isParent: false, userNode: n1 } }],
      ['2', { ...n2, internals: { positionAbsolute: n2.position, z: 0, isParent: false, userNode: n2 } }],
      ['removed', { ...makeNode('removed'), internals: { positionAbsolute: { x: 0, y: 0 }, z: 0, isParent: false, userNode: makeNode('removed') } }],
    ]);

    const changes = getElementsDiffChanges({ items: [n1, n2Updated, n3], lookup });
    expect(changes.map((c) => [c.type, c.id])).toEqual([
      ['replace', '2'],
      ['add', '3'],
      ['remove', 'removed'],
    ]);
  });

  it('batches multiple synchronous setNodes/addNodes/setEdges/addEdges calls in the same tick', () => {
    const nodeChangesSpy = vi.fn<(changes: NodeChange[]) => void>();
    const edgeChangesSpy = vi.fn<(changes: EdgeChange[]) => void>();
    let rf!: WasmFlowInstance;

    const n1 = makeNode('1');
    const e1 = makeEdge('e1', '1', '2');

    function Capture() {
      rf = useWasmFlow();
      return null;
    }

    render(
      <WasmFlow
        nodes={[n1]}
        edges={[e1]}
        defaultEdgeOptions={{ animated: true }}
        onNodesChange={nodeChangesSpy}
        onEdgesChange={edgeChangesSpy}
      >
        <Capture />
      </WasmFlow>,
    );

    nodeChangesSpy.mockClear();
    edgeChangesSpy.mockClear();

    act(() => {
      rf.addNodes(makeNode('2', 100, 0));
      rf.addNodes(makeNode('3', 200, 0));
      rf.setNodes((prev) => [...prev, makeNode('4', 300, 0)]);
      rf.addEdges(makeEdge('e2', '2', '3'));
      rf.setEdges((prev) => [...prev, makeEdge('e3', '3', '4')]);
    });

    expect(nodeChangesSpy).toHaveBeenCalledTimes(1);
    expect(nodeChangesSpy.mock.calls[0][0].map((c) => [c.type, c.id])).toEqual([
      ['add', '2'],
      ['add', '3'],
      ['add', '4'],
    ]);

    // Raw edge reference `e1` is preserved despite `defaultEdgeOptions`, so zero spurious replace!
    expect(edgeChangesSpy).toHaveBeenCalledTimes(1);
    expect(edgeChangesSpy.mock.calls[0][0].map((c) => [c.type, c.id])).toEqual([
      ['add', 'e2'],
      ['add', 'e3'],
    ]);
  });

  it('applies experimental node and edge change middlewares and cleans up on unmount', () => {
    const onNodesChange = vi.fn();
    const onEdgesChange = vi.fn();
    let rf!: WasmFlowInstance;

    function MiddlewareHost({ active }: { active: boolean }) {
      return active ? <Middlewares /> : null;
    }

    function Middlewares() {
      const nodeMw = useCallback(
        (changes: NodeChange[]) => changes.filter((c) => c.id !== 'blocked-node'),
        [],
      );
      const edgeMw = useCallback(
        (changes: EdgeChange[]) => changes.filter((c) => c.id !== 'blocked-edge'),
        [],
      );
      experimental_useOnNodesChangeMiddleware(nodeMw);
      experimental_useOnEdgesChangeMiddleware(edgeMw);
      return null;
    }

    function Capture() {
      rf = useWasmFlow();
      return null;
    }

    const { rerender } = render(
      <WasmFlow nodes={[makeNode('1')]} edges={[]} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}>
        <Capture />
        <MiddlewareHost active />
      </WasmFlow>,
    );

    onNodesChange.mockClear();
    onEdgesChange.mockClear();

    act(() => {
      rf.addNodes([makeNode('blocked-node'), makeNode('allowed-node')]);
      rf.addEdges([makeEdge('blocked-edge', '1', '2'), makeEdge('allowed-edge', '1', '3')]);
    });

    expect(onNodesChange).toHaveBeenCalledTimes(1);
    expect(onNodesChange.mock.calls[0][0].map((c: NodeChange) => c.id)).toEqual(['allowed-node']);
    expect(onEdgesChange).toHaveBeenCalledTimes(1);
    expect(onEdgesChange.mock.calls[0][0].map((c: EdgeChange) => c.id)).toEqual(['allowed-edge']);

    // Unmount middlewares -> blocked IDs pass through again
    rerender(
      <WasmFlow nodes={[makeNode('1')]} edges={[]} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}>
        <Capture />
        <MiddlewareHost active={false} />
      </WasmFlow>,
    );
    onNodesChange.mockClear();
    act(() => {
      rf.addNodes(makeNode('blocked-node'));
    });
    expect(onNodesChange.mock.calls[0][0].map((c: NodeChange) => c.id)).toEqual(['blocked-node']);
  });
});

describe('EdgeText measurement', () => {
  it('measures real getBBox, hides when width is 0, and becomes visible once measured', () => {
    const getBBoxMock = vi
      .fn()
      .mockReturnValueOnce({ x: 0, y: 0, width: 0, height: 0 })
      .mockReturnValueOnce({ x: 0, y: 0, width: 80, height: 16 });
    Object.defineProperty(SVGElement.prototype, 'getBBox', {
      configurable: true,
      writable: true,
      value: getBBoxMock,
    });

    try {
      const { container, rerender } = render(
        <svg>
          <EdgeText x={100} y={50} label="Zero" labelBgPadding={[4, 6]} />
        </svg>,
      );

      const g1 = container.querySelector('g.wasm-flow__edge-textwrapper')!;
      expect(getBBoxMock).toHaveBeenCalledTimes(1);
      expect(g1.getAttribute('visibility')).toBe('hidden');

      rerender(
        <svg>
          <EdgeText x={100} y={50} label="Measured" labelBgPadding={[4, 6]} />
        </svg>,
      );

      const g2 = container.querySelector('g.wasm-flow__edge-textwrapper')!;
      const rect = container.querySelector('rect.wasm-flow__edge-textbg')!;
      expect(getBBoxMock).toHaveBeenCalledTimes(2);
      expect(g2.getAttribute('visibility')).toBe('visible');
      expect(g2.getAttribute('transform')).toBe('translate(60 42)');
      expect(rect.getAttribute('width')).toBe('88');
      expect(rect.getAttribute('height')).toBe('28');
    } finally {
      delete (SVGElement.prototype as any).getBBox;
    }
  });

  it('falls back safely in jsdom when getBBox is unavailable', () => {
    const { container } = render(
      <svg>
        <EdgeText x={10} y={20} label="Hello" />
      </svg>,
    );
    const g = container.querySelector('g.wasm-flow__edge-textwrapper')!;
    expect(g.getAttribute('visibility')).toBe('visible');
    expect(container.textContent).toBe('Hello');
  });
});

describe('MiniMap micro-details', () => {
  it('supports nodeComponent, nodeClassName callback, shapeRendering, ariaLabel=null, and style width/height parsing', () => {
    const received: MiniMapNodeProps[] = [];
    const CustomMiniNode = (props: MiniMapNodeProps) => {
      received.push(props);
      return <MiniMapNode {...props} />;
    };

    const { container, rerender } = render(
      <WasmFlow nodes={[makeNode('1', 0, 0, { selected: true })]} edges={[]}>
        <MiniMap
          style={{ width: '240px', height: '180px' }}
          ariaLabel={null}
          shapeRendering="geometricPrecision"
          nodeClassName={(n) => `custom-${n.id}`}
          nodeComponent={CustomMiniNode}
        />
      </WasmFlow>,
    );

    const svg = container.querySelector('svg.wasm-flow__minimap-svg')!;
    expect(svg.getAttribute('width')).toBe('240');
    expect(svg.getAttribute('height')).toBe('180');
    expect(svg.getAttribute('aria-labelledby')).toBeNull();
    expect(svg.querySelector('title')).toBeNull();

    const rect = container.querySelector('rect.wasm-flow__minimap-node')!;
    expect(rect.getAttribute('class')).toContain('custom-1');
    expect(rect.getAttribute('class')).toContain('selected');
    expect(rect.getAttribute('shape-rendering')).toBe('geometricPrecision');
    expect(received.length).toBeGreaterThan(0);

    rerender(
      <WasmFlow nodes={[makeNode('1', 0, 0)]} edges={[]}>
        <MiniMap ariaLabel="Flow Overview" nodeClassName="static-cls" />
      </WasmFlow>,
    );
    const svg2 = container.querySelector('svg.wasm-flow__minimap-svg')!;
    expect(svg2.querySelector('title')?.textContent).toBe('Flow Overview');
    expect(container.querySelector('rect.wasm-flow__minimap-node')?.getAttribute('class')).toContain(
      'static-cls',
    );
  });
});

describe('Hooks, SelectionListener, and fitView promise', () => {
  it('wires node/edge lookup hooks, data hooks, connections, selection listeners, and viewport hooks', async () => {
    const onSelectionProp = vi.fn();
    const onSelectionHook = vi.fn();
    const onViewportProp = vi.fn();
    const onViewportHook = vi.fn();
    const onConnectSpy = vi.fn();
    const onDisconnectSpy = vi.fn();

    let snapshot: any = {};
    let rf!: WasmFlowInstance;

    function Inspector() {
      rf = useWasmFlow();
      const store = useWasmFlowStore();
      const nodes = useNodes();
      const node1 = useNode('1');
      const internal1 = useInternalNode('1');
      const internalsSubset = useInternalNodes(['1', 'missing']);
      const allInternals = useInternalNodes();
      const edges = useEdges();
      const edge1 = useEdge('e1');
      const singleNodeData = useNodesData('1');
      const multiNodeData = useNodesData(['1', '2']);
      const singleEdgeData = useEdgesData('e1');
      const initialized = useNodesInitialized();
      const initializedIncHidden = useNodesInitialized({ includeHiddenNodes: true });
      const visibleNodes = useVisibleNodeIds(false);
      const visibleEdges = useVisibleEdgeIds(false);
      const conn = useConnection((c) => c.inProgress);
      const nodeConns = useNodeConnections({
        id: '1',
        handleType: 'source',
        onConnect: onConnectSpy,
        onDisconnect: onDisconnectSpy,
      });
      const handleConns = useHandleConnections({ nodeId: '2', type: 'target' });
      const vp = useViewport();
      const selActive = useSelectionStore((s) => s.nodesSelectionActive);
      const vpZoom = useViewportStore(useEqualSelector((s) => ({ z: s.viewport.zoom }), (a, b) => a.z === b.z));
      const dims = useViewportStore(useShallow((s) => ({ w: s.width, h: s.height })));

      useOnSelectionChange({ onChange: onSelectionHook });
      useOnViewportChange({ onChange: onViewportHook });

      snapshot = {
        store,
        nodesCount: nodes.length,
        node1Id: node1?.id,
        internal1Pos: internal1?.internals.positionAbsolute,
        internalsSubsetLen: internalsSubset.length,
        allInternalsLen: allInternals.length,
        edgesCount: edges.length,
        edge1Id: edge1?.id,
        singleNodeData,
        multiNodeData,
        singleEdgeData,
        initialized,
        initializedIncHidden,
        visibleNodes,
        visibleEdges,
        conn,
        nodeConns,
        handleConns,
        vp,
        selActive,
        vpZoom,
        dims,
      };
      return null;
    }

    const n1 = makeNode('1', 0, 0, { selected: true });
    const n2 = makeNode('2', 200, 100, { hidden: true, measured: { width: 100, height: 40 } });
    const e1 = makeEdge('e1', '1', '2', { data: { weight: 3 } });

    const { rerender } = render(
      <WasmFlow
        nodes={[n1, n2]}
        edges={[e1]}
        onSelectionChange={onSelectionProp}
        onViewportChange={onViewportProp}
      >
        <Inspector />
      </WasmFlow>,
    );

    expect(snapshot.nodesCount).toBe(2);
    expect(snapshot.node1Id).toBe('1');
    expect(snapshot.internal1Pos).toEqual({ x: 0, y: 0 });
    expect(snapshot.internalsSubsetLen).toBe(1);
    expect(snapshot.allInternalsLen).toBe(2);
    expect(snapshot.edgesCount).toBe(1);
    expect(snapshot.edge1Id).toBe('e1');
    expect(snapshot.singleNodeData).toEqual({ id: '1', type: 'default', data: { label: 'Node 1' } });
    expect(snapshot.multiNodeData).toHaveLength(2);
    expect(snapshot.singleEdgeData).toEqual({ id: 'e1', type: undefined, data: { weight: 3 } });
    expect(snapshot.initializedIncHidden).toBe(true);
    expect(snapshot.visibleNodes).toEqual(['1', '2']);
    expect(snapshot.visibleEdges).toEqual(['e1']);
    expect(snapshot.conn).toBe(false);
    expect(snapshot.nodeConns).toHaveLength(1);
    expect(snapshot.handleConns).toHaveLength(1);

    expect(onSelectionProp).toHaveBeenCalled();
    expect(onSelectionHook).toHaveBeenCalled();
    const lastSel = onSelectionProp.mock.calls[onSelectionProp.mock.calls.length - 1][0];
    expect(lastSel.nodes.map((n: Node) => n.id)).toEqual(['1']);

    // Verify useOnViewportChange does not clobber onViewportChange prop
    act(() => {
      snapshot.store.setViewportState({ x: 10, y: 20, zoom: 1.5 });
    });
    expect(onViewportProp).toHaveBeenCalledWith({ x: 10, y: 20, zoom: 1.5 });
    expect(onViewportHook).toHaveBeenCalledWith({ x: 10, y: 20, zoom: 1.5 });

    // Trigger onDisconnect on useNodeConnections
    rerender(
      <WasmFlow
        nodes={[n1, n2]}
        edges={[]}
        onSelectionChange={onSelectionProp}
        onViewportChange={onViewportProp}
      >
        <Inspector />
      </WasmFlow>,
    );
    expect(onDisconnectSpy).toHaveBeenCalledTimes(1);

    // Explicit fitView() promise resolves via fitViewQueued/fitViewResolver
    let fitPromise!: Promise<boolean>;
    act(() => {
      fitPromise = rf.fitView({ padding: 0.1 });
    });
    const fitResult = await fitPromise;
    expect(typeof fitResult).toBe('boolean');
  });

  it('throws from useNodeConnections when called without id outside a node', () => {
    function Bad() {
      useNodeConnections();
      return null;
    }
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() =>
      render(
        <WasmFlowProvider>
          <Bad />
        </WasmFlowProvider>,
      ),
    ).toThrow(/useNodeConnections/);
    spy.mockRestore();
  });
});

describe('Shared ResizeObserver, useNodeObserver, and MutationObserver', () => {
  it('shares one ResizeObserver across nodes and re-measures on sourcePosition/type/measured changes and dynamic handles', async () => {
    const observeSpy = vi.fn();
    const unobserveSpy = vi.fn();
    const disconnectSpy = vi.fn();
    let roInstances = 0;

    class MockResizeObserver {
      constructor() {
        roInstances++;
      }
      observe = observeSpy;
      unobserve = unobserveSpy;
      disconnect = disconnectSpy;
    }

    vi.stubGlobal('ResizeObserver', MockResizeObserver);

    const DynamicNode = ({ data }: { data: Record<string, unknown> }) => (
      <div>
        <span>{String(data.label)}</span>
        {Boolean(data.extraHandle) && (
          <Handle type="source" position={Position.Right} id="extra" />
        )}
      </div>
    );

    const nodeTypes = { dynamic: DynamicNode };
    let storeRef!: ReturnType<typeof useWasmFlowStore>;
    function GrabStore() {
      storeRef = useWasmFlowStore();
      return null;
    }

    const { rerender } = render(
      <WasmFlow
        nodes={[
          makeNode('1', 0, 0, {
            type: 'dynamic',
            sourcePosition: Position.Bottom,
            data: { label: 'A', extraHandle: false },
          }),
          makeNode('2', 150, 0, {
            type: 'dynamic',
            data: { label: 'B', extraHandle: false },
          }),
        ]}
        edges={[]}
        nodeTypes={nodeTypes}
      >
        <GrabStore />
      </WasmFlow>,
    );

    // One for WasmPanZoom + one for useResizeHandler + one shared ResizeObserver for NodeRenderer
    expect(roInstances).toBe(3);
    expect(observeSpy).toHaveBeenCalled();

    const measureSpy = vi.spyOn(storeRef, 'updateNodeInternals');

    // Adding a third node reuses the same shared ResizeObserver
    rerender(
      <WasmFlow
        nodes={[
          makeNode('1', 0, 0, {
            type: 'dynamic',
            sourcePosition: Position.Bottom,
            data: { label: 'A', extraHandle: false },
          }),
          makeNode('2', 150, 0, {
            type: 'dynamic',
            data: { label: 'B', extraHandle: false },
          }),
          makeNode('3', 300, 0, {
            type: 'dynamic',
            data: { label: 'C', extraHandle: false },
          }),
        ]}
        edges={[]}
        nodeTypes={nodeTypes}
      >
        <GrabStore />
      </WasmFlow>,
    );
    expect(roInstances).toBe(3);

    // Changing sourcePosition triggers re-measurement
    rerender(
      <WasmFlow
        nodes={[
          makeNode('1', 0, 0, {
            type: 'dynamic',
            sourcePosition: Position.Right,
            data: { label: 'A', extraHandle: false },
          }),
          makeNode('2', 150, 0, {
            type: 'dynamic',
            data: { label: 'B', extraHandle: false },
          }),
        ]}
        edges={[]}
        nodeTypes={nodeTypes}
      >
        <GrabStore />
      </WasmFlow>,
    );
    expect(measureSpy).toHaveBeenCalled();

    // Clearing measured triggers re-measurement (MeasurementRace prevention)
    measureSpy.mockClear();
    rerender(
      <WasmFlow
        nodes={[
          makeNode('1', 0, 0, {
            type: 'dynamic',
            sourcePosition: Position.Right,
            measured: undefined,
            data: { label: 'A', extraHandle: false },
          }),
          makeNode('2', 150, 0, {
            type: 'dynamic',
            data: { label: 'B', extraHandle: false },
          }),
        ]}
        edges={[]}
        nodeTypes={nodeTypes}
      >
        <GrabStore />
      </WasmFlow>,
    );
    expect(measureSpy).toHaveBeenCalled();

    // Adding a handle dynamically triggers MutationObserver re-measurement
    measureSpy.mockClear();
    await act(async () => {
      rerender(
        <WasmFlow
          nodes={[
            makeNode('1', 0, 0, {
              type: 'dynamic',
              sourcePosition: Position.Right,
              data: { label: 'A', extraHandle: true },
            }),
            makeNode('2', 150, 0, {
              type: 'dynamic',
              data: { label: 'B', extraHandle: false },
            }),
          ]}
          edges={[]}
          nodeTypes={nodeTypes}
        >
          <GrabStore />
        </WasmFlow>,
      );
      await new Promise((r) => setTimeout(r, 10));
    });
    expect(measureSpy).toHaveBeenCalled();

    vi.unstubAllGlobals();
  });
});

describe('WasmFlow props, events, defaultEdgeOptions, and StrictMode', () => {
  it('forwards mouse/pane/rest events, selection context menu, onBeforeDelete/onDelete, and fires onInit once in StrictMode', async () => {
    const onInit = vi.fn();
    const onNodeMouseMove = vi.fn();
    const onEdgeMouseMove = vi.fn();
    const onPaneMouseMove = vi.fn();
    const onPaneMouseEnter = vi.fn();
    const onPaneMouseLeave = vi.fn();
    const onPaneScroll = vi.fn();
    const onSelectionContextMenu = vi.fn();
    const onBeforeDelete = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const onDelete = vi.fn();
    let rf!: WasmFlowInstance;

    function Capture() {
      rf = useWasmFlow();
      return null;
    }

    const origOffsetW = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
    const origOffsetH = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => 120 });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => 40 });

    try {
      const { container } = render(
        <StrictMode>
          <WasmFlow
            nodes={[
              makeNode('1', 0, 0, { selected: true }),
              makeNode('2', 200, 0, { selected: true }),
            ]}
            edges={[makeEdge('e1', '1', '2')]}
            defaultEdgeOptions={{ animated: true }}
            onInit={onInit}
            onNodeMouseMove={onNodeMouseMove}
            onEdgeMouseMove={onEdgeMouseMove}
            onPaneMouseMove={onPaneMouseMove}
            onPaneMouseEnter={onPaneMouseEnter}
            onPaneMouseLeave={onPaneMouseLeave}
            onPaneScroll={onPaneScroll}
            onSelectionContextMenu={onSelectionContextMenu}
            onBeforeDelete={onBeforeDelete}
            onDelete={onDelete}
            data-custom-attr="forwarded"
          >
            <Capture />
          </WasmFlow>
        </StrictMode>,
      );

      const wrapper = screen.getByTestId('wf__wrapper');
      expect(wrapper.getAttribute('data-custom-attr')).toBe('forwarded');

      const pane = container.querySelector('.wasm-flow__pane')!;
      fireEvent.mouseEnter(pane);
      fireEvent.mouseMove(pane);
      fireEvent.mouseLeave(pane);
      fireEvent.wheel(pane);

      expect(onPaneMouseEnter).toHaveBeenCalledTimes(1);
      expect(onPaneMouseMove).toHaveBeenCalledTimes(1);
      expect(onPaneMouseLeave).toHaveBeenCalledTimes(1);
      expect(onPaneScroll).toHaveBeenCalledTimes(1);

      fireEvent.mouseMove(screen.getByTestId('wf__node-1'));
      expect(onNodeMouseMove).toHaveBeenCalledTimes(1);

      fireEvent.mouseMove(screen.getByTestId('wf__edge-e1'));
      expect(onEdgeMouseMove).toHaveBeenCalledTimes(1);

      // Wait for StrictMode deferred onInit timer
      await act(async () => {
        await new Promise((r) => setTimeout(r, 20));
      });
      expect(onInit).toHaveBeenCalledTimes(1);

      // onBeforeDelete returning false cancels deletion
      const cancelled = await rf.deleteElements({ nodes: [{ id: '1' }] });
      expect(cancelled.deletedNodes).toEqual([]);
      expect(onDelete).not.toHaveBeenCalled();

      // onBeforeDelete returning true allows deletion and invokes onDelete
      const deleted = await rf.deleteElements({ nodes: [{ id: '1' }] });
      expect(deleted.deletedNodes).toHaveLength(1);
      expect(onDelete).toHaveBeenCalledTimes(1);
    } finally {
      if (origOffsetW) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', origOffsetW);
      if (origOffsetH) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', origOffsetH);
    }
  });

  it('handles click-connect with defaultEdgeOptions in uncontrolled defaultEdges mode', () => {
    const onConnect = vi.fn();
    let edgesSeen: Edge[] = [];

    function Watcher() {
      edgesSeen = useEdges();
      return null;
    }

    const { container } = render(
      <WasmFlow
        defaultNodes={[makeNode('1', 0, 0), makeNode('2', 200, 0)]}
        defaultEdges={[]}
        defaultEdgeOptions={{ type: 'smoothstep', animated: true }}
        onConnect={onConnect}
      >
        <Watcher />
      </WasmFlow>,
    );

    const node1Source = container.querySelector(
      '.wasm-flow__node[data-id="1"] .wasm-flow__handle.source',
    )!;
    const node2Target = container.querySelector(
      '.wasm-flow__node[data-id="2"] .wasm-flow__handle.target',
    )!;

    fireEvent.click(node1Source);
    fireEvent.click(node2Target);

    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(onConnect.mock.calls[0][0]).toMatchObject({
      source: '1',
      target: '2',
      type: 'smoothstep',
      animated: true,
    });
    expect(edgesSeen).toHaveLength(1);
    expect(edgesSeen[0].type).toBe('smoothstep');
    expect(edgesSeen[0].animated).toBe(true);
  });

  it('supports controlled update flow using useNodesState/useEdgesState inside ReactFlowProvider', () => {
    function App() {
      const [nodes, setNodes, onNodesChange] = useNodesState([makeNode('1')]);
      const [edges, , onEdgesChange] = useEdgesState<Edge>([]);
      useEffect(() => {
        setNodes((prev) => [...prev, makeNode('2', 120, 0)]);
      }, [setNodes]);
      const [flag, setFlag] = useState(false);
      return (
        <div>
          <button type="button" onClick={() => setFlag((v) => !v)}>
            {String(flag)}
          </button>
          <WasmFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
          />
        </div>
      );
    }

    render(
      <ReactFlowProvider>
        <App />
      </ReactFlowProvider>,
    );
    expect(screen.getByTestId('wf__node-1')).toBeTruthy();
    expect(screen.getByTestId('wf__node-2')).toBeTruthy();
  });
});

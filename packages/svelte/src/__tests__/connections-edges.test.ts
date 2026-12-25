// @vitest-environment jsdom
import { flushSync } from 'svelte';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ConnectionMode,
  MarkerType,
  Position,
  type Connection,
  type Edge,
  type Node,
} from '../lib/index.js';
import ConnectionNode from './fixtures/ConnectionNode.svelte';
import FlowHarness, { type FlowHarnessHandle } from './fixtures/FlowHarness.svelte';
import LabelToolbarEdge from './fixtures/LabelToolbarEdge.svelte';
import {
  cleanupMounted,
  dispatchPointer,
  ensureWasmInit,
  mockFlowLayout,
  mountFixture,
  withElementFromPoint,
} from './helpers.js';

beforeAll(() => ensureWasmInit());
afterEach(() => cleanupMounted());

function setupTwoConnectableNodes(
  overrides: Record<string, unknown> = {},
): {
  target: HTMLElement | ShadowRoot;
  handle: () => FlowHarnessHandle;
  srcOut: HTMLElement;
  tgtIn: HTMLElement;
  tgtOut: HTMLElement;
} {
  let handle!: FlowHarnessHandle;
  const { target } = mountFixture(FlowHarness, {
    flowProps: {
      width: 800,
      height: 600,
      nodeTypes: { conn: ConnectionNode },
      nodes: [
        { id: '1', type: 'conn', position: { x: 0, y: 0 }, data: { label: 'N1' }, measured: { width: 100, height: 40 } },
        { id: '2', type: 'conn', position: { x: 250, y: 0 }, data: { label: 'N2' }, measured: { width: 100, height: 40 } },
      ],
      edges: [],
      autoPanOnConnect: false,
      ...overrides,
    },
    onReady: (h) => {
      handle = h;
    },
  });

  mockFlowLayout(target, {
    nodes: {
      '1': { x: 0, y: 0, width: 100, height: 40 },
      '2': { x: 250, y: 0, width: 100, height: 40 },
    },
    handles: [
      { selector: '.wasm-flow__handle[data-nodeid="1"][data-handleid="out"]', x: 96, y: 16, width: 8, height: 8 },
      { selector: '.wasm-flow__handle[data-nodeid="1"][data-handleid="in"]', x: -4, y: 16, width: 8, height: 8 },
      { selector: '.wasm-flow__handle[data-nodeid="2"][data-handleid="in"]', x: 246, y: 16, width: 8, height: 8 },
      { selector: '.wasm-flow__handle[data-nodeid="2"][data-handleid="out"]', x: 346, y: 16, width: 8, height: 8 },
    ],
  });
  handle.store.updateNodeMeasurements([
    {
      id: '1',
      width: 100,
      height: 40,
      handleBounds: {
        source: [{ id: 'out', nodeId: '1', x: 96, y: 16, width: 8, height: 8, position: Position.Right, type: 'source' }],
        target: [{ id: 'in', nodeId: '1', x: -4, y: 16, width: 8, height: 8, position: Position.Left, type: 'target' }],
      },
      force: true,
    },
    {
      id: '2',
      width: 100,
      height: 40,
      handleBounds: {
        source: [{ id: 'out', nodeId: '2', x: 96, y: 16, width: 8, height: 8, position: Position.Right, type: 'source' }],
        target: [{ id: 'in', nodeId: '2', x: -4, y: 16, width: 8, height: 8, position: Position.Left, type: 'target' }],
      },
      force: true,
    },
  ]);
  flushSync();

  const srcOut = target.querySelector('.wasm-flow__handle[data-nodeid="1"][data-handleid="out"]') as HTMLElement;
  const tgtIn = target.querySelector('.wasm-flow__handle[data-nodeid="2"][data-handleid="in"]') as HTMLElement;
  const tgtOut = target.querySelector('.wasm-flow__handle[data-nodeid="2"][data-handleid="out"]') as HTMLElement;
  return { target, handle: () => handle, srcOut, tgtIn, tgtOut };
}

describe('connections & edges', () => {
  it('enforces strict vs loose connectionMode for source-to-source handles', () => {
    const onConnectStrict = vi.fn();
    const s = setupTwoConnectableNodes({
      connectionMode: ConnectionMode.Strict,
      onconnect: onConnectStrict,
    });
    const restoreStrict = withElementFromPoint(document, () => s.tgtOut);
    dispatchPointer(s.srcOut, 'pointerdown', { clientX: 100, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 350, clientY: 20 });
    dispatchPointer(document, 'pointerup', { clientX: 350, clientY: 20 });
    restoreStrict();

    expect(onConnectStrict).not.toHaveBeenCalled();
    expect(s.handle().edges.current).toHaveLength(0);

    cleanupMounted();

    const onConnectLoose = vi.fn();
    const l = setupTwoConnectableNodes({
      connectionMode: ConnectionMode.Loose,
      onconnect: onConnectLoose,
    });
    const restoreLoose = withElementFromPoint(document, () => l.tgtOut);
    dispatchPointer(l.srcOut, 'pointerdown', { clientX: 100, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 350, clientY: 20 });
    dispatchPointer(document, 'pointerup', { clientX: 350, clientY: 20 });
    restoreLoose();

    expect(onConnectLoose).toHaveBeenCalledTimes(1);
    expect(l.handle().edges.current).toHaveLength(1);
    expect(l.handle().edges.current[0].source).toBe('1');
    expect(l.handle().edges.current[0].target).toBe('2');
  });

  it('validates connections with isValidConnection and toggles valid/invalid handle classes', () => {
    const onConnect = vi.fn();
    const isValidConnection = vi.fn((c: Connection) => c.target !== '2');
    const s = setupTwoConnectableNodes({ isValidConnection, onconnect: onConnect });

    const restore = withElementFromPoint(document, () => s.tgtIn);
    dispatchPointer(s.srcOut, 'pointerdown', { clientX: 100, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 20 });

    expect(isValidConnection).toHaveBeenCalled();
    expect(s.tgtIn.classList.contains('connectingto')).toBe(true);
    expect(s.tgtIn.classList.contains('invalid')).toBe(true);

    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 20 });
    restore();

    expect(onConnect).not.toHaveBeenCalled();
    expect(s.handle().edges.current).toHaveLength(0);
  });

  it('fires onconnectstart, onbeforeconnect (cancel & modify), onconnect, and onconnectend', () => {
    const onConnectStart = vi.fn();
    const onConnect = vi.fn();
    const onConnectEnd = vi.fn();
    const onBeforeCancel = vi.fn(() => false as const);

    const s1 = setupTwoConnectableNodes({
      onconnectstart: onConnectStart,
      onbeforeconnect: onBeforeCancel,
      onconnect: onConnect,
      onconnectend: onConnectEnd,
    });
    const restore1 = withElementFromPoint(document, () => s1.tgtIn);
    dispatchPointer(s1.srcOut, 'pointerdown', { clientX: 100, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 20 });
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 20 });
    restore1();

    expect(onConnectStart).toHaveBeenCalledTimes(1);
    expect(onBeforeCancel).toHaveBeenCalledTimes(1);
    expect(onConnect).not.toHaveBeenCalled();
    expect(onConnectEnd).toHaveBeenCalledTimes(1);
    expect(s1.handle().edges.current).toHaveLength(0);

    cleanupMounted();

    const onBeforeTransform = vi.fn((c: Connection) => ({
      ...c,
      id: 'custom-created',
      type: 'step',
      label: 'Transformed',
    }));
    const onConnect2 = vi.fn();
    const s2 = setupTwoConnectableNodes({
      onbeforeconnect: onBeforeTransform,
      onconnect: onConnect2,
    });
    const restore2 = withElementFromPoint(document, () => s2.tgtIn);
    dispatchPointer(s2.srcOut, 'pointerdown', { clientX: 100, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 20 });
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 20 });
    restore2();

    expect(onBeforeTransform).toHaveBeenCalledTimes(1);
    expect(onConnect2).toHaveBeenCalledTimes(1);
    expect(s2.handle().edges.current).toHaveLength(1);
    expect(s2.handle().edges.current[0].id).toBe('custom-created');
    expect(s2.handle().edges.current[0].type).toBe('step');
    expect(s2.handle().edges.current[0].label).toBe('Transformed');
  });

  it('supports clickConnect start, self-cancel, and connecting two handles', () => {
    const onClickConnectStart = vi.fn();
    const onConnect = vi.fn();
    const s = setupTwoConnectableNodes({
      clickConnect: true,
      onclickconnectstart: onClickConnectStart,
      onconnect: onConnect,
    });

    // Click source handle to start
    s.srcOut.click();
    flushSync();
    expect(onClickConnectStart).toHaveBeenCalledTimes(1);
    expect(s.srcOut.classList.contains('clickconnecting')).toBe(true);

    // Clicking same handle cancels
    s.srcOut.click();
    flushSync();
    expect(s.srcOut.classList.contains('clickconnecting')).toBe(false);

    // Click source then target creates edge
    s.srcOut.click();
    flushSync();
    s.tgtIn.click();
    flushSync();
    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(s.handle().edges.current).toHaveLength(1);
    expect(s.handle().edges.current[0]).toMatchObject({
      source: '1',
      sourceHandle: 'out',
      target: '2',
      targetHandle: 'in',
    });
  });

  it('reconnects an edge via EdgeReconnectAnchor and honors onbeforereconnect cancel/modify', () => {
    const onReconnectStart = vi.fn();
    const onReconnect = vi.fn();
    const onReconnectEnd = vi.fn();
    let handle!: FlowHarnessHandle;

    const nodes: Node[] = [
      { id: '1', type: 'conn', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
      { id: '2', type: 'conn', position: { x: 250, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
      { id: '3', type: 'conn', position: { x: 250, y: 120 }, data: { label: 'C' }, measured: { width: 100, height: 40 } },
    ];
    const edges: Edge[] = [
      { id: 'e1-2', source: '1', sourceHandle: 'out', target: '2', targetHandle: 'in', type: 'ltEdge' },
    ];

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { conn: ConnectionNode },
        edgeTypes: { ltEdge: LabelToolbarEdge },
        nodes,
        edges,
        autoPanOnConnect: false,
        onreconnectstart: onReconnectStart,
        onreconnect: onReconnect,
        onreconnectend: onReconnectEnd,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, {
      nodes: {
        '1': { x: 0, y: 0, width: 100, height: 40 },
        '2': { x: 250, y: 0, width: 100, height: 40 },
        '3': { x: 250, y: 120, width: 100, height: 40 },
      },
      handles: [
        { selector: '.wasm-flow__handle[data-nodeid="1"][data-handleid="out"]', x: 96, y: 16, width: 8, height: 8 },
        { selector: '.wasm-flow__handle[data-nodeid="2"][data-handleid="in"]', x: 246, y: 16, width: 8, height: 8 },
        { selector: '.wasm-flow__handle[data-nodeid="3"][data-handleid="in"]', x: 246, y: 136, width: 8, height: 8 },
      ],
    });
    handle.store.updateNodeMeasurements([
      {
        id: '1',
        width: 100,
        height: 40,
        handleBounds: {
          source: [{ id: 'out', nodeId: '1', x: 96, y: 16, width: 8, height: 8, position: Position.Right, type: 'source' }],
          target: null,
        },
        force: true,
      },
      {
        id: '2',
        width: 100,
        height: 40,
        handleBounds: {
          source: null,
          target: [{ id: 'in', nodeId: '2', x: -4, y: 16, width: 8, height: 8, position: Position.Left, type: 'target' }],
        },
        force: true,
      },
      {
        id: '3',
        width: 100,
        height: 40,
        handleBounds: {
          source: null,
          target: [{ id: 'in', nodeId: '3', x: -4, y: 16, width: 8, height: 8, position: Position.Left, type: 'target' }],
        },
        force: true,
      },
    ]);
    flushSync();

    const targetAnchor = target.querySelector('.wasm-flow__edgeupdater-target') as HTMLElement;
    const node3In = target.querySelector('.wasm-flow__handle[data-nodeid="3"][data-handleid="in"]') as HTMLElement;

    const restore = withElementFromPoint(document, () => node3In);
    dispatchPointer(targetAnchor, 'pointerdown', { clientX: 250, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 140 });
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 140 });
    restore();

    expect(onReconnectStart).toHaveBeenCalledTimes(1);
    expect(onReconnect).toHaveBeenCalledTimes(1);
    expect(onReconnectEnd).toHaveBeenCalledTimes(1);
    expect(handle.edges.current[0].target).toBe('3');
  });

  it('cancels edge reconnect when onbeforereconnect returns false', () => {
    const onReconnect = vi.fn();
    const onBeforeReconnect = vi.fn(() => false as const);
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        nodeTypes: { conn: ConnectionNode },
        edgeTypes: { ltEdge: LabelToolbarEdge },
        nodes: [
          { id: '1', type: 'conn', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', type: 'conn', position: { x: 250, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
          { id: '3', type: 'conn', position: { x: 250, y: 120 }, data: { label: 'C' }, measured: { width: 100, height: 40 } },
        ],
        edges: [{ id: 'e1-2', source: '1', sourceHandle: 'out', target: '2', targetHandle: 'in', type: 'ltEdge' }],
        autoPanOnConnect: false,
        onbeforereconnect: onBeforeReconnect,
        onreconnect: onReconnect,
      },
      onReady: (h) => {
        handle = h;
      },
    });

    mockFlowLayout(target, {
      nodes: {
        '1': { x: 0, y: 0, width: 100, height: 40 },
        '2': { x: 250, y: 0, width: 100, height: 40 },
        '3': { x: 250, y: 120, width: 100, height: 40 },
      },
      handles: [
        { selector: '.wasm-flow__handle[data-nodeid="1"][data-handleid="out"]', x: 96, y: 16, width: 8, height: 8 },
        { selector: '.wasm-flow__handle[data-nodeid="3"][data-handleid="in"]', x: 246, y: 136, width: 8, height: 8 },
      ],
    });
    handle.store.updateNodeMeasurements([
      {
        id: '1',
        width: 100,
        height: 40,
        handleBounds: {
          source: [{ id: 'out', nodeId: '1', x: 96, y: 16, width: 8, height: 8, position: Position.Right, type: 'source' }],
          target: null,
        },
        force: true,
      },
      {
        id: '3',
        width: 100,
        height: 40,
        handleBounds: {
          source: null,
          target: [{ id: 'in', nodeId: '3', x: -4, y: 16, width: 8, height: 8, position: Position.Left, type: 'target' }],
        },
        force: true,
      },
    ]);
    flushSync();

    const targetAnchor = target.querySelector('.wasm-flow__edgeupdater-target') as HTMLElement;
    const node3In = target.querySelector('.wasm-flow__handle[data-nodeid="3"][data-handleid="in"]') as HTMLElement;

    const restore = withElementFromPoint(document, () => node3In);
    dispatchPointer(targetAnchor, 'pointerdown', { clientX: 250, clientY: 20 });
    dispatchPointer(document, 'pointermove', { clientX: 250, clientY: 140 });
    dispatchPointer(document, 'pointerup', { clientX: 250, clientY: 140 });
    restore();

    expect(onBeforeReconnect).toHaveBeenCalledTimes(1);
    expect(onReconnect).not.toHaveBeenCalled();
    expect(handle.edges.current[0].target).toBe('2');
  });

  it('renders all 5 built-in edge types with distinct SVG path geometry', () => {
    const nodes: Node[] = [
      { id: '1', position: { x: 200, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 }, sourcePosition: Position.Right },
      { id: '2', position: { x: 0, y: 120 }, data: { label: 'B' }, measured: { width: 100, height: 40 }, targetPosition: Position.Left },
    ];
    const edges: Edge[] = [
      { id: 'e-bezier', source: '1', target: '2', type: 'default' },
      { id: 'e-simple', source: '1', target: '2', type: 'simplebezier' },
      { id: 'e-smooth', source: '1', target: '2', type: 'smoothstep' },
      { id: 'e-step', source: '1', target: '2', type: 'step' },
      { id: 'e-straight', source: '1', target: '2', type: 'straight' },
    ];

    const { target } = mountFixture(FlowHarness, {
      flowProps: { width: 800, height: 600, nodes, edges },
    });

    const paths = ['e-bezier', 'e-simple', 'e-smooth', 'e-step', 'e-straight'].map((id) =>
      target.querySelector(`.wasm-flow__edge[data-id="${id}"] .wasm-flow__edge-path`)?.getAttribute('d') ?? '',
    );

    expect(paths.every((d) => d.startsWith('M'))).toBe(true);
    expect(paths[0]).toContain('C'); // bezier
    expect(paths[1]).toContain('C'); // simplebezier
    expect(paths[2]).toContain('Q'); // smoothstep rounded corners
    expect(paths[3]).not.toContain('Q '); // step sharp corners
    expect(paths[4]).not.toContain('C'); // straight
    expect(new Set(paths).size).toBe(5);
  });

  it('merges defaultEdgeOptions while allowing per-edge overrides', () => {
    let handle!: FlowHarnessHandle;
    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        defaultEdgeOptions: {
          type: 'step',
          animated: true,
          style: 'stroke: green',
          markerEnd: { type: MarkerType.ArrowClosed },
        },
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 100 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
        ],
        edges: [
          { id: 'e1', source: '1', target: '2' },
          { id: 'e2', source: '1', target: '2', type: 'straight', animated: false },
        ],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const e1 = target.querySelector('.wasm-flow__edge[data-id="e1"]')!;
    const e2 = target.querySelector('.wasm-flow__edge[data-id="e2"]')!;
    expect(e1.classList.contains('wasm-flow__edge-step')).toBe(true);
    expect(e1.classList.contains('animated')).toBe(true);
    expect(handle.flow.getEdge('e1')?.style).toBe('stroke: green');
    expect(e1.querySelector('.wasm-flow__edge-path')?.getAttribute('marker-end')).toContain('url(');

    expect(e2.classList.contains('wasm-flow__edge-straight')).toBe(true);
    expect(e2.classList.contains('animated')).toBe(false);
  });

  it('renders custom EdgeLabel & EdgeToolbar portaled into edge-labels with selectEdgeOnClick', () => {
    const onLabelClick = vi.fn();
    const onToolbarClick = vi.fn();
    let handle!: FlowHarnessHandle;

    const { target } = mountFixture(FlowHarness, {
      flowProps: {
        width: 800,
        height: 600,
        edgeTypes: { ltEdge: LabelToolbarEdge },
        nodes: [
          { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 120 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
        ],
        edges: [
          {
            id: 'e1-2',
            source: '1',
            target: '2',
            type: 'ltEdge',
            label: 'ClickMe',
            data: { selectEdgeOnClick: true, onLabelClick, onToolbarClick },
          },
        ],
      },
      onReady: (h) => {
        handle = h;
      },
    });

    const labelLayer = target.querySelector('.wasm-flow__edge-labels')!;
    const labelEl = target.querySelector('[data-testid="custom-edge-label-e1-2"]') as HTMLElement;
    expect(labelEl).not.toBeNull();
    expect(labelEl.parentElement).toBe(labelLayer);
    expect(labelEl.textContent?.trim()).toBe('ClickMe');

    // Toolbar hidden until edge is selected (isVisible undefined)
    expect(target.querySelector('[data-testid="custom-edge-toolbar-e1-2"]')).toBeNull();

    // Clicking EdgeLabel selects edge via selectEdgeOnClick & reveals EdgeToolbar
    labelEl.click();
    flushSync();
    expect(onLabelClick).toHaveBeenCalledTimes(1);
    expect(handle.flow.getEdge('e1-2')?.selected).toBe(true);

    const toolbarEl = target.querySelector('[data-testid="custom-edge-toolbar-e1-2"]') as HTMLElement;
    expect(toolbarEl).not.toBeNull();
    expect(toolbarEl.closest('.wasm-flow__edge-toolbar')?.parentElement).toBe(labelLayer);
    toolbarEl.click();
    flushSync();
    expect(onToolbarClick).toHaveBeenCalledTimes(1);
  });
});

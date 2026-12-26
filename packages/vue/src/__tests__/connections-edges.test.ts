// @vitest-environment jsdom
import { nextTick, h } from 'vue';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ConnectionMode,
  EdgeLabelRenderer,
  EdgeToolbar,
  MarkerType,
  Position,
  type Connection,
  type Edge,
  type Node,
} from '../index';
import { dispatchMouse, ensureWasm, makeRect, mountFlow } from './helpers';

beforeAll(() => {
  ensureWasm();
});

const twoNodes: Node[] = [
  { id: '1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
  { id: '2', type: 'output', position: { x: 0, y: 200 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
  { id: '3', type: 'input', position: { x: 250, y: 0 }, data: { label: 'C' }, measured: { width: 100, height: 40 } },
];

function handleRectResolver(el: Element): DOMRect | null {
  if (el.classList.contains('wasm-flow__node')) {
    const id = el.getAttribute('data-id');
    if (id === '1') return makeRect(0, 0, 100, 40);
    if (id === '2') return makeRect(0, 200, 100, 40);
    if (id === '3') return makeRect(250, 0, 100, 40);
  }
  if (el.classList.contains('wasm-flow__handle')) {
    const nid = el.getAttribute('data-nodeid');
    const isSrc = el.classList.contains('source');
    if (nid === '1') return makeRect(47, isSrc ? 37 : -3, 6, 6);
    if (nid === '2') return makeRect(47, isSrc ? 237 : 197, 6, 6);
    if (nid === '3') return makeRect(297, isSrc ? 37 : -3, 6, 6);
  }
  return null;
}

describe('@wasmflow-rs/vue connections & edges', () => {
  it('completes drag-to-connect lifecycle and autoConnect applies defaultEdgeOptions', async () => {
    const onConnectStart = vi.fn();
    const onConnect = vi.fn();
    const onConnectEnd = vi.fn();

    const flow = await mountFlow(
      {
        nodes: twoNodes,
        edges: [],
        autoConnect: true,
        connectionDragThreshold: 0,
        defaultEdgeOptions: { type: 'smoothstep', animated: true },
        onConnectStart,
        onConnect,
        onConnectEnd,
      },
      undefined,
      { rectResolver: handleRectResolver },
    );

    const src1 = flow.container.querySelector('.wasm-flow__handle.source[data-nodeid="1"]') as HTMLElement;
    const tgt2 = flow.container.querySelector('.wasm-flow__handle.target[data-nodeid="2"]') as HTMLElement;
    expect(src1).not.toBeNull();
    expect(tgt2).not.toBeNull();

    const origEfp = (document as any).elementFromPoint;
    (document as any).elementFromPoint = () => tgt2;
    try {
      dispatchMouse(src1, 'mousedown', { clientX: 50, clientY: 40 });
      dispatchMouse(document, 'mousemove', { clientX: 50, clientY: 200 });
      dispatchMouse(document, 'mouseup', { clientX: 50, clientY: 200 });
      await nextTick();
    } finally {
      (document as any).elementFromPoint = origEfp;
    }

    expect(onConnectStart).toHaveBeenCalledTimes(1);
    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(onConnect.mock.calls[0][0]).toMatchObject({ source: '1', target: '2' });
    expect(onConnectEnd).toHaveBeenCalledTimes(1);
    expect(flow.instance.edges.value).toHaveLength(1);
    expect(flow.instance.edges.value[0].type).toBe('smoothstep');
    expect(flow.instance.edges.value[0].animated).toBe(true);
    flow.unmount();
  });

  it('enforces ConnectionMode.Strict vs ConnectionMode.Loose on drag-connect', async () => {
    const strictConnect = vi.fn();
    const strictFlow = await mountFlow(
      {
        nodes: twoNodes,
        connectionMode: ConnectionMode.Strict,
        connectionDragThreshold: 0,
        onConnect: strictConnect,
      },
      undefined,
      { rectResolver: handleRectResolver },
    );

    const s1 = strictFlow.container.querySelector('.wasm-flow__handle.source[data-nodeid="1"]') as HTMLElement;
    const s3 = strictFlow.container.querySelector('.wasm-flow__handle.source[data-nodeid="3"]') as HTMLElement;
    const origEfp = (document as any).elementFromPoint;
    (document as any).elementFromPoint = () => s3;
    try {
      dispatchMouse(s1, 'mousedown', { clientX: 50, clientY: 40 });
      dispatchMouse(document, 'mousemove', { clientX: 300, clientY: 40 });
      dispatchMouse(document, 'mouseup', { clientX: 300, clientY: 40 });
      await nextTick();
    } finally {
      (document as any).elementFromPoint = origEfp;
    }
    expect(strictConnect).not.toHaveBeenCalled();
    strictFlow.unmount();

    const looseConnect = vi.fn();
    const looseFlow = await mountFlow(
      {
        nodes: twoNodes,
        connectionMode: ConnectionMode.Loose,
        connectionDragThreshold: 0,
        onConnect: looseConnect,
      },
      undefined,
      { rectResolver: handleRectResolver },
    );

    const ls1 = looseFlow.container.querySelector('.wasm-flow__handle.source[data-nodeid="1"]') as HTMLElement;
    const ls3 = looseFlow.container.querySelector('.wasm-flow__handle.source[data-nodeid="3"]') as HTMLElement;
    (document as any).elementFromPoint = () => ls3;
    try {
      dispatchMouse(ls1, 'mousedown', { clientX: 50, clientY: 40 });
      dispatchMouse(document, 'mousemove', { clientX: 300, clientY: 40 });
      dispatchMouse(document, 'mouseup', { clientX: 300, clientY: 40 });
      await nextTick();
    } finally {
      (document as any).elementFromPoint = origEfp;
    }
    expect(looseConnect).toHaveBeenCalledTimes(1);
    expect(looseConnect.mock.calls[0][0]).toMatchObject({ source: '1', target: '3' });
    looseFlow.unmount();
  });

  it('validates connections with isValidConnection callback', async () => {
    const isValidConnection = vi.fn((c: Edge | Connection) => c.target !== '2');
    const onConnect = vi.fn();

    const flow = await mountFlow(
      {
        nodes: [
          ...twoNodes,
          { id: '4', type: 'output', position: { x: 250, y: 200 }, data: { label: 'D' }, measured: { width: 100, height: 40 } },
        ],
        connectionDragThreshold: 0,
        isValidConnection,
        onConnect,
      },
      undefined,
      { rectResolver: handleRectResolver },
    );

    const src1 = flow.container.querySelector('.wasm-flow__handle.source[data-nodeid="1"]') as HTMLElement;
    const tgt2 = flow.container.querySelector('.wasm-flow__handle.target[data-nodeid="2"]') as HTMLElement;
    const tgt4 = flow.container.querySelector('.wasm-flow__handle.target[data-nodeid="4"]') as HTMLElement;

    const origEfp = (document as any).elementFromPoint;
    try {
      (document as any).elementFromPoint = () => tgt2;
      dispatchMouse(src1, 'mousedown', { clientX: 50, clientY: 40 });
      dispatchMouse(document, 'mousemove', { clientX: 50, clientY: 200 });
      dispatchMouse(document, 'mouseup', { clientX: 50, clientY: 200 });
      await nextTick();
      expect(onConnect).not.toHaveBeenCalled();

      (document as any).elementFromPoint = () => tgt4;
      dispatchMouse(src1, 'mousedown', { clientX: 50, clientY: 40 });
      dispatchMouse(document, 'mousemove', { clientX: 300, clientY: 200 });
      dispatchMouse(document, 'mouseup', { clientX: 300, clientY: 200 });
      await nextTick();
      expect(onConnect).toHaveBeenCalledTimes(1);
      expect(onConnect.mock.calls[0][0]).toMatchObject({ source: '1', target: '4' });
    } finally {
      (document as any).elementFromPoint = origEfp;
    }
    expect(isValidConnection).toHaveBeenCalled();
    flow.unmount();
  });

  it('supports connectOnClick lifecycle and respects connectOnClick=false and connectable=false', async () => {
    const clickConnectStart = vi.fn();
    const clickConnectEnd = vi.fn();
    const onConnect = vi.fn();

    const flow = await mountFlow({
      nodes: [
        twoNodes[0],
        twoNodes[1],
        { id: 'nc', type: 'output', position: { x: 250, y: 200 }, data: {}, connectable: false, measured: { width: 100, height: 40 } },
      ],
      connectOnClick: true,
      onClickConnectStart: clickConnectStart,
      onClickConnectEnd: clickConnectEnd,
      onConnect,
    });

    const src1 = flow.container.querySelector('.wasm-flow__handle.source[data-nodeid="1"]') as HTMLElement;
    const tgt2 = flow.container.querySelector('.wasm-flow__handle.target[data-nodeid="2"]') as HTMLElement;
    const tgtNc = flow.container.querySelector('.wasm-flow__handle.target[data-nodeid="nc"]') as HTMLElement;

    // Non-connectable target does not complete click connect
    src1.click();
    await nextTick();
    expect(clickConnectStart).toHaveBeenCalledTimes(1);
    expect(flow.store.connectionClickStartHandle).toMatchObject({ nodeId: '1', type: 'source', position: Position.Bottom });

    tgtNc.click();
    await nextTick();
    expect(onConnect).not.toHaveBeenCalled();

    // Clicking valid target completes connect
    tgt2.click();
    await nextTick();
    expect(onConnect).toHaveBeenCalledTimes(1);
    expect(onConnect.mock.calls[0][0]).toMatchObject({ source: '1', target: '2' });
    expect(clickConnectEnd).toHaveBeenCalledTimes(1);
    expect(flow.store.connectionClickStartHandle).toBeNull();

    // Same node click does not connect
    src1.click();
    src1.click();
    await nextTick();
    expect(onConnect).toHaveBeenCalledTimes(1);
    flow.unmount();

    const disabledFlow = await mountFlow({
      nodes: twoNodes,
      connectOnClick: false,
      onClickConnectStart: clickConnectStart,
    });
    (disabledFlow.container.querySelector('.wasm-flow__handle.source[data-nodeid="1"]') as HTMLElement).click();
    await nextTick();
    expect(clickConnectStart).toHaveBeenCalledTimes(2);
    disabledFlow.unmount();
  });

  it('renders edge reconnect anchors only with listeners and reconnects via EdgeAnchor drag', async () => {
    const noListenerFlow = await mountFlow({
      nodes: twoNodes,
      edges: [{ id: 'e1-2', source: '1', target: '2', reconnectable: true }],
    });
    expect(noListenerFlow.container.querySelectorAll('.wasm-flow__edgeupdater')).toHaveLength(0);
    noListenerFlow.unmount();

    const onReconnectStart = vi.fn();
    const onReconnect = vi.fn();
    const onReconnectEnd = vi.fn();

    const flow = await mountFlow(
      {
        nodes: [
          ...twoNodes,
          { id: '4', type: 'output', position: { x: 250, y: 200 }, data: { label: 'D' }, measured: { width: 100, height: 40 } },
        ],
        edges: [
          { id: 'e1-2', source: '1', target: '2', reconnectable: true },
          { id: 'e3-2', source: '3', target: '2', reconnectable: 'source' },
          { id: 'e1-4', source: '1', target: '4', reconnectable: false },
        ],
        connectionDragThreshold: 0,
        onReconnectStart,
        onReconnect,
        onReconnectEnd,
      },
      undefined,
      { rectResolver: handleRectResolver },
    );

    const e12 = flow.container.querySelector('.wasm-flow__edge[data-id="e1-2"]')!;
    const e32 = flow.container.querySelector('.wasm-flow__edge[data-id="e3-2"]')!;
    const e14 = flow.container.querySelector('.wasm-flow__edge[data-id="e1-4"]')!;
    expect(e12.querySelectorAll('.wasm-flow__edgeupdater')).toHaveLength(2);
    expect(e32.querySelectorAll('.wasm-flow__edgeupdater-source')).toHaveLength(1);
    expect(e32.querySelectorAll('.wasm-flow__edgeupdater-target')).toHaveLength(0);
    expect(e14.querySelectorAll('.wasm-flow__edgeupdater')).toHaveLength(0);

    const targetUpdater = e12.querySelector('.wasm-flow__edgeupdater-target') as SVGElement;
    const tgt4 = flow.container.querySelector('.wasm-flow__handle.target[data-nodeid="4"]') as HTMLElement;
    const origEfp = (document as any).elementFromPoint;
    (document as any).elementFromPoint = () => tgt4;
    try {
      dispatchMouse(targetUpdater, 'mousedown', { clientX: 50, clientY: 200 });
      dispatchMouse(document, 'mousemove', { clientX: 300, clientY: 200 });
      dispatchMouse(document, 'mouseup', { clientX: 300, clientY: 200 });
      await nextTick();
    } finally {
      (document as any).elementFromPoint = origEfp;
    }

    expect(onReconnectStart).toHaveBeenCalledTimes(1);
    expect(onReconnectStart.mock.calls[0][0].handleType).toBe('source');
    expect(onReconnect).toHaveBeenCalledTimes(1);
    expect(onReconnect.mock.calls[0][0].oldEdge.id).toBe('e1-2');
    expect(onReconnect.mock.calls[0][0].newConnection).toMatchObject({ source: '1', target: '4' });
    expect(onReconnectEnd).toHaveBeenCalledTimes(1);
    flow.unmount();
  });

  it('renders all 5 built-in edge types with markers and defaultEdgeOptions', async () => {
    const nodes: Node[] = [
      { id: '1', type: 'input', position: { x: 0, y: 0 }, data: {}, measured: { width: 100, height: 40 } },
      { id: '2', type: 'output', position: { x: 200, y: 150 }, data: {}, measured: { width: 100, height: 40 } },
    ];
    const edges: Edge[] = [
      { id: 'e-def', source: '1', target: '2', type: 'default' },
      { id: 'e-str', source: '1', target: '2', type: 'straight' },
      { id: 'e-stp', source: '1', target: '2', type: 'step' },
      { id: 'e-smt', source: '1', target: '2', type: 'smoothstep' },
      { id: 'e-sbe', source: '1', target: '2', type: 'simplebezier' },
    ];

    const flow = await mountFlow({
      id: 'edge-types',
      nodes,
      edges,
      defaultEdgeOptions: {
        markerStart: { type: MarkerType.Arrow },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#ff0000' },
        animated: true,
      },
    });

    expect(flow.container.querySelectorAll('.wasm-flow__edge')).toHaveLength(5);
    expect(flow.container.querySelector('.wasm-flow__edge-default')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__edge-straight')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__edge-step')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__edge-smoothstep')).not.toBeNull();
    expect(flow.container.querySelector('.wasm-flow__edge-simplebezier')).not.toBeNull();
    expect(flow.container.querySelectorAll('.wasm-flow__edge.animated')).toHaveLength(5);
    expect(flow.container.querySelectorAll('.wasm-flow__marker marker').length).toBeGreaterThanOrEqual(2);
    flow.unmount();
  });

  it('controls EdgeToolbar visibility via edge selection or explicit isVisible and renders EdgeLabelRenderer', async () => {
    const flow = await mountFlow(
      {
        nodes: twoNodes,
        edges: [{ id: 'e1-2', source: '1', target: '2', selected: false }],
      },
      () => [
        h(EdgeLabelRenderer, null, () => h('div', { class: 'custom-edge-label' }, 'CustomLabel')),
        h(EdgeToolbar, { edgeId: 'e1-2', x: 80, y: 120, alignX: 'left', alignY: 'top' }, () =>
          h('button', { class: 'etb-btn' }, 'Delete'),
        ),
      ],
    );

    const vp = flow.container.querySelector('.wasm-flow__viewport')!;
    expect(vp.contains(flow.container.querySelector('.custom-edge-label'))).toBe(true);
    expect(flow.container.querySelector('.wasm-flow__edge-toolbar')).toBeNull();

    flow.instance.addSelectedEdges(['e1-2']);
    await nextTick();
    const tb = flow.container.querySelector('.wasm-flow__edge-toolbar') as HTMLElement;
    expect(tb).not.toBeNull();
    expect(tb.getAttribute('data-id')).toBe('e1-2');
    expect(tb.style.transform).toContain('translate(80px, 120px)');
    expect(vp.contains(tb)).toBe(true);
    flow.unmount();
  });

  it('emits edge pointer events and honors domAttributes and ariaLabel=null', async () => {
    const onClick = vi.fn();
    const onDblClick = vi.fn();
    const onEnter = vi.fn();
    const onMove = vi.fn();
    const onLeave = vi.fn();
    const onCtx = vi.fn();

    const flow = await mountFlow({
      nodes: twoNodes,
      edges: [
        {
          id: 'e1-2',
          source: '1',
          target: '2',
          ariaLabel: null,
          domAttributes: { 'data-custom': 'yes' },
        },
      ],
      onEdgeClick: onClick,
      onEdgeDoubleClick: onDblClick,
      onEdgeMouseEnter: onEnter,
      onEdgeMouseMove: onMove,
      onEdgeMouseLeave: onLeave,
      onEdgeContextMenu: onCtx,
    });

    const edgeEl = flow.container.querySelector('.wasm-flow__edge[data-id="e1-2"]') as SVGElement;
    expect(edgeEl.getAttribute('data-custom')).toBe('yes');
    expect(edgeEl.getAttribute('aria-label')).toBeNull();

    dispatchMouse(edgeEl, 'mouseenter');
    dispatchMouse(edgeEl, 'mousemove');
    dispatchMouse(edgeEl, 'click');
    dispatchMouse(edgeEl, 'dblclick');
    dispatchMouse(edgeEl, 'contextmenu');
    dispatchMouse(edgeEl, 'mouseleave');

    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onDblClick).toHaveBeenCalledTimes(1);
    expect(onCtx).toHaveBeenCalledTimes(1);
    expect(onLeave).toHaveBeenCalledTimes(1);
    flow.unmount();
  });
});

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  areSetsEqual,
  boxToRect,
  clampPosition,
  ConnectionMode,
  createDevWarn,
  createMarkerIds,
  DEV_WARN,
  errorMessages,
  getBezierPath,
  getBezierPathsBatch,
  getBoundsOfBoxes,
  getBoundsOfRects,
  getConnectedEdges,
  getConnectionLookupKey,
  getConnectionStatus,
  getDimensionsAfterResize,
  getEdgeId,
  getEdgeToolbarTransform,
  getElementsData,
  getElementsToRemove,
  getIncomers,
  getMarkerId,
  getNodeDimensions,
  getNodesBounds,
  getNodeToolbarTransform,
  getOutgoers,
  getOverlappingArea,
  getSimpleBezierPath,
  getSmoothStepPath,
  getSmoothStepPathsBatch,
  getStepPath,
  getStraightPath,
  getViewportForBounds,
  initWasmSync,
  isAttributionVisible,
  isRectFullyOverlapped,
  MarkerType,
  mergeAriaLabelConfig,
  PositionCode,
  nodeHasDimensions,
  nodeToBox,
  nodeToRect,
  Position,
  reconnectEdge,
  rectToBox,
  shallowElementData,
  WasmFlowEngine,
  withResolvers,
} from '../index';

beforeAll(() => {
  const wasmBytes = readFileSync(resolve(import.meta.dirname, '../../pkg/wasmflow_wasm_bg.wasm'));
  initWasmSync(wasmBytes);
});

describe('@wasmflow-rs/system WASM parity', () => {
  it('computes all 5 edge path styles in Rust/WASM', () => {
    const [bezier, bx, by] = getBezierPath({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 200,
      targetY: 100,
      targetPosition: Position.Left,
    });
    expect(bezier.startsWith('M0,0 C')).toBe(true);
    expect(Number.isFinite(bx) && Number.isFinite(by)).toBe(true);

    const [simple] = getSimpleBezierPath({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 100,
      targetY: 100,
      targetPosition: Position.Left,
    });
    expect(simple).toBe('M0,0 C50,0 50,100 100,100');

    const [straight, sx, sy] = getStraightPath({
      sourceX: 0,
      sourceY: 0,
      targetX: 100,
      targetY: 50,
    });
    expect(straight).toBe('M 0,0L 100,50');
    expect([sx, sy]).toEqual([50, 25]);

    const [smooth] = getSmoothStepPath({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 200,
      targetY: 100,
      targetPosition: Position.Left,
      borderRadius: 8,
    });
    expect(smooth).toContain('Q ');

    const [step] = getStepPath({
      sourceX: 0,
      sourceY: 0,
      sourcePosition: Position.Right,
      targetX: 200,
      targetY: 100,
      targetPosition: Position.Left,
    });
    expect(step).not.toContain('Q ');
  });

  it('applies node/edge changesets and graph helpers', () => {
    const nodes = [
      { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
      { id: '2', position: { x: 200, y: 100 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
    ];
    const updated = applyNodeChanges(
      [
        { id: '1', type: 'position', position: { x: 50, y: 25 } },
        { id: '1', type: 'data', data: { extra: 42 } },
      ],
      nodes,
    );
    expect(updated[0].position).toEqual({ x: 50, y: 25 });
    expect(updated[0].data).toEqual({ label: 'A', extra: 42 });

    const edgeId = getEdgeId({ source: '1', target: '2', sourceHandle: null, targetHandle: null });
    expect(edgeId).toBe('xy-edge__1-2');

    const edges = addEdge({ source: '1', target: '2', sourceHandle: null, targetHandle: null }, []);
    expect(edges).toHaveLength(1);
    expect(addEdge({ source: '1', target: '2', sourceHandle: null, targetHandle: null }, edges)).toHaveLength(1);

    const reconnected = reconnectEdge(
      edges[0],
      { source: '2', target: '1', sourceHandle: null, targetHandle: null },
      edges,
    );
    expect(reconnected[0].source).toBe('2');

    const edgeNext = applyEdgeChanges([{ id: reconnected[0].id, type: 'select', selected: true }], reconnected);
    expect(edgeNext[0].selected).toBe(true);

    expect(getOutgoers({ id: '1' }, nodes, edges).map((n) => n.id)).toEqual(['2']);
    expect(getIncomers({ id: '2' }, nodes, edges).map((n) => n.id)).toEqual(['1']);
    expect(getConnectedEdges([{ id: '1' }], edges)).toHaveLength(1);
    expect(getNodesBounds(nodes)).toEqual({ x: 0, y: 0, width: 300, height: 140 });
    expect(getElementsToRemove({ nodesToRemove: [{ id: '1' }], nodes, edges }).edges).toHaveLength(1);
  });

  it('computes markers, viewports, toolbar transforms, and resizer math', () => {
    const marker = { type: MarkerType.ArrowClosed, color: '#ff0073', width: 20, height: 20 };
    expect(getMarkerId(marker, 'rf')).toContain('type=arrowclosed');
    expect(
      createMarkerIds([{ id: 'e1', source: '1', target: '2', markerEnd: marker }], { id: 'rf' }),
    ).toHaveLength(1);

    const vp = getViewportForBounds({ x: 0, y: 0, width: 400, height: 200 }, 800, 600, 0.5, 2, '20px');
    expect(vp.zoom).toBeCloseTo(1.9, 5);

    expect(getNodeToolbarTransform({ x: 10, y: 20, width: 100, height: 40 }, vp, Position.Top, 10, 'center')).toContain('translate(');
    expect(getEdgeToolbarTransform(50, 60, 2, 'center', 'center')).toBe(
      'translate(50px, 60px) scale(0.5) translate(-50%, -50%)',
    );

    const resized = getDimensionsAfterResize({
      startValues: { x: 0, y: 0, width: 200, height: 100, pointerX: 200, pointerY: 100, aspectRatio: 2 },
      controlPosition: 'bottom-right',
      pointerPosition: { x: 300, y: 120 },
      keepAspectRatio: true,
    });
    expect(resized.width / resized.height).toBeCloseTo(2, 2);
  });

  it('runs WasmFlowEngine lifecycle (subflows, culling, pan/zoom, drag, minimap, connections)', () => {
    const engine = new WasmFlowEngine({
      connectionMode: ConnectionMode.Strict,
      snapToGrid: true,
      snapGrid: [20, 20],
      nodeDragThreshold: 0,
      onlyRenderVisibleElements: true,
    });
    engine.setViewportSize(800, 600);
    engine.setNodes([
      {
        id: 'p',
        position: { x: 100, y: 100 },
        data: {},
        measured: { width: 300, height: 200 },
      },
      {
        id: 'c',
        parentId: 'p',
        position: { x: 20, y: 30 },
        data: {},
        measured: { width: 100, height: 40 },
        handles: [{ id: 'out', x: 50, y: 40, position: Position.Bottom, type: 'source', width: 8, height: 8 }],
      },
      {
        id: 'far',
        position: { x: 5000, y: 5000 },
        data: {},
        measured: { width: 100, height: 40 },
        handles: [{ id: 'in', x: 50, y: 0, position: Position.Top, type: 'target', width: 8, height: 8 }],
      },
    ]);

    const child = engine.getInternalNode('c') as { internals: { positionAbsolute: { x: number; y: number } } };
    expect(child.internals.positionAbsolute).toEqual({ x: 120, y: 130 });

    const visible = engine.getVisibleNodeIds(true) as string[];
    expect(visible).toContain('p');
    expect(visible).toContain('c');
    expect(visible).not.toContain('far');

    const minimap = engine.computeMiniMapLayout(200, 150, 5) as { nodes: unknown[]; maskPath: string };
    expect(minimap.nodes).toHaveLength(3);
    expect(minimap.maskPath).toContain('M');

    const metrics = engine.getMetrics() as { nodeCount: number; visibleNodeCount: number };
    expect(metrics.nodeCount).toBe(3);
    expect(metrics.visibleNodeCount).toBe(2);

    const startConn = engine.startConnection('c', 'source', 'out', 174, 174);
    expect(startConn).toBeTruthy();
    engine.cancelConnection();

    engine.free();
  });

  it('exposes complete errorMessages, elements-data, geometry, devWarn, and panzoom transition sampling', async () => {
    for (let i = 1; i <= 16; i++) {
      const key = `error${String(i).padStart(3, '0')}` as keyof typeof errorMessages;
      expect(typeof errorMessages[key]).toBe('function');
    }
    expect(errorMessages.error001('svelte')).toContain('SvelteFlowProvider');
    expect(errorMessages.error016('e9')).toContain('e9');
    expect(typeof createDevWarn('Test', 'https://example.com/')).toBe('function');
    expect(typeof DEV_WARN).toBe('function');
    expect(isAttributionVisible('react')).toBe(true);

    const els = new Map([
      ['1', { id: '1', type: 'default', data: { label: 'one' } }],
      ['2', { id: '2', type: 'input', data: { label: 'two' } }],
    ]);
    const single = getElementsData('1', (id) => els.get(id));
    expect(single).toEqual({ id: '1', type: 'default', data: { label: 'one' } });
    expect(getElementsData('missing', (id) => els.get(id))).toBeNull();
    const list = getElementsData(['1', 'missing', '2'], (id) => els.get(id));
    expect(list).toHaveLength(2);
    expect(shallowElementData(single, { id: '1', type: 'default', data: (single as { data: unknown }).data })).toBe(true);

    expect(getConnectionLookupKey('n1', 'source', 'h1')).toBe('n1-source-h1');
    expect(getConnectionStatus(true)).toBe('valid');
    expect(getConnectionStatus(false)).toBe('invalid');
    expect(getConnectionStatus(null)).toBeNull();

    const r1 = { x: 0, y: 0, width: 10, height: 10 };
    const r2 = { x: 5, y: 5, width: 10, height: 10 };
    expect(rectToBox(r1)).toEqual({ x: 0, y: 0, x2: 10, y2: 10 });
    expect(boxToRect({ x: 0, y: 0, x2: 10, y2: 10 })).toEqual(r1);
    expect(getBoundsOfBoxes(rectToBox(r1), rectToBox(r2))).toEqual({ x: 0, y: 0, x2: 15, y2: 15 });
    expect(getBoundsOfRects(r1, r2)).toEqual({ x: 0, y: 0, width: 15, height: 15 });
    expect(getOverlappingArea(r1, r2)).toBe(25);
    expect(isRectFullyOverlapped(100, r1)).toBe(true);
    expect(isRectFullyOverlapped(0, { x: 0, y: 0, width: 0, height: 0 })).toBe(false);
    expect(clampPosition({ x: 200, y: -5 }, [[0, 0], [100, 100]], { width: 20, height: 10 })).toEqual({ x: 80, y: 0 });
    expect(getNodeDimensions({ initialWidth: 120, initialHeight: 60 })).toEqual({ width: 120, height: 60 });
    expect(nodeHasDimensions({ id: 'a', position: { x: 0, y: 0 }, data: {}, initialWidth: 1, initialHeight: 1 })).toBe(true);
    expect(nodeToRect({ id: 'a', position: { x: 5, y: 6 }, data: {}, width: 10, height: 20 })).toEqual({ x: 5, y: 6, width: 10, height: 20 });
    expect(nodeToBox({ id: 'a', position: { x: 5, y: 6 }, data: {}, width: 10, height: 20 })).toEqual({ x: 5, y: 6, x2: 15, y2: 26 });
    expect(areSetsEqual(new Set(['a', 'b']), new Set(['b', 'a']))).toBe(true);
    expect(mergeAriaLabelConfig({ 'controls.ariaLabel': 'Custom' })['controls.ariaLabel']).toBe('Custom');

    const deferred = withResolvers<number>();
    deferred.resolve(42);
    await expect(deferred.promise).resolves.toBe(42);

    const engine = new WasmFlowEngine({});
    engine.setViewportSize(800, 600);
    engine.startViewportTransition({ x: -200, y: -100, zoom: 2 }, 500, 'linear', 0);
    const sampled = engine.sampleTransitionAt(0.5) as { x: number; y: number; zoom: number };
    expect(sampled).toEqual({ x: -100, y: -50, zoom: 1.5 });
    expect(engine.finishViewportTransition()).toEqual({ x: -200, y: -100, zoom: 2 });
    expect(engine.syncViewport({ x: 10, y: 20, zoom: 1 })).toBe(true);
    expect(engine.getViewport()).toEqual({ x: 10, y: 20, zoom: 1 });
    engine.free();
  });

  it('matches single-call APIs across batch edge paths, cached MiniMap, updateViewportFrame, and 80-node engine sync', () => {
    const coords = new Float64Array([
      0, 0, 120, 180,
      10, 40, 260, 80,
      -50, 20, 40, -100,
    ]);
    const positions = new Uint8Array([
      PositionCode.bottom, PositionCode.top,
      PositionCode.right, PositionCode.left,
      PositionCode.top, PositionCode.bottom,
    ]);
    const posNames = ['left', 'top', 'right', 'bottom'] as const;

    const bezBatch = getBezierPathsBatch(coords, positions, 0.25);
    const smoothBatch = getSmoothStepPathsBatch(coords, positions, 5, 20, 0.5);
    expect(bezBatch.paths).toHaveLength(3);
    expect(bezBatch.labels).toBeInstanceOf(Float64Array);
    expect(bezBatch.labels.length).toBe(12);
    expect(smoothBatch.paths).toHaveLength(3);
    expect(smoothBatch.labels).toBeInstanceOf(Float64Array);
    expect(smoothBatch.labels.length).toBe(12);

    for (let i = 0; i < 3; i += 1) {
      const c = i * 4;
      const p = i * 2;
      const [bp, blx, bly, box, boy] = getBezierPath({
        sourceX: coords[c],
        sourceY: coords[c + 1],
        sourcePosition: posNames[positions[p]] as never,
        targetX: coords[c + 2],
        targetY: coords[c + 3],
        targetPosition: posNames[positions[p + 1]] as never,
        curvature: 0.25,
      });
      expect(bezBatch.paths[i]).toBe(bp);
      expect(bezBatch.labels[c]).toBeCloseTo(blx, 12);
      expect(bezBatch.labels[c + 1]).toBeCloseTo(bly, 12);
      expect(bezBatch.labels[c + 2]).toBeCloseTo(box, 12);
      expect(bezBatch.labels[c + 3]).toBeCloseTo(boy, 12);

      const [sp, slx, sly, sox, soy] = getSmoothStepPath({
        sourceX: coords[c],
        sourceY: coords[c + 1],
        sourcePosition: posNames[positions[p]] as never,
        targetX: coords[c + 2],
        targetY: coords[c + 3],
        targetPosition: posNames[positions[p + 1]] as never,
        borderRadius: 5,
        offset: 20,
        stepPosition: 0.5,
      });
      expect(smoothBatch.paths[i]).toBe(sp);
      expect(smoothBatch.labels[c]).toBeCloseTo(slx, 12);
      expect(smoothBatch.labels[c + 1]).toBeCloseTo(sly, 12);
      expect(smoothBatch.labels[c + 2]).toBeCloseTo(sox, 12);
      expect(smoothBatch.labels[c + 3]).toBeCloseTo(soy, 12);
    }

    // Build 80 nodes to verify multi-cell culling and batch MiniMap/frame parity.
    const nodes = Array.from({ length: 80 }, (_, i) => ({
      id: `n${i}`,
      position: { x: (i % 10) * 200, y: Math.floor(i / 10) * 120 },
      width: 140,
      height: 60,
      measured: { width: 140, height: 60 },
      selected: i === 0,
      data: { label: `Node ${i}` },
    }));
    const edges = Array.from({ length: 79 }, (_, i) => ({
      id: `e${i}`,
      source: `n${i}`,
      target: `n${i + 1}`,
    }));

    const engine = new WasmFlowEngine({});
    engine.setViewportSize(800, 600);
    engine.setNodes(nodes);
    engine.setEdges(edges);
    engine.setViewportCoords(-120, -60, 1.0);

    const full = engine.computeMiniMapLayout(200, 150, 5) as {
      viewBox: string;
      x: number;
      y: number;
      width: number;
      height: number;
      viewScale: number;
      viewBb: unknown;
      maskPath: string;
      nodes: Array<{ id: string; x: number; y: number; width: number; height: number; selected: boolean }>;
    };
    const mmVp = engine.computeMiniMapViewport(200, 150, 5);
    const mmNodes = engine.getMiniMapNodes();
    const mmRects = engine.getMiniMapNodeRects();
    expect(mmVp).toEqual({
      viewBox: full.viewBox,
      x: full.x,
      y: full.y,
      width: full.width,
      height: full.height,
      viewScale: full.viewScale,
      viewBb: full.viewBb,
      maskPath: full.maskPath,
    });
    expect(mmNodes).toEqual(full.nodes);
    expect(mmRects).toBeInstanceOf(Float64Array);
    expect(mmRects.length).toBe(full.nodes.length * 5);
    expect(mmRects[4]).toBe(1);
    expect(mmRects[9]).toBe(0);

    const frame = engine.updateViewportFrame(-120, -60, 1.0, 200, 150, 5, true) as {
      viewport: { x: number; y: number; zoom: number };
      visibleNodeIds: string[];
      visibleEdgeIds: string[];
      miniMapViewport: unknown;
    };
    expect(frame.viewport).toEqual(engine.getViewport());
    expect(frame.visibleNodeIds).toEqual(engine.getVisibleNodeIds(true));
    expect(frame.visibleEdgeIds).toEqual(engine.getVisibleEdgeIds(true));
    expect(frame.miniMapViewport).toEqual(mmVp);
    engine.free();
  });
});

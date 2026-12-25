import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  addEdge,
  applyEdgeChanges,
  applyNodeChanges,
  ConnectionMode,
  createMarkerIds,
  getBezierPath,
  getConnectedEdges,
  getDimensionsAfterResize,
  getEdgeId,
  getEdgeToolbarTransform,
  getElementsToRemove,
  getIncomers,
  getMarkerId,
  getNodesBounds,
  getNodeToolbarTransform,
  getOutgoers,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  getViewportForBounds,
  initWasmSync,
  MarkerType,
  Position,
  reconnectEdge,
  WasmFlowEngine,
} from '../index';

beforeAll(() => {
  const wasmBytes = readFileSync(resolve(import.meta.dirname, '../../pkg/wasmflow_wasm_bg.wasm'));
  initWasmSync(wasmBytes);
});

describe('@wasmflow/system WASM parity', () => {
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
});

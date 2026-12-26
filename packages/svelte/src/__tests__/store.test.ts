// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  addEdge,
  arrowKeyDiffs,
  createSvelteFlowStore,
  getBezierPath,
  getConnectedEdges,
  getElementsData,
  getIncomers,
  getMarkerUrl,
  getNodesBounds,
  getOutgoers,
  getSimpleBezierPath,
  getSmoothStepPath,
  getStepPath,
  getStraightPath,
  getViewportForBounds,
  hideOnSSR,
  initWasmSync,
  isEdge,
  isModifierReleased,
  isNode,
  matchesKeyDefinitions,
  mergeStyles,
  Position,
  reconnectEdge,
  shallowElementData,
  toEngineEdge,
  toEngineNode,
  toPxString,
  type Edge,
  type Node,
} from '../lib/index.js';

beforeAll(() => {
  const wasmBytes = readFileSync(
    resolve(import.meta.dirname, '../../../system/pkg/wasmflow_wasm_bg.wasm'),
  );
  initWasmSync(wasmBytes);
});

describe('@wasmflow-rs/svelte store lifecycle & WASM integration', () => {
  it('manages nodes, edges, measurements, viewport, selection, and destroy cleanly', async () => {
    const onSelectionChange = vi.fn();
    const store = createSvelteFlowStore<Node, Edge>({
      id: 'unit-store',
      initialViewport: { x: 10, y: 20, zoom: 1 },
    });
    store.width = 800;
    store.height = 600;
    store.onselectionchange = onSelectionChange;

    const initialNodes: Node[] = [
      {
        id: '1',
        type: 'input',
        position: { x: 0, y: 0 },
        data: { label: 'Start' },
        style: 'color: red',
        class: 'custom-a',
        measured: { width: 120, height: 40 },
      },
      {
        id: '2',
        type: 'output',
        position: { x: 200, y: 120 },
        data: { label: 'End' },
        measured: { width: 120, height: 40 },
      },
    ];
    const initialEdges: Edge[] = [
      { id: 'e1-2', source: '1', target: '2', label: 'edge-label', style: 'stroke: blue' },
    ];

    store.setNodes(initialNodes);
    store.setEdges(initialEdges);
    store.updateNodeMeasurements([
      {
        id: '1',
        width: 120,
        height: 40,
        handleBounds: {
          source: [{ id: null, nodeId: '1', x: 60, y: 40, width: 6, height: 6, position: Position.Bottom, type: 'source' }],
          target: null,
        },
        force: true,
      },
      {
        id: '2',
        width: 120,
        height: 40,
        handleBounds: {
          source: null,
          target: [{ id: null, nodeId: '2', x: 60, y: 0, width: 6, height: 6, position: Position.Top, type: 'target' }],
        },
        force: true,
      },
    ]);

    expect(store.nodes).toHaveLength(2);
    expect(store.edges).toHaveLength(1);
    expect(store.nodeLookup.get('1')?.internals.userNode.style).toBe('color: red');
    expect(store.edgeGeometries.has('e1-2')).toBe(true);
    expect(store.nodesInitialized).toBe(true);
    expect(store.getNodeConnections({ nodeId: '1', type: 'source' })).toHaveLength(1);

    // Viewport operations delegated to Rust/WASM
    await store.setViewport({ x: 50, y: 60, zoom: 1.5 });
    expect(store.viewport).toEqual({ x: 50, y: 60, zoom: 1.5 });

    await store.panBy({ x: 10, y: -20 });
    expect(store.viewport.x).toBe(60);
    expect(store.viewport.y).toBe(40);

    await store.zoomIn();
    expect(store.viewport.zoom).toBeGreaterThan(1.5);
    await store.zoomOut();
    await store.setZoom(1);
    expect(store.viewport.zoom).toBeCloseTo(1, 5);

    await store.setCenter(100, 60, { zoom: 1.25 });
    expect(store.viewport.zoom).toBeCloseTo(1.25, 5);

    await store.fitView();
    expect(store.viewport.zoom).toBeGreaterThanOrEqual(store.minZoom);
    expect(store.viewport.zoom).toBeLessThanOrEqual(store.maxZoom);

    await store.fitBounds({ x: 0, y: 0, width: 400, height: 300 });
    expect(Number.isFinite(store.viewport.x)).toBe(true);

    // Selection + preserving Svelte style/class on WASM changesets
    store.handleNodeSelection('1');
    expect(store.nodeLookup.get('1')?.selected).toBe(true);
    expect(store.nodeLookup.get('1')?.internals.userNode.style).toBe('color: red');
    expect(store.nodeLookup.get('1')?.internals.userNode.class).toBe('custom-a');
    expect(onSelectionChange).toHaveBeenCalledTimes(1);

    store.multiSelectionActive = true;
    store.addSelectedNodes(['1', '2']);
    expect(store.nodesSelectionActive).toBe(true);
    store.multiSelectionActive = false;

    store.moveSelectedNodes({ x: 10, y: 0 }, 2);
    expect(store.nodeLookup.get('1')?.internals.userNode.position.x).toBe(20);

    store.handleEdgeSelection('e1-2');
    expect(store.edgeLookup.get('e1-2')?.selected).toBe(true);
    expect(store.edgeLookup.get('e1-2')?.label).toBe('edge-label');
    expect(store.edgeLookup.get('e1-2')?.style).toBe('stroke: blue');

    store.unselectNodesAndEdges();
    expect(store.nodes.some((n) => n.selected)).toBe(false);
    expect(store.edges.some((e) => e.selected)).toBe(false);

    // Measurement batch updates
    store.updateNodeMeasurements([{ id: '1', width: 200, height: 80 }]);
    expect(store.nodeLookup.get('1')?.measured).toEqual({ width: 200, height: 80 });

    // addEdge helper via store
    store.addEdge({ source: '2', target: '1', sourceHandle: null, targetHandle: null });
    expect(store.edges).toHaveLength(2);

    // Reset + destroy idempotency
    store.reset();
    expect(store.viewport).toEqual({ x: 0, y: 0, zoom: 1 });
    store.destroy();
    store.destroy();
  });

  it('provides utils and re-exports real WASM path/graph helpers', () => {
    const n1: Node = { id: '1', position: { x: 0, y: 0 }, data: { label: 'A' }, style: 'padding: 4px', measured: { width: 100, height: 40 } };
    const n2: Node = { id: '2', position: { x: 200, y: 100 }, data: { label: 'B' }, measured: { width: 100, height: 40 } };
    const e1: Edge = { id: 'e1-2', source: '1', target: '2', label: 'ok', style: 'stroke: red' };

    expect(isNode(n1)).toBe(true);
    expect(isNode(e1)).toBe(false);
    expect(isEdge(e1)).toBe(true);
    expect(isEdge(n1)).toBe(false);

    const added = addEdge({ source: '1', target: '2', sourceHandle: null, targetHandle: null }, []);
    expect(added).toHaveLength(1);
    const reconnected = reconnectEdge(added[0], { source: '2', target: '1', sourceHandle: null, targetHandle: null }, added);
    expect(reconnected[0].source).toBe('2');

    expect(getMarkerUrl('m1')).toBe("url('#m1')");
    expect(getMarkerUrl('url(#x)')).toBe('url(#x)');
    expect(mergeStyles('color: red;', { fontSize: '12px' })).toBe('color: red; font-size: 12px');
    expect('style' in toEngineNode(n1)).toBe(false);
    expect('style' in toEngineEdge(e1)).toBe(false);

    const dSingle = getElementsData('1', (id) => (id === '1' ? n1 : undefined));
    expect(dSingle).toEqual({ id: '1', type: undefined, data: { label: 'A' } });
    expect(shallowElementData(dSingle, { id: '1', type: undefined, data: n1.data })).toBe(true);

    const keyDown = new KeyboardEvent('keydown', { key: 'Backspace' });
    expect(matchesKeyDefinitions(keyDown, 'Backspace')).toBe(true);
    expect(matchesKeyDefinitions(new KeyboardEvent('keydown', { key: 'a', ctrlKey: true }), { key: 'a', modifier: 'ctrl' })).toBe(true);
    expect(isModifierReleased(new KeyboardEvent('keyup', { key: 'Shift' }), 'Shift')).toBe(true);

    // Rust/WASM path & graph helpers
    expect(getBezierPath({ sourceX: 0, sourceY: 0, sourcePosition: Position.Right, targetX: 100, targetY: 50, targetPosition: Position.Left })[0]).toContain('C');
    expect(getSimpleBezierPath({ sourceX: 0, sourceY: 0, sourcePosition: Position.Right, targetX: 100, targetY: 100, targetPosition: Position.Left })[0]).toContain('C');
    expect(getSmoothStepPath({ sourceX: 0, sourceY: 0, sourcePosition: Position.Right, targetX: 200, targetY: 100, targetPosition: Position.Left })[0]).toContain('M');
    expect(getStepPath({ sourceX: 0, sourceY: 0, sourcePosition: Position.Right, targetX: 200, targetY: 100, targetPosition: Position.Left })[0]).not.toContain('Q ');
    expect(getStraightPath({ sourceX: 0, sourceY: 0, targetX: 100, targetY: 50 })[0]).toBe('M 0,0L 100,50');
    expect(getNodesBounds([toEngineNode(n1), toEngineNode(n2)]).width).toBe(300);
    expect(getViewportForBounds({ x: 0, y: 0, width: 400, height: 300 }, 800, 600, 0.5, 2, 0.1).zoom).toBeGreaterThan(0);
    expect(getOutgoers(toEngineNode(n1), [toEngineNode(n1), toEngineNode(n2)], [toEngineEdge(e1)])).toHaveLength(1);
    expect(getIncomers(toEngineNode(n2), [toEngineNode(n1), toEngineNode(n2)], [toEngineEdge(e1)])).toHaveLength(1);
    expect(getConnectedEdges([toEngineNode(n1)], [toEngineEdge(e1)])).toHaveLength(1);

    // Gap parity utilities
    expect(toPxString(undefined)).toBeUndefined();
    expect(toPxString(24)).toBe('24px');
    expect(arrowKeyDiffs).toEqual({
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
    });
    expect(hideOnSSR().value).toBe(false);
  });
});

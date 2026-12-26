// @vitest-environment jsdom
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createVueFlowStore } from '../store';
import { EdgeChangeset, NodeChangeset, type Edge, type Node } from '../index';
import { ensureWasm } from './helpers';

beforeAll(() => {
  ensureWasm();
});

const baseNodes: Node[] = [
  { id: '1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'A' }, measured: { width: 100, height: 40 } },
  { id: '2', type: 'default', position: { x: 200, y: 0 }, data: { label: 'B' }, measured: { width: 100, height: 40 } },
  { id: '3', type: 'output', position: { x: 400, y: 0 }, data: { label: 'C' }, measured: { width: 100, height: 40 } },
];

const baseEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e2-3', source: '2', target: '3' },
];

describe('@wasmflow-rs/vue store lifecycle & WASM engine', () => {
  it('adopts nodes/edges, builds lookups, and exposes computed getters', () => {
    const { state, instance } = createVueFlowStore({ nodes: baseNodes, edges: baseEdges });

    expect(state.nodes).toHaveLength(3);
    expect(state.edges).toHaveLength(2);
    expect(state.nodeLookup.size).toBe(3);
    expect(state.edgeLookup.size).toBe(2);
    expect(state.connectionLookup.get('2-target')?.size).toBe(1);
    expect(state.connectionLookup.get('2-source')?.size).toBe(1);
    expect(instance.getNode('2')?.data.label).toBe('B');
    expect(instance.getInternalNode('2')?.internals.userNode.id).toBe('2');
    expect(instance.getEdge('e1-2')?.target).toBe('2');
    expect(instance.getIncomers('2').map((n) => n.id)).toEqual(['1']);
    expect(instance.getOutgoers('2').map((n) => n.id)).toEqual(['3']);
    expect(instance.getConnectedEdges('2').map((e) => e.id).sort()).toEqual(['e1-2', 'e2-3']);

    instance.destroy();
    instance.destroy(); // idempotent
  });

  it('mutates nodes & edges via actions and changesets', () => {
    const { state, instance } = createVueFlowStore({ nodes: baseNodes, edges: baseEdges });

    instance.addNodes({ id: '4', position: { x: 0, y: 120 }, data: { label: 'D' } });
    expect(state.nodes).toHaveLength(4);

    // Duplicate ID is ignored
    instance.addNodes({ id: '4', position: { x: 10, y: 120 }, data: { label: 'Dup' } });
    expect(state.nodes).toHaveLength(4);

    instance.updateNode('4', { position: { x: 50, y: 150 } });
    expect(instance.getNode('4')?.position).toEqual({ x: 50, y: 150 });

    instance.updateNodeData('4', { extra: 42 });
    expect(instance.getNode('4')?.data).toEqual({ label: 'D', extra: 42 });

    instance.updateNodeData('4', { only: true }, { replace: true });
    expect(instance.getNode('4')?.data).toEqual({ only: true });

    instance.addEdges({ source: '3', target: '4', sourceHandle: null, targetHandle: null });
    expect(state.edges).toHaveLength(3);

    const addedEdge = state.edges[2];
    instance.updateEdgeData(addedEdge.id, { weight: 7 });
    expect(instance.getEdge(addedEdge.id)?.data).toEqual({ weight: 7 });

    instance.reconnectEdge(addedEdge, { source: '1', target: '4', sourceHandle: null, targetHandle: null });
    expect(state.edges.some((e) => e.source === '1' && e.target === '4')).toBe(true);

    const ncs = new NodeChangeset([{ id: '4', type: 'select', selected: true }]);
    instance.applyNodeChanges(ncs);
    expect(instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['4']);

    const ecs = new EdgeChangeset([{ id: 'e1-2', type: 'select', selected: true }]);
    instance.applyEdgeChanges(ecs);
    expect(instance.getSelectedEdges.value.map((e) => e.id)).toEqual(['e1-2']);

    instance.destroy();
  });

  it('handles deleteElements with onBeforeDelete cancel and filter', async () => {
    const onBeforeDelete = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce({
      nodes: [],
      edges: [baseEdges[0]],
    });
    const onDelete = vi.fn();
    const { state, instance } = createVueFlowStore({
      nodes: baseNodes,
      edges: baseEdges,
      onBeforeDelete,
    });
    instance.onDelete(onDelete);

    const cancelled = await instance.deleteElements({ nodes: [{ id: '1' }] });
    expect(cancelled).toEqual({ deletedNodes: [], deletedEdges: [] });
    expect(state.nodes).toHaveLength(3);
    expect(onDelete).not.toHaveBeenCalled();

    const partial = await instance.deleteElements({ nodes: [{ id: '1' }] });
    expect(partial.deletedNodes).toHaveLength(0);
    expect(partial.deletedEdges).toHaveLength(1);
    expect(state.nodes).toHaveLength(3);
    expect(state.edges).toHaveLength(1);
    expect(onDelete).toHaveBeenCalledTimes(1);

    await instance.removeNodes(['2']);
    expect(state.nodes).toHaveLength(2);
    expect(state.edges).toHaveLength(0);

    instance.destroy();
  });

  it('manages selection and emits selectionChange', () => {
    const onSelectionChange = vi.fn();
    const { state, instance } = createVueFlowStore({ nodes: baseNodes, edges: baseEdges });
    instance.onSelectionChange(onSelectionChange);

    instance.addSelectedNodes(['1', '2']);
    expect(instance.getSelectedNodes.value.map((n) => n.id)).toEqual(['1', '2']);
    expect(state.nodesSelectionActive).toBe(true);
    expect(onSelectionChange).toHaveBeenCalledTimes(1);

    instance.addSelectedEdges(['e1-2']);
    expect(instance.getSelectedNodes.value).toHaveLength(0);
    expect(instance.getSelectedEdges.value.map((e) => e.id)).toEqual(['e1-2']);

    instance.removeSelectedElements();
    expect(instance.getSelectedEdges.value).toHaveLength(0);
    expect(state.nodesSelectionActive).toBe(false);

    instance.destroy();
  });

  it('manages viewport, pan, zoom, fitView, coordinates, and serialization', async () => {
    const vpEvents: any[] = [];
    const { state, instance } = createVueFlowStore({
      nodes: baseNodes,
      edges: baseEdges,
      minZoom: 0.25,
      maxZoom: 4,
    });
    instance.engine.setViewportSize(800, 600);
    state.dimensions = { width: 800, height: 600 };
    instance.onViewportChange((vp) => vpEvents.push(vp));

    instance.syncViewport({ x: 10, y: 20, zoom: 1.5 });
    expect(instance.getViewport()).toEqual({ x: 10, y: 20, zoom: 1.5 });
    expect(vpEvents).toHaveLength(0); // silent sync

    await instance.setViewport({ x: 0, y: 0, zoom: 1 });
    expect(vpEvents).toHaveLength(1);

    expect(instance.panBy({ x: 50, y: -25 })).toBe(true);
    expect(instance.getViewport()).toEqual({ x: 50, y: -25, zoom: 1 });

    await instance.zoomTo(2);
    expect(instance.getViewport().zoom).toBeCloseTo(2);

    await instance.zoomOut();
    expect(instance.getViewport().zoom).toBeCloseTo(2 / 1.2);

    await instance.zoomIn();
    expect(instance.getViewport().zoom).toBeCloseTo(2);

    await instance.setCenter(100, 50, { zoom: 1 });
    expect(instance.getViewport().x).toBeCloseTo(300);
    expect(instance.getViewport().y).toBeCloseTo(250);

    const fitted = await instance.fitView({ padding: 0.1 });
    expect(fitted).toBe(true);

    const flowPt = instance.screenToFlowCoordinate({ x: 400, y: 300 });
    const back = instance.flowToScreenCoordinate(flowPt);
    expect(back.x).toBeCloseTo(400);
    expect(back.y).toBeCloseTo(300);

    const bounds = instance.getNodesBounds();
    expect(bounds).toEqual({ x: 0, y: 0, width: 500, height: 40 });
    expect(instance.isNodeIntersecting(baseNodes[0], { x: 50, y: 0, width: 100, height: 50 })).toBe(true);
    expect(instance.getIntersectingNodes({ x: 0, y: 0, width: 250, height: 40 }).map((n) => n.id)).toEqual(['1', '2']);

    const snap = instance.toObject();
    expect(snap.nodes).toHaveLength(3);
    expect(snap.edges).toHaveLength(2);

    instance.setNodes([]);
    instance.setEdges([]);
    await instance.fromObject(snap);
    expect(state.nodes).toHaveLength(3);
    expect(state.edges).toHaveLength(2);

    instance.destroy();
  });

  it('tracks updateNodeMeasurements and nodesInitialized transition', () => {
    const onInit = vi.fn();
    const { state, instance } = createVueFlowStore({
      nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: 'Unmeasured' } }],
    });
    instance.onNodesInitialized(onInit);
    expect(state.nodesInitialized).toBe(false);

    instance.updateNodeMeasurements([
      { id: '1', width: 120, height: 50, handleBounds: { source: null, target: null } },
    ]);
    expect(state.nodesInitialized).toBe(true);
    expect(onInit).toHaveBeenCalledTimes(1);
    expect(instance.getInternalNode('1')?.measured).toEqual({ width: 120, height: 50 });

    instance.destroy();
  });

  it('preserves functions and Symbols in node/edge data and labels across WASM crossings', () => {
    const onColorChange = vi.fn();
    const sym = Symbol('vnode-marker');
    const { state, instance } = createVueFlowStore<Node, Edge>({
      nodes: [
        { id: '1', position: { x: 0, y: 0 }, data: { color: '#ff0073', onChange: onColorChange, sym } },
        { id: '2', position: { x: 100, y: 0 }, data: { label: 'Target' } },
      ],
      edges: [
        { id: 'e1-2', source: '1', target: '2', data: { onClick: onColorChange }, label: 'ok' },
      ],
    });

    expect(state.nodes[0].data.onChange).toBe(onColorChange);
    expect(state.nodes[0].data.sym).toBe(sym);
    expect(instance.getInternalNode('1')?.data.onChange).toBe(onColorChange);
    expect(state.edges[0].data?.onClick).toBe(onColorChange);

    instance.updateNodeData('1', { color: '#00ff00' });
    expect(state.nodes[0].data.color).toBe('#00ff00');
    expect(state.nodes[0].data.onChange).toBe(onColorChange);

    instance.updateEdgeData('e1-2', { tag: 'updated' });
    expect(state.edges[0].data?.tag).toBe('updated');
    expect(state.edges[0].data?.onClick).toBe(onColorChange);

    instance.destroy();
  });
});

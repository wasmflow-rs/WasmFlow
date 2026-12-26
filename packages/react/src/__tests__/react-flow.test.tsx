// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  createMarkerIds,
  getElementsToRemove,
  nodeHasDimensions,
} from '@wasmflow-rs/system';
import {
  addEdge,
  applyNodeChanges,
  Background,
  Controls,
  getConnectedEdges,
  getIncomers,
  getNodesBounds,
  getOutgoers,
  initWasmSync,
  MiniMap,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
  reconnectEdge,
  WasmFlow,
  type Edge,
  type Node,
} from '../index';

beforeAll(() => {
  const wasmBytes = readFileSync(
    resolve(import.meta.dirname, '../../../system/pkg/wasmflow_wasm_bg.wasm'),
  );
  initWasmSync(wasmBytes);
});

const CustomNode = ({ data }: { data: Record<string, unknown> }) => (
  <div>
    <NodeToolbar isVisible position={Position.Top}>
      <span>Toolbar</span>
    </NodeToolbar>
    <NodeResizer isVisible />
    <div>{String(data.label)}</div>
  </div>
);

describe('@wasmflow-rs/react integration', () => {
  it('renders WasmFlow with nodes, edges, Background, Controls, MiniMap, Panel, NodeResizer, and NodeToolbar', () => {
    const nodes: Node[] = [
      { id: '1', type: 'input', position: { x: 0, y: 0 }, data: { label: 'Start' }, measured: { width: 150, height: 40 } },
      { id: '2', type: 'custom', position: { x: 200, y: 120 }, data: { label: 'Custom' }, measured: { width: 150, height: 60 }, selected: true },
    ];
    const edges: Edge[] = [
      { id: 'e1-2', source: '1', target: '2', label: 'flows to', animated: true },
    ];

    render(
      <StrictMode>
        <div style={{ width: 800, height: 600 }}>
          <WasmFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={{ custom: CustomNode }}
          >
            <Background />
            <Controls />
            <MiniMap />
            <Panel position="top-left">HUD</Panel>
          </WasmFlow>
        </div>
      </StrictMode>,
    );

    expect(screen.getByTestId('wf__wrapper')).toBeTruthy();
    expect(screen.getByTestId('wf__node-1')).toBeTruthy();
    expect(screen.getByTestId('wf__node-2')).toBeTruthy();
    expect(screen.getByTestId('wf__background')).toBeTruthy();
    expect(screen.getByTestId('wf__controls')).toBeTruthy();
    expect(screen.getByTestId('wf__minimap')).toBeTruthy();
    expect(screen.getByText('HUD')).toBeTruthy();
    expect(screen.getByText('Toolbar')).toBeTruthy();
  });

  it('handles JSX elements inside node.data.label and edge.label across all WASM boundary utilities', () => {
    const jsxNodes: Node[] = [
      {
        id: '1',
        type: 'input',
        position: { x: 0, y: 0 },
        data: {
          label: (
            <>
              Hello <strong>WasmFlow</strong>
            </>
          ),
        },
        measured: { width: 150, height: 40 },
      },
      {
        id: '2',
        type: 'output',
        position: { x: 200, y: 120 },
        data: { label: <span>Target</span> },
        measured: { width: 150, height: 40 },
      },
    ];
    const jsxEdges: Edge[] = [
      { id: 'e1-2', source: '1', target: '2', label: <span>Edge</span>, animated: true },
    ];

    render(
      <div style={{ width: 800, height: 600 }}>
        <WasmFlow nodes={jsxNodes} edges={jsxEdges}>
          <Background />
          <Controls />
          <MiniMap />
        </WasmFlow>
      </div>,
    );

    expect(screen.getByText('WasmFlow')).toBeTruthy();
    expect(nodeHasDimensions(jsxNodes[0])).toBe(true);
    expect(createMarkerIds(jsxEdges)).toEqual([]);
    expect(getNodesBounds(jsxNodes)).toEqual({ x: 0, y: 0, width: 350, height: 160 });
    expect(getIncomers(jsxNodes[1], jsxNodes, jsxEdges)[0]).toBe(jsxNodes[0]);
    expect(getOutgoers(jsxNodes[0], jsxNodes, jsxEdges)[0]).toBe(jsxNodes[1]);
    expect(getConnectedEdges([jsxNodes[0]], jsxEdges)[0]).toBe(jsxEdges[0]);

    const removed = getElementsToRemove({
      nodesToRemove: [{ id: '1' }],
      nodes: jsxNodes,
      edges: jsxEdges,
    });
    expect(removed.nodes[0]).toBe(jsxNodes[0]);
    expect(removed.edges[0]).toBe(jsxEdges[0]);

    const moved = applyNodeChanges([{ id: '1', type: 'position', position: { x: 10, y: 20 } }], jsxNodes);
    expect(moved[0].data.label).toBe(jsxNodes[0].data.label);

    const added = addEdge({ id: 'e2-1', source: '2', target: '1', label: <span>Back</span> }, jsxEdges);
    expect(added).toHaveLength(2);
    expect(added[0].label).toBe(jsxEdges[0].label);

    const reconnected = reconnectEdge(jsxEdges[0], { source: '1', target: '2', sourceHandle: null, targetHandle: null }, jsxEdges);
    expect(reconnected[0].label).toBe(jsxEdges[0].label);
  });
});

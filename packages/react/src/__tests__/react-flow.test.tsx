// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { StrictMode } from 'react';
import { render, screen } from '@testing-library/react';
import { beforeAll, describe, expect, it } from 'vitest';
import {
  Background,
  Controls,
  initWasmSync,
  MiniMap,
  NodeResizer,
  NodeToolbar,
  Panel,
  Position,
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

describe('@wasmflow/react integration', () => {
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
});

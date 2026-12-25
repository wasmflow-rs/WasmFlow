// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NodeToolbar, Position, WasmFlow, type Align, type Node } from '../../index';
import {
  ensureWasmInit,
  expectToBeWithin,
  installBrowserMocks,
  pointerClick,
  type BrowserMockHandle,
} from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks({ nodeWidth: 120, nodeHeight: 50, toolbarWidth: 80, toolbarHeight: 24 });
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

const positions: Position[] = [Position.Top, Position.Right, Position.Bottom, Position.Left];
const alignments: Align[] = ['start', 'center', 'end'];

type Permutation = { id: string; position: Position; align: Align };
const permutations: Permutation[] = [];
for (const position of positions) {
  for (const align of alignments) {
    permutations.push({ id: `node-${align}-${position}`, position, align });
  }
}

const ToolbarNode = ({ data }: { data: Record<string, unknown> }) => (
  <div>
    <NodeToolbar
      isVisible={data.alwaysVisible ? true : undefined}
      position={data.position as Position | undefined}
      align={data.align as Align | undefined}
    >
      <span>Toolbar</span>
    </NodeToolbar>
    <span>{String(data.label ?? '')}</span>
  </div>
);

describe('e2e parity: node-toolbar', () => {
  function renderToolbarFixture() {
    const nodes: Node[] = permutations.map((p, idx) => ({
      id: p.id,
      type: 'toolbarNode',
      position: { x: (idx % 3) * 240 + 100, y: Math.floor(idx / 3) * 140 + 100 },
      data: { label: p.id, position: p.position, align: p.align, alwaysVisible: true },
      measured: { width: 120, height: 50 },
    }));
    nodes.push({
      id: 'default-node',
      type: 'toolbarNode',
      position: { x: 100, y: 700 },
      data: { label: 'Default' },
      measured: { width: 120, height: 50 },
    });

    return render(
      <WasmFlow
        defaultNodes={nodes}
        defaultEdges={[]}
        nodeTypes={{ toolbarNode: ToolbarNode }}
      />,
    );
  }

  it('positions all 12 position x align permutations correctly', () => {
    const { container } = renderToolbarFixture();

    for (const p of permutations) {
      const toolbar = container.querySelector(`.wasm-flow__node-toolbar[data-id="${p.id}"]`);
      const node = container.querySelector(`.wasm-flow__node[data-id="${p.id}"]`);
      expect(toolbar, `toolbar for ${p.id}`).toBeTruthy();
      expect(node, `node for ${p.id}`).toBeTruthy();

      const toolbarBox = toolbar!.getBoundingClientRect();
      const nodeBox = node!.getBoundingClientRect();

      switch (p.position) {
        case Position.Top:
          expect(toolbarBox.y).toBeLessThan(nodeBox.y);
          break;
        case Position.Right:
          expect(toolbarBox.x).toBeGreaterThan(nodeBox.x);
          break;
        case Position.Bottom:
          expect(toolbarBox.y).toBeGreaterThan(nodeBox.y);
          break;
        case Position.Left:
          expect(toolbarBox.x).toBeLessThan(nodeBox.x);
          break;
      }

      const dimension = p.position === Position.Top || p.position === Position.Bottom ? 'x' : 'y';
      const extent =
        p.position === Position.Top || p.position === Position.Bottom ? 'width' : 'height';

      switch (p.align) {
        case 'start':
          expectToBeWithin(toolbarBox[dimension], nodeBox[dimension]);
          break;
        case 'center':
          expectToBeWithin(
            toolbarBox[dimension] + toolbarBox[extent] * 0.5,
            nodeBox[dimension] + nodeBox[extent] * 0.5,
          );
          break;
        case 'end':
          expectToBeWithin(
            toolbarBox[dimension] + toolbarBox[extent],
            nodeBox[dimension] + nodeBox[extent],
          );
          break;
      }
    }
  });

  it('hides default toolbar until node is selected', () => {
    const { container } = renderToolbarFixture();
    const node = container.querySelector('.wasm-flow__node[data-id="default-node"]')!;
    expect(container.querySelector('.wasm-flow__node-toolbar[data-id="default-node"]')).toBeNull();

    pointerClick(node);
    expect(container.querySelector('.wasm-flow__node-toolbar[data-id="default-node"]')).toBeTruthy();
  });
});

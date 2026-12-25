// @vitest-environment jsdom
import { useState } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useReactFlow, WasmFlow } from '../../index';
import { ensureWasmInit, installBrowserMocks, type BrowserMockHandle } from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks();
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

function IntersectionsProbeNode() {
  const { getIntersectingNodes, isNodeIntersecting, getInternalNode } = useReactFlow();
  const [intersecting, setIntersecting] = useState('');
  const [hiddenIntersects, setHiddenIntersects] = useState('');

  const check = () => {
    setIntersecting(
      getIntersectingNodes({ id: 'target' })
        .map((node) => node.id)
        .join(','),
    );

    const target = getInternalNode('target')!;
    const targetRect = {
      ...target.internals.positionAbsolute,
      width: target.measured.width ?? 0,
      height: target.measured.height ?? 0,
    };
    setHiddenIntersects(String(isNodeIntersecting({ id: 'hidden' }, targetRect)));
  };

  return (
    <div className="nodrag nopan">
      <button type="button" onClick={check}>
        Check intersections
      </button>
      <output data-testid="intersecting-nodes">{intersecting}</output>
      <output data-testid="hidden-intersects">{hiddenIntersects}</output>
    </div>
  );
}

describe('e2e parity: intersections', () => {
  it('does not report nodes without a size as intersecting', () => {
    render(
      <WasmFlow
        nodeTypes={{ intersectionsProbe: IntersectionsProbeNode }}
        defaultNodes={[
          {
            id: 'probe',
            type: 'intersectionsProbe',
            data: {},
            position: { x: 0, y: 0 },
            selectable: false,
            draggable: false,
          },
          { id: 'target', data: { label: 'target' }, position: { x: 0, y: 150 } },
          { id: 'overlapping', data: { label: 'overlapping' }, position: { x: 50, y: 170 } },
          { id: 'far', data: { label: 'far' }, position: { x: 600, y: 150 } },
          { id: 'hidden', data: { label: 'hidden' }, position: { x: 1000, y: 1000 }, hidden: true },
        ]}
        defaultEdges={[]}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Check intersections' }));
    expect(screen.getByTestId('intersecting-nodes').textContent).toBe('overlapping');
    expect(screen.getByTestId('hidden-intersects').textContent).toBe('false');
  });
});

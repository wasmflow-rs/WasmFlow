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

function IntersectionOriginNode() {
  const { getNode, getIntersectingNodes, isNodeIntersecting } = useReactFlow();
  const [result, setResult] = useState('');

  const checkIntersections = () => {
    const root = getNode('root')!;
    const area = { x: 55, y: 55, width: 5, height: 5 };

    setResult(
      JSON.stringify({
        rootObject: isNodeIntersecting(root, area),
        rootId: isNodeIntersecting({ id: root.id }, area),
        explicitTargets: getIntersectingNodes(area, true, [root]).map((node) => node.id),
        implicitTargets: getIntersectingNodes(area).map((node) => node.id),
        ownOrigin: isNodeIntersecting(getNode('own-origin')!, {
          x: 295,
          y: 295,
          width: 2,
          height: 2,
        }),
        child: isNodeIntersecting(getNode('child')!, { x: 426, y: 426, width: 5, height: 5 }),
      }),
    );
  };

  return (
    <div>
      <button type="button" className="nodrag" data-testid="check-intersections" onClick={checkIntersections}>
        Check intersections
      </button>
      <output data-testid="intersection-result">{result}</output>
    </div>
  );
}

const expectedResults = {
  rootObject: true,
  rootId: true,
  explicitTargets: ['root'],
  implicitTargets: ['root'],
  ownOrigin: false,
  child: true,
};

describe('e2e parity: intersection-origin', () => {
  for (const [name, expected] of Object.entries(expectedResults)) {
    it(name, () => {
      render(
        <WasmFlow
          fitView
          nodeOrigin={[0.5, 0.5]}
          nodeTypes={{ intersectionOrigin: IntersectionOriginNode }}
          defaultNodes={[
            {
              id: 'root',
              position: { x: 100, y: 100 },
              width: 100,
              height: 100,
              measured: { width: 100, height: 100 },
              data: { label: 'root' },
            },
            {
              id: 'own-origin',
              position: { x: 300, y: 300 },
              width: 100,
              height: 100,
              measured: { width: 100, height: 100 },
              origin: [0, 0],
              data: { label: 'own origin' },
            },
            {
              id: 'parent',
              position: { x: 500, y: 500 },
              width: 200,
              height: 200,
              measured: { width: 200, height: 200 },
              data: { label: 'parent' },
            },
            {
              id: 'child',
              parentId: 'parent',
              position: { x: 50, y: 50 },
              width: 50,
              height: 50,
              measured: { width: 50, height: 50 },
              data: { label: 'child' },
            },
            {
              id: 'probe',
              type: 'intersectionOrigin',
              position: { x: 0, y: 700 },
              width: 300,
              height: 60,
              measured: { width: 300, height: 60 },
              data: {},
            },
          ]}
          defaultEdges={[]}
        />,
      );

      fireEvent.click(screen.getByTestId('check-intersections'));
      const result = JSON.parse(screen.getByTestId('intersection-result').textContent!);
      expect(result[name]).toEqual(expected);
    });
  }
});

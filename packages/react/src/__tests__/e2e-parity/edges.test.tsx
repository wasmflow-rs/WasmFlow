// @vitest-environment jsdom
import { cleanup, fireEvent, render } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { MarkerType, WasmFlow, type Edge, type Node } from '../../index';
import {
  dispatchKeyDown,
  dispatchKeyUp,
  ensureWasmInit,
  installBrowserMocks,
  makeEdge,
  makeNode,
  pressKey,
  type BrowserMockHandle,
} from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks();
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

function renderEdgesFixture() {
  const nodes: Node[] = [
    makeNode('1', 0, 0),
    makeNode('2', 200, 0),
    makeNode('parent', 0, 150, { width: 300, height: 200, measured: { width: 300, height: 200 } }),
    makeNode('child-1', 20, 40, { parentId: 'parent' }),
    makeNode('child-2', 160, 40, { parentId: 'parent' }),
  ];
  const edges: Edge[] = [
    makeEdge('edge-with-class', '1', '2', { className: 'edge-class-test' }),
    makeEdge('edge-with-style', '1', '2', { style: { stroke: 'rgb(255, 0, 0)' } }),
    makeEdge('hidden-edge', '1', '2', { hidden: true }),
    makeEdge('animated-edge', '1', '2', { animated: true }),
    makeEdge('not-selectable-edge', '1', '2', { selectable: false }),
    makeEdge('not-deletable', '1', '2', { deletable: false }),
    makeEdge('z-index', '1', '2', { zIndex: 3141592 }),
    makeEdge('aria-label', '1', '2', { ariaLabel: 'aria-label-test' }),
    makeEdge('interaction-width', '1', '2', { interactionWidth: 50 }),
    makeEdge('markers', '1', '2', {
      markerStart: { type: MarkerType.ArrowClosed },
      markerEnd: { type: MarkerType.Arrow },
    }),
    makeEdge('subflow-edge', '1', 'child-1'),
    makeEdge('subflow-edge-2', 'child-1', 'child-2'),
  ];

  return render(
    <WasmFlow
      id="1"
      defaultNodes={nodes}
      defaultEdges={edges}
      multiSelectionKeyCode="s"
      deleteKeyCode="d"
    />,
  );
}

describe('e2e parity: edges', () => {
  describe('selection', () => {
    it('selects an edge by click', () => {
      const { container } = renderEdgesFixture();
      const edge = container.querySelector('[data-id="edge-with-class"]')!;
      expect(edge).toBeTruthy();
      fireEvent.click(edge);
      expect(edge.getAttribute('class')).toMatch(/\bselected\b/);
    });

    it('selects multiple edges with multi-selection key', () => {
      const { container } = renderEdgesFixture();
      const edge1 = container.querySelector('[data-id="edge-with-class"]')!;
      const edge2 = container.querySelector('[data-id="edge-with-style"]')!;

      fireEvent.click(edge1);
      expect(edge1.getAttribute('class')).toMatch(/\bselected\b/);

      dispatchKeyDown(window, 's', 'KeyS');
      fireEvent.click(edge2);
      dispatchKeyUp(window, 's', 'KeyS');

      expect(edge2.getAttribute('class')).toMatch(/\bselected\b/);
      expect(edge1.getAttribute('class')).toMatch(/\bselected\b/);
    });
  });

  describe('properties', () => {
    it('applies custom className', () => {
      const { container } = renderEdgesFixture();
      expect(container.querySelector('[data-id="edge-with-class"]')?.getAttribute('class')).toContain(
        'edge-class-test',
      );
    });

    it('applies inline style stroke', () => {
      const { container } = renderEdgesFixture();
      const path = container.querySelector(
        '[data-id="edge-with-style"] .wasm-flow__edge-path',
      ) as SVGPathElement;
      expect(path.style.stroke).toBe('rgb(255, 0, 0)');
    });

    it('hides edge when hidden=true', () => {
      const { container } = renderEdgesFixture();
      expect(container.querySelector('[data-id="hidden-edge"]')).toBeNull();
    });

    it('adds animated class when animated=true', () => {
      const { container } = renderEdgesFixture();
      expect(container.querySelector('[data-id="animated-edge"]')?.getAttribute('class')).toMatch(
        /\banimated\b/,
      );
    });

    it('prevents selecting edge when selectable=false', () => {
      const { container } = renderEdgesFixture();
      const edge = container.querySelector('[data-id="not-selectable-edge"]')!;
      fireEvent.click(edge);
      expect(edge.getAttribute('class')).not.toMatch(/\bselected\b/);
    });

    it('deletes selected edge with deleteKeyCode', () => {
      const { container } = renderEdgesFixture();
      const edge = container.querySelector('[data-id="edge-with-class"]')!;
      fireEvent.click(edge);
      expect(edge.getAttribute('class')).toMatch(/\bselected\b/);
      pressKey(window, 'd', 'KeyD');
      expect(container.querySelector('[data-id="edge-with-class"]')).toBeNull();
    });

    it('prevents deleting edge when deletable=false', () => {
      const { container } = renderEdgesFixture();
      const edge = container.querySelector('[data-id="not-deletable"]')!;
      fireEvent.click(edge);
      expect(edge.getAttribute('class')).toMatch(/\bselected\b/);
      pressKey(window, 'd', 'KeyD');
      expect(container.querySelector('[data-id="not-deletable"]')).toBeTruthy();
    });

    it('applies zIndex on edge svg wrapper', () => {
      const { container } = renderEdgesFixture();
      const svg = container.querySelector('[data-id="z-index"]')?.closest('svg') as SVGElement;
      expect(svg.style.zIndex).toBe('3141592');
    });

    it('applies aria-label attribute', () => {
      const { container } = renderEdgesFixture();
      expect(container.querySelector('[data-id="aria-label"]')?.getAttribute('aria-label')).toBe(
        'aria-label-test',
      );
    });

    it('renders interaction path with interactionWidth', () => {
      const { container } = renderEdgesFixture();
      const interaction = container.querySelector(
        '[data-id="interaction-width"] .wasm-flow__edge-interaction',
      );
      expect(interaction?.getAttribute('stroke-width')).toBe('50');
    });

    it('sets marker-start and marker-end urls', () => {
      const { container } = renderEdgesFixture();
      const path = container.querySelector('[data-id="markers"] .wasm-flow__edge-path')!;
      expect(path.getAttribute('marker-start')).toBe("url('#1__type=arrowclosed')");
      expect(path.getAttribute('marker-end')).toBe("url('#1__type=arrow')");
    });

    it('gives normal edge default z-index 0', () => {
      const { container } = renderEdgesFixture();
      const svg = container
        .querySelector('[data-id="edge-with-class"]')
        ?.closest('svg') as SVGElement;
      expect(svg.style.zIndex).toBe('0');
    });

    it('elevates subflow normal->child edge z-index to 1', () => {
      const { container } = renderEdgesFixture();
      const svg = container
        .querySelector('[data-id="subflow-edge"]')
        ?.closest('svg') as SVGElement;
      expect(svg.style.zIndex).toBe('1');
    });

    it('elevates subflow child->child edge z-index to 1', () => {
      const { container } = renderEdgesFixture();
      const svg = container
        .querySelector('[data-id="subflow-edge-2"]')
        ?.closest('svg') as SVGElement;
      expect(svg.style.zIndex).toBe('1');
    });
  });

  describe('elevateEdgesOnSelect', () => {
    it('gives selected edge elevated z-index above non-selected overlapping edge', () => {
      const { container } = render(
        <WasmFlow
          defaultNodes={[makeNode('1', 0, 0), makeNode('2', 200, 0)]}
          defaultEdges={[makeEdge('reconnect-1', '1', '2'), makeEdge('reconnect-2', '1', '2')]}
          elevateEdgesOnSelect
          onReconnect={() => {}}
        />,
      );

      const edge1 = container.querySelector('[data-id="reconnect-1"]')!;
      fireEvent.click(edge1);
      expect(edge1.getAttribute('class')).toMatch(/\bselected\b/);

      const svg1 = container.querySelector('[data-id="reconnect-1"]')?.closest('svg') as SVGElement;
      const svg2 = container.querySelector('[data-id="reconnect-2"]')?.closest('svg') as SVGElement;
      const z1 = parseInt(svg1.style.zIndex || '0', 10);
      const z2 = parseInt(svg2.style.zIndex || '0', 10);
      expect(z1).toBe(1000);
      expect(z2).toBe(0);
      expect(z1).toBeGreaterThan(z2);
    });
  });
});

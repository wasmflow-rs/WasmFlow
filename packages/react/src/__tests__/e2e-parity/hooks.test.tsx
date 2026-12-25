// @vitest-environment jsdom
import { useRef } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  useEdges,
  useNodes,
  useNodesInitialized,
  useOnViewportChange,
  useViewport,
  useWasmFlow,
  WasmFlow,
  type Viewport,
} from '../../index';
import {
  dispatchWheel,
  ensureWasmInit,
  getCenter,
  installBrowserMocks,
  makeEdge,
  makeNode,
  pointerDrag,
  waitMs,
  type BrowserMockHandle,
} from './helpers';

let mocks: BrowserMockHandle;
beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks({ paneWidth: 1000, paneHeight: 700 });
});
afterEach(() => {
  cleanup();
  mocks.restore();
});

const fmtVp = (vp: Viewport) => `${vp.x},${vp.y},${vp.zoom}`;

function renderHooksFixture() {
  const initHistory: boolean[] = [];
  const vpEvents: string[] = [];
  let vpChanges = 0;

  function Probe() {
    const rf = useWasmFlow();
    const nodes = useNodes();
    const edges = useEdges();
    const initialized = useNodesInitialized();
    const viewport = useViewport();
    const lastInitRef = useRef<boolean | null>(null);
    if (lastInitRef.current !== initialized) {
      lastInitRef.current = initialized;
      initHistory.push(initialized);
    }

    useOnViewportChange({
      onStart: (vp) => vpEvents.push(`start:${fmtVp(vp)}`),
      onChange: () => {
        vpChanges += 1;
      },
      onEnd: (vp) => vpEvents.push(`end:${fmtVp(vp)}`),
    });

    return (
      <>
        <div data-testid="hook-nodes">
          {nodes
            .map(
              (n) =>
                `${n.id}@${n.position.x},${n.position.y}:${n.measured?.width ? 'measured' : 'unmeasured'}`,
            )
            .join(';')}
        </div>
        <div data-testid="hook-edges">{edges.map((e) => e.id).join(',')}</div>
        <div data-testid="hook-nodes-initialized">{initHistory.join(',')}</div>
        <div data-testid="hook-viewport">{fmtVp(viewport)}</div>
        <div data-testid="hook-viewport-events">{vpEvents.join(';')}</div>
        <div data-testid="hook-viewport-changes">{vpChanges}</div>
        <button
          type="button"
          onClick={() =>
            rf.addNodes({
              id: 'c',
              position: { x: 500, y: 200 },
              data: { label: 'C' },
            })
          }
        >
          Add node
        </button>
        <button type="button" onClick={() => void rf.deleteElements({ edges: [{ id: 'ab' }] })}>
          Delete edge
        </button>
      </>
    );
  }

  return render(
    <WasmFlow
      defaultNodes={[
        { id: 'a', position: { x: 100, y: 300 }, data: { label: 'A' } },
        { id: 'b', position: { x: 300, y: 300 }, data: { label: 'B' } },
      ]}
      defaultEdges={[makeEdge('ab', 'a', 'b')]}
    >
      <Probe />
    </WasmFlow>,
  );
}

describe('e2e parity: hooks', () => {
  it('useNodes returns measured nodes, updates on drag, and updates on add', () => {
    const { container } = renderHooksFixture();
    expect(screen.getByTestId('hook-nodes').textContent).toBe(
      'a@100,300:measured;b@300,300:measured',
    );

    const nodeA = container.querySelector('.wasm-flow__node[data-id="a"]')!;
    pointerDrag(nodeA, getCenter(nodeA), { x: 100, y: 50 }, { steps: 5 });
    expect(screen.getByTestId('hook-nodes').textContent).toBe(
      'a@200,350:measured;b@300,300:measured',
    );

    fireEvent.click(screen.getByRole('button', { name: 'Add node' }));
    expect(screen.getByTestId('hook-nodes').textContent).toBe(
      'a@200,350:measured;b@300,300:measured;c@500,200:measured',
    );
  });

  it('useEdges returns edges and updates on delete', async () => {
    renderHooksFixture();
    expect(screen.getByTestId('hook-edges').textContent).toBe('ab');
    fireEvent.click(screen.getByRole('button', { name: 'Delete edge' }));
    await waitMs(20);
    expect(screen.getByTestId('hook-edges').textContent).toBe('');
  });

  it('useNodesInitialized transitions false -> true and stays true after adding a node', () => {
    renderHooksFixture();
    expect(screen.getByTestId('hook-nodes-initialized').textContent).toBe('false,true');
    fireEvent.click(screen.getByRole('button', { name: 'Add node' }));
    expect(screen.getByTestId('hook-nodes').textContent).toContain('c@500,200:measured');
    expect(screen.getByTestId('hook-nodes-initialized').textContent).toMatch(/true$/);
  });

  it('useViewport returns default and updates on pane drag and wheel zoom', () => {
    const { container } = renderHooksFixture();
    const pane = container.querySelector('.wasm-flow__pane')!;
    expect(screen.getByTestId('hook-viewport').textContent).toBe('0,0,1');

    pointerDrag(pane, { x: 700, y: 500 }, { x: 100, y: 50 }, { steps: 5 });
    expect(screen.getByTestId('hook-viewport').textContent).toBe('100,50,1');

    dispatchWheel(pane, { deltaY: -100, clientX: 700, clientY: 500 });
    const zoom = Number(screen.getByTestId('hook-viewport').textContent!.split(',')[2]);
    expect(zoom).toBeGreaterThan(1);
  });

  it('fires viewport change start/change/end on pane drag and wheel zoom', async () => {
    const { container } = renderHooksFixture();
    const pane = container.querySelector('.wasm-flow__pane')!;

    pointerDrag(pane, { x: 700, y: 500 }, { x: 100, y: 50 }, { steps: 5 });
    expect(screen.getByTestId('hook-viewport-events').textContent).toBe(
      'start:0,0,1;end:100,50,1',
    );
    expect(Number(screen.getByTestId('hook-viewport-changes').textContent)).toBeGreaterThan(0);

    dispatchWheel(pane, { deltaY: -100, clientX: 700, clientY: 500 });
    await waitMs(400);
    const eventsText = screen.getByTestId('hook-viewport-events').textContent!;
    expect(eventsText).toMatch(/start:100,50,1;end:[\d.-]+,[\d.-]+,[\d.]+$/);
    const zoom = Number(eventsText.split(',').at(-1));
    expect(zoom).toBeGreaterThan(1);
  });
});

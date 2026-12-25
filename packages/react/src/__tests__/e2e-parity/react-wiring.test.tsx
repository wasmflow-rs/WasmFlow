// @vitest-environment jsdom
import { useEffect, useLayoutEffect, useState } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getStraightPath,
  ReactFlow,
  ReactFlowProvider,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  useReactFlowStoreApi,
  type Edge,
  type EdgeProps,
  type Node,
  type NodeChange,
} from '../../index';
import {
  ensureWasmInit,
  flushFrames,
  getCenter,
  installBrowserMocks,
  makeEdge,
  makeNode,
  pointerClick,
  pointerDrag,
  pressKey,
  waitMs,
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

describe('e2e parity: react-wiring', () => {
  describe('Store availability after a <ReactFlow> key remount', () => {
    for (const { name, useLayout, useDefault } of [
      { name: 'useEffect with nodes', useLayout: false, useDefault: false },
      { name: 'useLayoutEffect with nodes', useLayout: true, useDefault: false },
      { name: 'useEffect with defaultNodes', useLayout: false, useDefault: true },
    ]) {
      it(`custom nodes see a populated store in ${name}`, () => {
        const storeChecks: Array<{ nodes: number; nodeLookup: number }> = [];

        const ProbeNode = () => {
          const store = useReactFlowStoreApi();
          const record = () => {
            const s = store.nodesStore.getState();
            storeChecks.push({ nodes: s.nodes.length, nodeLookup: s.nodeLookup.size });
          };
          useEffect(() => {
            if (!useLayout) record();
          }, []);
          useLayoutEffect(() => {
            if (useLayout) record();
          }, []);
          return <span>Probe</span>;
        };

        const nodeTypes = { probe: ProbeNode };
        const initialNodes: Node[] = [
          makeNode('1', 0, 0, { type: 'probe' }),
          makeNode('2', 150, 0),
        ];

        function App() {
          const [remountKey, setRemountKey] = useState(0);
          return (
            <ReactFlowProvider>
              <button type="button" onClick={() => setRemountKey((k) => k + 1)}>
                Remount
              </button>
              <ReactFlow
                key={remountKey}
                nodeTypes={nodeTypes}
                {...(useDefault ? { defaultNodes: initialNodes } : { nodes: initialNodes })}
                edges={[]}
              />
            </ReactFlowProvider>
          );
        }

        render(<App />);
        expect(storeChecks.length).toBeGreaterThan(0);
        expect(storeChecks).toContainEqual({ nodes: 2, nodeLookup: 2 });

        storeChecks.length = 0;
        fireEvent.click(screen.getByRole('button', { name: 'Remount' }));
        expect(storeChecks.length).toBeGreaterThan(0);
        for (const check of storeChecks) {
          expect(check).toEqual({ nodes: 2, nodeLookup: 2 });
        }
      });
    }
  });

  describe('Multiple instances', () => {
    it('each provider renders its own edge labels', () => {
      const LabeledEdge = (props: EdgeProps) => {
        const [path] = getStraightPath(props);
        return (
          <>
            <BaseEdge id={props.id} path={path} />
            <EdgeLabelRenderer>
              <div className="label">{String(props.data?.text ?? '')}</div>
            </EdgeLabelRenderer>
          </>
        );
      };
      const edgeTypes = { labeled: LabeledEdge };

      const { container } = render(
        <div>
          <ReactFlowProvider>
            <ReactFlow
              nodes={[makeNode('a1', 0, 0), makeNode('a2', 200, 0)]}
              edges={[makeEdge('ea', 'a1', 'a2', { type: 'labeled', data: { text: 'flow-a-edge' } })]}
              edgeTypes={edgeTypes}
            />
          </ReactFlowProvider>
          <ReactFlowProvider>
            <ReactFlow
              nodes={[makeNode('b1', 0, 0), makeNode('b2', 200, 0)]}
              edges={[makeEdge('eb', 'b1', 'b2', { type: 'labeled', data: { text: 'flow-b-edge' } })]}
              edgeTypes={edgeTypes}
            />
          </ReactFlowProvider>
        </div>,
      );

      const renderers = container.querySelectorAll('.wasm-flow__edgelabel-renderer');
      expect(renderers).toHaveLength(2);
      expect(renderers[0].querySelector('.label')?.textContent).toBe('flow-a-edge');
      expect(renderers[1].querySelector('.label')?.textContent).toBe('flow-b-edge');
    });
  });

  describe('onNodesChange', () => {
    function renderChangeFixture() {
      const recorded: NodeChange[][] = [];

      function ResizeButton() {
        const { updateNode } = useReactFlow();
        return (
          <button
            type="button"
            onClick={() => updateNode('1', { style: { width: 200, height: 100 } })}
          >
            Resize node
          </button>
        );
      }

      function App() {
        const [nodes, , onNodesChange] = useNodesState<Node>([
          { id: '1', position: { x: 0, y: 0 }, data: { label: '1' }, style: { width: 100, height: 40 } },
          { id: '2', position: { x: 200, y: 0 }, data: { label: '2' }, style: { width: 80, height: 50 } },
        ]);
        const handleChange = (changes: NodeChange[]) => {
          recorded.push(changes);
          onNodesChange(changes);
        };
        return (
          <ReactFlow nodes={nodes} edges={[]} onNodesChange={handleChange}>
            <ResizeButton />
          </ReactFlow>
        );
      }

      const view = render(<App />);
      return { ...view, recorded };
    }

    it('receives the initial dimensions change', () => {
      const { recorded } = renderChangeFixture();
      expect(recorded).toEqual([
        [
          { id: '1', type: 'dimensions', dimensions: { width: 100, height: 40 } },
          { id: '2', type: 'dimensions', dimensions: { width: 80, height: 50 } },
        ],
      ]);
    });

    it('receives a replace and a dimensions change when a node gets updated', async () => {
      const { recorded } = renderChangeFixture();
      expect(recorded.length).toBe(1);
      fireEvent.click(screen.getByRole('button', { name: 'Resize node' }));
      act(() => {
        for (const ro of mocks.getResizeObservers()) {
          ro.trigger();
        }
      });
      await flushFrames(2, 20);

      expect(recorded).toHaveLength(3);
      const [, replaceChanges, dimensionChanges] = recorded;
      expect(replaceChanges).toMatchObject([
        { id: '1', type: 'replace', item: { style: { width: 200, height: 100 } } },
      ]);
      expect(dimensionChanges).toEqual([
        { id: '1', type: 'dimensions', dimensions: { width: 200, height: 100 } },
      ]);
    });

    it('receives select changes', () => {
      const { container, recorded } = renderChangeFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="1"]')!;
      pointerClick(node);
      expect(recorded.flat()).toContainEqual({ id: '1', type: 'select', selected: true });

      const pane = container.querySelector('.wasm-flow__pane')!;
      fireEvent.click(pane, { clientX: 700, clientY: 500 });
      expect(recorded.flat()).toContainEqual({ id: '1', type: 'select', selected: false });
    });

    it('receives position changes', () => {
      const { container, recorded } = renderChangeFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="1"]')!;
      pointerDrag(node, getCenter(node), { x: 200, y: 25 }, { steps: 5 });

      expect(recorded.flat()).toContainEqual(
        expect.objectContaining({
          id: '1',
          type: 'position',
          dragging: false,
          position: { x: 200, y: 25 },
        }),
      );
    });

    it('receives a remove change', async () => {
      const { container, recorded } = renderChangeFixture();
      const node = container.querySelector('.wasm-flow__node[data-id="1"]')!;
      pointerClick(node);
      pressKey(window, 'Backspace', 'Backspace');
      await waitMs(20);
      expect(recorded.flat()).toContainEqual({ id: '1', type: 'remove' });
    });
  });

  describe('useNodesInitialized', () => {
    function InitProbe({ history }: { history: boolean[] }) {
      const init = useNodesInitialized();
      if (history[history.length - 1] !== init) {
        history.push(init);
      }
      return <output data-testid="nodes-initialized">{history.join(',')}</output>;
    }

    it('switches to true with controlled nodes', () => {
      const history: boolean[] = [];
      function App() {
        const [nodes, , onNodesChange] = useNodesState<Node>([
          { id: '1', position: { x: 0, y: 0 }, data: { label: '1' } },
        ]);
        return (
          <ReactFlow nodes={nodes} edges={[]} onNodesChange={onNodesChange}>
            <InitProbe history={history} />
          </ReactFlow>
        );
      }
      render(<App />);
      expect(screen.getByTestId('nodes-initialized').textContent).toBe('false,true');
    });

    it('switches to true with default nodes', () => {
      const history: boolean[] = [];
      render(
        <ReactFlow
          defaultNodes={[{ id: '1', position: { x: 0, y: 0 }, data: { label: '1' } }]}
          defaultEdges={[]}
        >
          <InitProbe history={history} />
        </ReactFlow>,
      );
      expect(screen.getByTestId('nodes-initialized').textContent).toBe('false,true');
    });

    it('stays false with empty nodes', () => {
      const history: boolean[] = [];
      render(
        <ReactFlow nodes={[]} edges={[]}>
          <InitProbe history={history} />
        </ReactFlow>,
      );
      expect(screen.getByTestId('nodes-initialized').textContent).toBe('false');
    });

    it('stays false with controlled nodes without onNodesChange handler', () => {
      const history: boolean[] = [];
      render(
        <ReactFlow nodes={[{ id: '1', position: { x: 0, y: 0 }, data: { label: '1' } }]} edges={[]}>
          <InitProbe history={history} />
        </ReactFlow>,
      );
      expect(screen.getByTestId('nodes-initialized').textContent).toBe('false');
    });
  });

  describe('Controlled nodes without a change handler', () => {
    function renderControlledWithoutHandler() {
      const nodes: Node[] = [
        makeNode('a', 50, 50),
        makeNode('unknown', 250, 50, { type: 'unknown' }),
      ];
      const edges: Edge[] = [makeEdge('a-unknown', 'a', 'unknown', { type: 'unknown' })];
      return render(<ReactFlow nodes={nodes} edges={edges} />);
    }

    it('does not drag a node', () => {
      const { container } = renderControlledWithoutHandler();
      const node = container.querySelector('.wasm-flow__node[data-id="a"]') as HTMLElement;
      const before = node.style.transform;
      pointerDrag(node, getCenter(node), { x: 200, y: 25 }, { steps: 5 });
      expect(node.style.transform).toBe(before);
    });

    it('falls back to the default node and edge type for unknown types', () => {
      const { container } = renderControlledWithoutHandler();
      expect(container.querySelector('.wasm-flow__node[data-id="unknown"]')?.className).toContain(
        'wasm-flow__node-default',
      );
      expect(
        container.querySelector('.wasm-flow__edge[data-id="a-unknown"]')?.getAttribute('class'),
      ).toContain('wasm-flow__edge-default');
      expect(
        container.querySelectorAll('.wasm-flow__node-unknown, .wasm-flow__edge-unknown'),
      ).toHaveLength(0);
    });
  });
});

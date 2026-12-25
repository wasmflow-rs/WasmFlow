// @vitest-environment jsdom
import { useState } from 'react';
import { act, cleanup, fireEvent, render } from '@testing-library/react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { WasmFlow } from '../../index';
import {
  dispatchPointer,
  ensureWasmInit,
  installBrowserMocks,
  makeNode,
  pointerClick,
  type BrowserMockHandle,
} from './helpers';

let mocks: BrowserMockHandle;
let host: HTMLDivElement | null = null;
let shadowRoot: ShadowRoot | null = null;
let reactRoot: Root | null = null;

beforeAll(ensureWasmInit);
beforeEach(() => {
  mocks = installBrowserMocks();
  host = document.createElement('div');
  document.body.appendChild(host);
  shadowRoot = host.attachShadow({ mode: 'open' });
  const mount = document.createElement('div');
  mount.style.width = '800px';
  mount.style.height = '600px';
  shadowRoot.appendChild(mount);
  reactRoot = createRoot(mount);

  function ShadowApp() {
    const [lastClick, setLastClick] = useState('No clicks');
    return (
      <>
        <div data-testid="last-click">{lastClick}</div>
        <WasmFlow
          defaultNodes={[makeNode('a', 100, 100, { data: { label: 'Node A' } })]}
          defaultEdges={[]}
          nodeDragThreshold={20}
          onNodeClick={(_e, n) => setLastClick(`Node ${n.id}`)}
        />
      </>
    );
  }

  act(() => {
    reactRoot!.render(<ShadowApp />);
  });
});

afterEach(() => {
  if (reactRoot) {
    act(() => reactRoot!.unmount());
    reactRoot = null;
  }
  if (host) {
    host.remove();
    host = null;
  }
  shadowRoot = null;
  cleanup();
  mocks.restore();
  void render;
});

describe('e2e parity: shadow-dom', () => {
  it('selects a node and calls onNodeClick inside Shadow DOM', () => {
    const node = shadowRoot!.querySelector('.wasm-flow__node')!;
    pointerClick(node);

    expect(shadowRoot!.querySelector('[data-testid="last-click"]')?.textContent).toBe('Node a');
    expect(node.className).toMatch(/\bselected\b/);
  });

  it('still suppresses a click when the mouse is released outside the node inside Shadow DOM', () => {
    const node = shadowRoot!.querySelector('.wasm-flow__node')!;
    const pane = shadowRoot!.querySelector('.wasm-flow__pane')!;
    const box = node.getBoundingClientRect();
    const right = box.x + box.width;
    const y = box.y + box.height / 2;

    act(() => {
      dispatchPointer(node, 'pointerdown', { clientX: right - 2, clientY: y, buttons: 1 });
      dispatchPointer(shadowRoot!, 'pointermove', { clientX: right + 6, clientY: y, buttons: 1 });
      dispatchPointer(pane, 'pointerup', { clientX: right + 6, clientY: y, buttons: 0 });
      fireEvent.click(node, { clientX: right + 6, clientY: y });
    });

    expect(shadowRoot!.querySelector('[data-testid="last-click"]')?.textContent).toBe('No clicks');
    expect(node.className).not.toMatch(/\bselected\b/);
  });
});

// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { WasmFlow } from '../../index';
import { ensureWasmInit, makeNode } from './helpers';

beforeAll(ensureWasmInit);
afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('data-theme');
});

describe('e2e parity: props (colorMode & forceColorMode)', () => {
  it('renders without forced data-theme on the flow wrapper', () => {
    const { container } = render(<WasmFlow defaultNodes={[makeNode('1')]} defaultEdges={[]} />);
    const flow = container.querySelector('.wasm-flow')!;
    expect(flow.getAttribute('data-theme')).toBeNull();
  });

  it('respects colorMode="dark" via dark class on the flow wrapper', () => {
    const { container } = render(
      <WasmFlow defaultNodes={[makeNode('1')]} defaultEdges={[]} colorMode="dark" />,
    );
    const flow = container.querySelector('.wasm-flow')!;
    expect(flow.className).toMatch(/\bdark\b/);
  });

  it('forceColorMode overrides colorMode', () => {
    const { container, rerender } = render(
      <WasmFlow
        defaultNodes={[makeNode('1')]}
        defaultEdges={[]}
        colorMode="light"
        forceColorMode="dark"
      />,
    );
    const flow = container.querySelector('.wasm-flow')!;
    expect(flow.className).toMatch(/\bdark\b/);

    rerender(
      <WasmFlow
        defaultNodes={[makeNode('1')]}
        defaultEdges={[]}
        colorMode="dark"
        forceColorMode="light"
      />,
    );
    expect(flow.className).toMatch(/\blight\b/);
    expect(flow.className).not.toMatch(/\bdark\b/);
  });

  it('reflects html data-theme="dark" when colorMode is not forced', () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const { container } = render(<WasmFlow defaultNodes={[makeNode('1')]} defaultEdges={[]} />);
    const flow = container.querySelector('.wasm-flow')!;
    expect(flow.className).toMatch(/\bdark\b/);
  });
});

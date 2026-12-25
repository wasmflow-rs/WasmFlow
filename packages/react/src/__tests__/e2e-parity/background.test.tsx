// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { Background, BackgroundVariant, WasmFlow } from '../../index';
import { ensureWasmInit } from './helpers';

beforeAll(ensureWasmInit);
afterEach(cleanup);

describe('e2e parity: background', () => {
  it('centers the dot pattern with default gap and no offset (zoom 1, pan 0,0)', () => {
    const { container } = render(
      <WasmFlow nodes={[]} edges={[]}>
        <Background id="a0" variant={BackgroundVariant.Dots} />
      </WasmFlow>,
    );

    const pattern = container.querySelector('.wasm-flow__background pattern')!;
    expect(pattern).toBeTruthy();
    expect(pattern.getAttribute('patternTransform')).toBe('translate(-10,-10)');
  });

  it('applies both the offset and the half-cell centering for a non-zero offset', () => {
    const { container } = render(
      <WasmFlow nodes={[]} edges={[]}>
        <Background id="d1" variant={BackgroundVariant.Lines} gap={100} offset={2} />
      </WasmFlow>,
    );

    const pattern = container.querySelector('.wasm-flow__background pattern')!;
    expect(pattern).toBeTruthy();
    expect(pattern.getAttribute('patternTransform')).toBe('translate(-52,-52)');
  });

  it('creates a valid pattern transform with a negative offset', () => {
    const { container } = render(
      <WasmFlow nodes={[]} edges={[]}>
        <Background gap={20} offset={-25} />
      </WasmFlow>,
    );

    const pattern = container.querySelector('.wasm-flow__background pattern')!;
    expect(pattern).toBeTruthy();
    // gap=20, offset=-25 at zoom 1: -(offset + half the gap) = -(-25 + 10) = 15
    expect(pattern.getAttribute('patternTransform')).toBe('translate(15,15)');
  });
});

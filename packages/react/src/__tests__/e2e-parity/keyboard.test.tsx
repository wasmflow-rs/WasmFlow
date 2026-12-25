// @vitest-environment jsdom
import { useEffect, useState } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { useKeyPress, WasmFlow } from '../../index';
import {
  dispatchKeyDown,
  dispatchKeyUp,
  dispatchPointer,
  dispatchWheel,
  ensureWasmInit,
  installBrowserMocks,
  makeEdge,
  makeNode,
  parseTransform,
  pointerClick,
  pointerDrag,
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

function UseKeyPressProbe() {
  const shiftPressed = useKeyPress('Shift');
  const spacePressed = useKeyPress(' ');
  const shiftOrSpacePressed = useKeyPress(['Shift', 'Space']);
  const comboPressed = useKeyPress(['Shift+Z', 'Control+z']);
  const threeKeysPressed = useKeyPress('Control+Shift+Z');
  const [comboCount, setComboCount] = useState(0);

  useEffect(() => {
    if (comboPressed) {
      setComboCount((count) => count + 1);
    }
  }, [comboPressed]);

  return (
    <div>
      <div data-testid="shift-pressed">{String(shiftPressed)}</div>
      <div data-testid="space-pressed">{String(spacePressed)}</div>
      <div data-testid="shift-or-space-pressed">{String(shiftOrSpacePressed)}</div>
      <div data-testid="combo-pressed">{String(comboPressed)}</div>
      <div data-testid="three-keys-pressed">{String(threeKeysPressed)}</div>
      <div data-testid="combo-count">{String(comboCount)}</div>
    </div>
  );
}

describe('e2e parity: keyboard', () => {
  describe('lost keyup', () => {
    function renderKeyboardFlow() {
      return render(
        <WasmFlow
          defaultNodes={[makeNode('a', 100, 100), makeNode('b', 300, 100)]}
          defaultEdges={[makeEdge('ab', 'a', 'b')]}
          selectionKeyCode="Shift"
          zoomOnScroll={false}
          zoomActivationKeyCode="Meta"
          multiSelectionKeyCode="Alt"
        />,
      );
    }

    it('the first drag after a lost keyup pans instead of selecting', () => {
      const { container } = renderKeyboardFlow();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      dispatchKeyDown(document, 'Shift', 'ShiftLeft', { shiftKey: true });
      expect(pane.className).toMatch(/\bselection\b/);

      // the pointerdown that releases the key is the same one that starts the drag (no shiftKey modifier)
      const before = parseTransform(viewport);
      pointerDrag(pane, { x: 600, y: 450 }, { x: -50, y: -50 }, { steps: 4, release: false });
      expect(container.querySelector('.wasm-flow__selection')).toBeNull();
      expect(parseTransform(viewport).translateX).not.toBe(before.translateX);
      dispatchPointer(document, 'pointerup', { clientX: 550, clientY: 400, buttons: 0 });
    });

    it('a wheel event releases the zoom activation key', () => {
      const { container } = renderKeyboardFlow();
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      dispatchKeyDown(document, 'Meta', 'MetaLeft', { metaKey: true });
      const before = parseTransform(viewport);

      // wheel without metaKey should release the stuck zoomActivationKeyCode
      dispatchWheel(pane, { deltaY: 100, clientX: 400, clientY: 300 });
      dispatchWheel(pane, { deltaY: 100, clientX: 400, clientY: 300 });

      expect(parseTransform(viewport).scale).toBe(before.scale);
    });

    it('a click releases the multi selection key', () => {
      const { container } = renderKeyboardFlow();
      const nodeA = container.querySelector('.wasm-flow__node[data-id="a"]')!;
      const nodeB = container.querySelector('.wasm-flow__node[data-id="b"]')!;

      dispatchKeyDown(document, 'Alt', 'AltLeft', { altKey: true });

      pointerClick(nodeA);
      expect(nodeA.className).toMatch(/\bselected\b/);

      pointerClick(nodeB);
      expect(nodeB.className).toMatch(/\bselected\b/);
      expect(nodeA.className).not.toMatch(/\bselected\b/);
    });
  });

  describe('lost keyup of the pan activation key', () => {
    it('a key press releases the pan activation key', () => {
      const { container } = render(
        <WasmFlow
          defaultNodes={[makeNode('a', 100, 100), makeNode('b', 300, 100)]}
          defaultEdges={[makeEdge('first-edge', 'a', 'b')]}
          panOnDrag={false}
          panActivationKeyCode="Control"
        />,
      );
      const pane = container.querySelector('.wasm-flow__pane')!;
      const viewport = container.querySelector('.wasm-flow__viewport')!;

      dispatchKeyDown(document, 'Control', 'ControlLeft', { ctrlKey: true });
      pressKey(document, 'a', 'KeyA');

      const before = parseTransform(viewport);
      pointerDrag(pane, { x: 600, y: 450 }, { x: -50, y: -50 }, { steps: 4 });
      expect(parseTransform(viewport)).toEqual(before);
    });
  });

  describe('useKeyPress', () => {
    it('a combination triggers again while the modifier stays pressed', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      expect(screen.getByTestId('shift-pressed').textContent).toBe('true');

      pressKey(window, 'Z', 'KeyZ', { shiftKey: true });
      expect(screen.getByTestId('combo-count').textContent).toBe('1');
      pressKey(window, 'Z', 'KeyZ', { shiftKey: true });
      expect(screen.getByTestId('combo-count').textContent).toBe('2');

      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
      expect(screen.getByTestId('shift-pressed').textContent).toBe('false');
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');
    });

    it('a combination triggers again after pressing the modifier again while the key is held', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      dispatchKeyDown(window, 'Z', 'KeyZ', { shiftKey: true });
      expect(screen.getByTestId('combo-count').textContent).toBe('1');

      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');

      dispatchKeyDown(window, 'z', 'KeyZ');
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      dispatchKeyDown(window, 'Z', 'KeyZ', { shiftKey: true });
      expect(screen.getByTestId('combo-count').textContent).toBe('2');

      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
      dispatchKeyUp(window, 'z', 'KeyZ');
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');
    });

    it('a combination triggers again when the keyup of the key got lost', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Control', 'ControlLeft', { ctrlKey: true });
      dispatchKeyDown(window, 'z', 'KeyZ', { ctrlKey: true });
      expect(screen.getByTestId('combo-count').textContent).toBe('1');

      dispatchKeyDown(window, 'z', 'KeyZ', { ctrlKey: true });
      expect(screen.getByTestId('combo-count').textContent).toBe('2');

      dispatchKeyUp(window, 'z', 'KeyZ', { ctrlKey: true });
      dispatchKeyUp(window, 'Control', 'ControlLeft');
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');
    });

    it('releasing another key keeps a key pressed', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      dispatchKeyDown(window, 'Meta', 'MetaLeft', { shiftKey: true, metaKey: true });
      dispatchKeyUp(window, 'Meta', 'MetaLeft', { shiftKey: true });
      expect(screen.getByTestId('shift-pressed').textContent).toBe('true');

      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
      expect(screen.getByTestId('shift-pressed').textContent).toBe('false');
    });

    it('releasing another key keeps a combination pressed', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      dispatchKeyDown(window, 'Z', 'KeyZ', { shiftKey: true });
      pressKey(window, 'x', 'KeyX', { shiftKey: true });
      expect(screen.getByTestId('combo-pressed').textContent).toBe('true');

      dispatchKeyUp(window, 'Z', 'KeyZ', { shiftKey: true });
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');
      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
    });

    it('releasing a key keeps another key of the list pressed', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      pressKey(window, ' ', 'Space', { shiftKey: true });
      expect(screen.getByTestId('shift-or-space-pressed').textContent).toBe('true');

      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
      expect(screen.getByTestId('shift-or-space-pressed').textContent).toBe('false');
    });

    it('releasing Meta releases a key whose keyup got lost', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, ' ', 'Space');
      dispatchKeyDown(window, 'Meta', 'MetaLeft', { metaKey: true });
      expect(screen.getByTestId('shift-or-space-pressed').textContent).toBe('true');

      dispatchKeyUp(window, 'Meta', 'MetaLeft');
      expect(screen.getByTestId('shift-or-space-pressed').textContent).toBe('false');
      dispatchKeyUp(window, ' ', 'Space');
    });

    it('the space bar can be passed as a key', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, ' ', 'Space');
      expect(screen.getByTestId('space-pressed').textContent).toBe('true');
      dispatchKeyUp(window, ' ', 'Space');
      expect(screen.getByTestId('space-pressed').textContent).toBe('false');
    });

    it('the second combination of a list gets released', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Control', 'ControlLeft', { ctrlKey: true });
      dispatchKeyDown(window, 'z', 'KeyZ', { ctrlKey: true });
      expect(screen.getByTestId('combo-pressed').textContent).toBe('true');

      dispatchKeyUp(window, 'z', 'KeyZ', { ctrlKey: true });
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');
      dispatchKeyUp(window, 'Control', 'ControlLeft');
    });

    it('a combination with three keys gets pressed and released', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Control', 'ControlLeft', { ctrlKey: true });
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { ctrlKey: true, shiftKey: true });
      dispatchKeyDown(window, 'Z', 'KeyZ', { ctrlKey: true, shiftKey: true });
      expect(screen.getByTestId('three-keys-pressed').textContent).toBe('true');

      dispatchKeyUp(window, 'Z', 'KeyZ', { ctrlKey: true, shiftKey: true });
      expect(screen.getByTestId('three-keys-pressed').textContent).toBe('false');
      dispatchKeyUp(window, 'Shift', 'ShiftLeft', { ctrlKey: true });
      dispatchKeyUp(window, 'Control', 'ControlLeft');
    });

    it('a click releases a single modifier key in a list', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      expect(screen.getByTestId('shift-or-space-pressed').textContent).toBe('true');

      pointerClick(document.body, { x: 5, y: 5 });
      expect(screen.getByTestId('shift-or-space-pressed').textContent).toBe('false');
    });

    it('a key press releases a combination whose modifier keyup got lost', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Control', 'ControlLeft', { ctrlKey: true });
      dispatchKeyDown(window, 'z', 'KeyZ', { ctrlKey: true });
      expect(screen.getByTestId('combo-pressed').textContent).toBe('true');

      pressKey(window, 'z', 'KeyZ');
      expect(screen.getByTestId('combo-pressed').textContent).toBe('false');
    });

    it('keys pressed with a lost Meta keyup do not block other keys', () => {
      render(<UseKeyPressProbe />);
      dispatchKeyDown(window, 'Meta', 'MetaLeft', { metaKey: true });
      dispatchKeyDown(window, 'x', 'KeyX', { metaKey: true });
      pointerClick(document.body, { x: 5, y: 5 });

      dispatchKeyDown(window, 'Shift', 'ShiftLeft', { shiftKey: true });
      expect(screen.getByTestId('shift-pressed').textContent).toBe('true');
      dispatchKeyUp(window, 'Shift', 'ShiftLeft');
    });
  });
});

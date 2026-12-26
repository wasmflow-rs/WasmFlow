import { useEffect, useState } from 'react';
import {
  Background,
  Panel,
  WasmFlow,
  WasmFlowProvider,
  useKeyPress,
  useSelectionStore,
  type Edge,
  type Node,
} from '@wasmflow-rs/react';

const initialNodes: Node[] = [
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
];

const initialEdges: Edge[] = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
];

function KeyPressPanel() {
  const selectionKeyPressed = useKeyPress('Shift');
  const multiSelectionActive = useSelectionStore((state) => state.multiSelectionActive);
  const comboPressed = useKeyPress(['Shift+Z', 'Meta+z']);
  const [comboCount, setComboCount] = useState(0);

  useEffect(() => {
    if (comboPressed) {
      setComboCount((count) => count + 1);
    }
  }, [comboPressed]);

  return (
    <Panel position="top-left">
      <div className="hud-panel">
        <div>Selection key (Shift) pressed: {String(selectionKeyPressed)}</div>
        <div>
          Multi selection (Meta on macOS, Control elsewhere) active:{' '}
          {String(multiSelectionActive)}
        </div>
        <div>
          Shift+Z / Meta+z pressed: {String(comboPressed)} (count: {comboCount})
        </div>
        <div style={{ marginTop: 4, fontSize: 11, maxWidth: 320, color: 'var(--text-muted)' }}>
          Hold Shift and press Cmd+4 (macOS screenshot), then cancel with Esc and release all keys.
          The keys should be released with the next click, scroll or key press.
        </div>
      </div>
    </Panel>
  );
}

export function UseKeyPressExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <WasmFlow
        defaultNodes={initialNodes}
        defaultEdges={initialEdges}
        colorMode={colorMode}
        fitView
      >
        <Background />
        <KeyPressPanel />
      </WasmFlow>
    </WasmFlowProvider>
  );
}

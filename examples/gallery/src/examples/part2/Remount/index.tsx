import { useState } from 'react';
import {
  WasmFlow,
  WasmFlowProvider,
  MiniMap,
  Background,
  Controls,
  type ColorMode,
} from '@wasmflow-rs/react';

const defaultNodes = [
  { id: '1', position: { x: 0, y: 0 }, data: { label: 'Root' } },
  { id: '2', position: { x: 0, y: 120 }, data: { label: 'Child A' } },
  { id: '3', position: { x: 180, y: 120 }, data: { label: 'Child B' } },
  { id: '4', position: { x: 360, y: 120 }, data: { label: 'Child C' } },
];

const defaultEdges = [
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e1-4', source: '1', target: '4' },
];

function Flow({ remountKey, colorMode }: { remountKey: number; colorMode: ColorMode }) {
  return (
    <WasmFlow
      key={remountKey}
      defaultNodes={defaultNodes}
      defaultEdges={defaultEdges}
      colorMode={colorMode}
      fitView
    >
      <Background />
      <Controls />
      <MiniMap pannable zoomable />
    </WasmFlow>
  );
}

export default function RemountExample({ colorMode }: { colorMode: ColorMode }) {
  const [remountKey, setRemountKey] = useState(0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
      <button type="button" onClick={() => setRemountKey((k) => k + 1)} style={{ padding: 8 }}>
        Remount WasmFlow
      </button>
      <div style={{ flex: 1, minHeight: 0 }}>
        <WasmFlowProvider>
          <Flow remountKey={remountKey} colorMode={colorMode} />
        </WasmFlowProvider>
      </div>
    </div>
  );
}

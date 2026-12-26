import { useCallback } from 'react';
import {
  WasmFlow,
  MiniMap,
  Background,
  BackgroundVariant,
  Controls,
  WasmFlowProvider,
  useWasmFlow,
  Panel,
  type ColorMode,
} from '@wasmflow-rs/react';

const a = { id: 'a', data: { label: 'A' }, position: { x: 250, y: 5 } };
const b = { id: 'b', data: { label: 'B' }, position: { x: 100, y: 100 } };
const c = { id: 'c', data: { label: 'C' }, position: { x: 400, y: 100 } };

const SetNodesBatchingFlow = ({ colorMode }: { colorMode: ColorMode }) => {
  const { setNodes, updateNode } = useWasmFlow();

  const triggerMultipleSetNodes = useCallback(() => {
    setNodes([a]);
    setNodes((nodes) => [...nodes, b]);
    setNodes((nodes) => [...nodes, c]);
    setNodes((nodes) =>
      nodes.map((node) =>
        node.id === 'a' ? { ...node, position: { x: node.position.x + 20, y: node.position.y + 20 } } : node,
      ),
    );
  }, [setNodes]);

  const triggerMultipleUpdateNodes = useCallback(() => {
    triggerMultipleSetNodes();
    updateNode('a', (node) => ({ position: { x: node.position.x + 20, y: node.position.y + 20 } }));
    updateNode('b', (node) => ({ position: { x: node.position.x + 20, y: node.position.y + 20 } }));
    updateNode('c', (node) => ({ position: { x: node.position.x + 20, y: node.position.y + 20 } }));
    updateNode('a', (node) => ({ data: { ...node.data, label: `A ${Date.now()}` } }));
    updateNode('b', (node) => ({ data: { ...node.data, label: `B ${Date.now()}` } }));
    updateNode('c', (node) => ({ data: { ...node.data, label: `C ${Date.now()}` } }));
  }, [triggerMultipleSetNodes, updateNode]);

  return (
    <WasmFlow
      defaultNodes={[]}
      defaultEdges={[]}
      minZoom={0.2}
      maxZoom={4}
      colorMode={colorMode}
      fitView
      debug
    >
      <Background variant={BackgroundVariant.Dots} />
      <MiniMap />
      <Controls />

      <Panel position="top-right" style={{ display: 'flex', gap: 6 }}>
        <button type="button" onClick={triggerMultipleSetNodes}>
          queue multiple setNodes calls
        </button>
        <button type="button" onClick={triggerMultipleUpdateNodes}>
          queue multiple updateNode calls
        </button>
      </Panel>
    </WasmFlow>
  );
};

export default function SetNodesBatchingExample({ colorMode }: { colorMode: ColorMode }) {
  return (
    <WasmFlowProvider>
      <SetNodesBatchingFlow colorMode={colorMode} />
    </WasmFlowProvider>
  );
}

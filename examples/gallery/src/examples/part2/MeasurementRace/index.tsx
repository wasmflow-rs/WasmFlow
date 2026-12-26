import { useEffect, useRef, useState } from 'react';
import {
  Panel,
  useNodesState,
  useNodesStore,
  useWasmFlowStore,
  WasmFlow,
  WasmFlowProvider,
  type Node,
} from '@wasmflow-rs/react';

const edges = [{ id: 'a-b', source: 'a', target: 'b' }];

function MeasurementStatus() {
  const status = useNodesStore((state) => {
    const nodes = [...state.nodeLookup.values()];
    const measured = nodes.filter((node) => node.measured.width && node.measured.height).length;
    const ready = nodes.filter((node) => node.internals.handleBounds).length;
    return `${measured} measured, ${ready} ready`;
  });

  return <span data-testid="measurement-status">{status}</span>;
}

function MeasurementRace({ colorMode }: { colorMode: 'light' | 'dark' }) {
  const store = useWasmFlowStore();
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [races, setRaces] = useState(0);
  const staleNodes = useRef<Node[]>([]);
  const pendingRace = useRef(false);

  useEffect(
    () =>
      store.nodesStore.subscribe(() => {
        const state = store.nodesStore.getState();
        if (pendingRace.current && state.nodeLookup.get('a')?.internals.handleBounds) {
          pendingRace.current = false;
          // Reproduce a pending StoreUpdater effect running after measurement,
          // but before updateNodeInternals delivers its dimensions changes.
          store.optionsStore.getState().setNodes(staleNodes.current.map((node) => ({ ...node })));
          setRaces((count) => count + 1);
        }
      }),
    [store],
  );

  const loadNodes = (explicitDimensions: boolean) => {
    staleNodes.current = ['a', 'b'].map((id, index) => ({
      id,
      data: { label: id.toUpperCase() },
      position: { x: 100 + index * 250, y: 100 + index * 150 },
      style: { width: 200, height: 40 },
      ...(explicitDimensions ? { width: 200, height: 40 } : {}),
    }));
    pendingRace.current = true;
    setNodes(staleNodes.current);
  };

  return (
    <WasmFlow nodes={nodes} edges={edges} onNodesChange={onNodesChange} colorMode={colorMode}>
      <Panel position="top-right">
        <button type="button" onClick={() => loadNodes(false)}>
          Load nodes
        </button>
        <button type="button" onClick={() => loadNodes(true)}>
          Load nodes with explicit dimensions
        </button>
        <button
          type="button"
          onClick={() =>
            setNodes((current) =>
              current.map((node) => {
                const next = { ...node };
                delete next.measured;
                return next;
              }),
            )
          }
        >
          Reset measurements
        </button>
        <button
          type="button"
          onClick={() => setNodes((current) => current.map((node) => ({ ...node, hidden: !node.hidden })))}
        >
          Toggle hidden
        </button>
        <span data-testid="measurement-races">{races}</span>
        <MeasurementStatus />
      </Panel>
    </WasmFlow>
  );
}

export default function MeasurementRaceExample({ colorMode }: { colorMode: 'light' | 'dark' }) {
  return (
    <WasmFlowProvider>
      <MeasurementRace colorMode={colorMode} />
    </WasmFlowProvider>
  );
}

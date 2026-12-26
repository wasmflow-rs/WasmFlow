import { WasmFlow, WasmFlowProvider, type ColorMode } from '@wasmflow-rs/react';

import {
  useAppDispatch,
  useAppSelector,
  Provider,
  onNodesChange,
  onEdgesChange,
  setSelectedNodesAndEdges,
  store,
} from './state';

const OverviewFlow = ({ colorMode }: { colorMode: ColorMode }) => {
  const dispatch = useAppDispatch();
  const nodes = useAppSelector((state) => state.myApplication.nodes);
  const edges = useAppSelector((state) => state.myApplication.edges);

  return (
    <WasmFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={(changes) => dispatch(onNodesChange(changes))}
      onEdgesChange={(changes) => dispatch(onEdgesChange(changes))}
      onSelectionChange={(selection) => dispatch(setSelectedNodesAndEdges(selection))}
      colorMode={colorMode}
      fitView
      attributionPosition="top-right"
    />
  );
};

export default function ReduxExample({ colorMode }: { colorMode: ColorMode }) {
  return (
    <Provider store={store}>
      <WasmFlowProvider>
        <OverviewFlow colorMode={colorMode} />
      </WasmFlowProvider>
    </Provider>
  );
}

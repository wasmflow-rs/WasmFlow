import { NodeToolbar, useNodesStore, useShallow, type Node } from '@wasmflow-rs/react';

const selectedNodesSelector = (state: { nodes: Node[] }) =>
  state.nodes.filter((node) => node.selected).map((node) => node.id);

export default function SelectedNodesToolbar() {
  const selectedNodeIds = useNodesStore(useShallow(selectedNodesSelector));
  const isVisible = selectedNodeIds.length > 1;

  return (
    <NodeToolbar nodeId={selectedNodeIds} isVisible={isVisible}>
      <button type="button">Selection action</button>
    </NodeToolbar>
  );
}

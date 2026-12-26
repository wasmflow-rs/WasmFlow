import { useNodes, useViewport, useWasmFlow } from '@wasmflow-rs/react';

export default function Sidebar() {
  const { setNodes } = useWasmFlow();
  const nodes = useNodes();
  const nodeInfos = nodes.map(
    (n) => `Node ${n.id} - x: ${n.position.x.toFixed(2)}, y: ${n.position.y.toFixed(2)}`,
  );
  const transform = useViewport();

  const selectAll = () => {
    setNodes((current) => current.map((n) => ({ ...n, selected: true })));
  };

  return (
    <aside className="wf-p2-provider-aside">
      <div className="wf-p2-provider-description">
        This is an example of how you can access the internal state outside of the WasmFlow component.
      </div>
      <div className="wf-p2-provider-title">Zoom &amp; pan transform</div>
      <div className="wf-p2-provider-transform">
        [{transform.x.toFixed(2)}, {transform.y.toFixed(2)}, {transform.zoom.toFixed(2)}]
      </div>
      <div className="wf-p2-provider-title">Nodes</div>
      {nodeInfos.map((info, index) => (
        <div key={index}>{info}</div>
      ))}

      <div className="wf-p2-provider-selectall">
        <button type="button" onClick={selectAll}>
          select all nodes
        </button>
      </div>
    </aside>
  );
}

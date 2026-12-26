<script lang="ts">
  import { useEdges, useNodes, useSvelteFlow, useViewport } from '@wasmflow-rs/svelte';

  const {
    zoomIn,
    zoomOut,
    setZoom,
    fitView,
    setCenter,
    setViewport,
    getViewport,
    toObject,
    deleteElements,
    addNodes,
  } = useSvelteFlow();

  const nodes = useNodes();
  const edges = useEdges();
  const viewport = useViewport();

  let output = $state('Run any helper action above');

  function addSampleNode() {
    const id = String(Date.now()).slice(-4);
    addNodes({
      id,
      data: { label: `Node ${id}` },
      position: { x: Math.round(Math.random() * 260), y: Math.round(Math.random() * 200) },
    });
    output = `Added node ${id}`;
  }

  function deleteFirstNode() {
    const first = nodes.current[0];
    if (!first) {
      output = 'No nodes left';
      return;
    }
    void deleteElements({ nodes: [{ id: first.id }] });
    output = `Deleted node ${first.id}`;
  }
</script>

<aside class="example-aside" aria-label="useSvelteFlow controls">
  <div class="example-aside-title">Viewport</div>
  <button type="button" class="btn" onclick={() => zoomIn()}>zoomIn</button>
  <button type="button" class="btn" onclick={() => zoomOut({ duration: 400 })}>zoomOut (400ms)</button>
  <button type="button" class="btn" onclick={() => setZoom(2)}>setZoom(2)</button>
  <button type="button" class="btn" onclick={() => fitView({ duration: 400 })}>fitView</button>
  <button type="button" class="btn" onclick={() => setCenter(0, 0)}>setCenter(0, 0)</button>
  <button type="button" class="btn" onclick={() => setViewport({ x: 80, y: 60, zoom: 1.4 })}>setViewport</button>
  <button
    type="button"
    class="btn"
    onclick={() => {
      const vp = getViewport();
      output = `vp: x=${vp.x.toFixed(1)}, y=${vp.y.toFixed(1)}, z=${vp.zoom.toFixed(2)}`;
    }}
  >
    getViewport
  </button>

  <div class="example-aside-title">Elements</div>
  <button type="button" class="btn primary" onclick={addSampleNode}>addNodes</button>
  <button type="button" class="btn" onclick={deleteFirstNode}>delete first node</button>
  <button
    type="button"
    class="btn"
    onclick={() => {
      void deleteElements({ edges: edges.current.map((e) => ({ id: e.id })) });
      output = 'Deleted all edges';
    }}
  >
    delete all edges
  </button>
  <button
    type="button"
    class="btn"
    onclick={() => {
      const obj = toObject();
      output = `toObject: ${obj.nodes.length}n, ${obj.edges.length}e, z=${obj.viewport.zoom.toFixed(2)}`;
    }}
  >
    toObject
  </button>

  <div class="example-aside-title">Snapshot</div>
  <div style="font-size: 11px; color: var(--text-muted); word-break: break-word;">{output}</div>

  <div class="example-aside-title">Nodes ({nodes.current.length})</div>
  {#each nodes.current as node (node.id)}
    <div style="font-size: 11px; font-family: ui-monospace, monospace;">
      {node.id}: ({node.position.x.toFixed(0)}, {node.position.y.toFixed(0)})
    </div>
  {/each}

  <div class="example-aside-title">Viewport</div>
  <div style="font-size: 11px; font-family: ui-monospace, monospace;">
    x:{viewport.current.x.toFixed(1)} y:{viewport.current.y.toFixed(1)} z:{viewport.current.zoom.toFixed(2)}
  </div>
</aside>

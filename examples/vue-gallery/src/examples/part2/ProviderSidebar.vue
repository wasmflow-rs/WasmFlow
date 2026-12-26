<script lang="ts" setup>
import { useVueFlow } from '@wasmflow-rs/vue';

const { getNodes, getSelectedNodes, viewport, setViewport } = useVueFlow();

function resetTransform() {
  void setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 250 });
}

function selectAll() {
  getNodes.value.forEach((n) => {
    n.selected = true;
  });
}
</script>

<template>
  <aside class="split-flow-aside left">
    <div style="font-weight: 600">External Provider Sidebar</div>
    <div style="color: var(--text-muted)">
      Injects the same store as the sibling &lt;VueFlow&gt; via &lt;VueFlowProvider&gt;.
    </div>
    <div>
      <strong>Viewport</strong>
      <div style="color: var(--text-muted); font-family: monospace; font-size: 11px">
        x: {{ viewport.x.toFixed(1) }}, y: {{ viewport.y.toFixed(1) }}, z: {{ viewport.zoom.toFixed(2) }}
      </div>
    </div>
    <div>
      <strong>Nodes ({{ getNodes.length }})</strong>
      <div style="color: var(--text-muted); font-size: 11px">
        Selected: {{ getSelectedNodes.map((n) => n.id).join(', ') || 'none' }}
      </div>
    </div>
    <button type="button" class="btn" @click="resetTransform">Reset viewport</button>
    <button type="button" class="btn" @click="selectAll">Select all nodes</button>
  </aside>
</template>

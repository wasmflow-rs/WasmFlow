<script lang="ts" setup>
import { Panel, useVueFlow } from '@wasmflow-rs/vue';
import { ref } from 'vue';

const STORAGE_KEY = 'wasmflow-vue-save-restore';
const { addNodes, toObject, fromObject, setViewport } = useVueFlow();
const status = ref('Ready');

function onSave() {
  const data = toObject();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  status.value = `Saved ${data.nodes.length} nodes, ${data.edges.length} edges`;
}

async function onRestore() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    status.value = 'No saved flow yet';
    return;
  }
  const parsed = JSON.parse(raw);
  await fromObject(parsed);
  if (parsed.viewport) {
    void setViewport(parsed.viewport);
  }
  status.value = `Restored ${parsed.nodes?.length ?? 0} nodes`;
}

function onAdd() {
  const id = `n_${Date.now()}`;
  addNodes({
    id,
    data: { label: 'Added node' },
    position: {
      x: Math.round(Math.random() * 420),
      y: Math.round(Math.random() * 260),
    },
  });
  status.value = 'Added 1 node';
}
</script>

<template>
  <Panel position="top-right">
    <div class="hud-panel">
      <div class="hud-row">
        <button type="button" class="btn primary" @click="onSave">save</button>
        <button type="button" class="btn" @click="onRestore">restore</button>
        <button type="button" class="btn" @click="onAdd">add node</button>
      </div>
      <span style="font-size: 11px; color: var(--text-muted)">{{ status }}</span>
    </div>
  </Panel>
</template>

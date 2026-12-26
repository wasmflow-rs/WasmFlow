<script lang="ts" setup>
import { Controls, MiniMap, Panel, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { ref, shallowRef, watch } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const isHidden = ref(false);

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'input', data: { label: 'Node 1' }, position: { x: 250, y: 5 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 100 } },
  { id: '3', data: { label: 'Node 3' }, position: { x: 400, y: 100 } },
  { id: '4', data: { label: 'Node 4' }, position: { x: 400, y: 200 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2' },
  { id: 'e1-3', source: '1', target: '3' },
  { id: 'e3-4', source: '3', target: '4' },
]);

watch(isHidden, (shouldHide) => {
  nodes.value = nodes.value.map((n) => ({ ...n, hidden: shouldHide }));
  edges.value = edges.value.map((e) => ({ ...e, hidden: shouldHide }));
});
</script>

<template>
  <div class="flow-fill">
    <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
      <MiniMap />
      <Controls />
      <Panel position="top-left">
        <div class="hud-panel">
          <label class="hud-field" for="ishidden">
            <span>isHidden</span>
            <input id="ishidden" v-model="isHidden" type="checkbox" />
          </label>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>

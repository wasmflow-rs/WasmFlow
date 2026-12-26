<script lang="ts" setup>
import { Background, Panel, VueFlow, setupVueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { onMounted, reactive, shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { updateNode } = setupVueFlow();

const nodes = shallowRef<Node[]>([
  { id: '1', data: { label: 'Node 1' }, position: { x: 100, y: 100 } },
  { id: '2', data: { label: 'Node 2' }, position: { x: 100, y: 220 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2' },
]);

const opts = reactive({
  bg: '#dbeafe',
  name: 'Node 1',
  hidden: false,
});

function onUpdate() {
  updateNode('1', (node) => ({
    data: { ...node.data, label: opts.name },
    style: { backgroundColor: opts.bg, color: '#111827' },
    hidden: opts.hidden,
  }));
}

onMounted(onUpdate);
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :default-viewport="{ x: 0, y: 0, zoom: 1.3 }"
      :min-zoom="0.2"
      :max-zoom="4"
      :color-mode="props.colorMode"
    >
      <Background />
      <Panel position="top-right">
        <div class="hud-panel" style="min-width: 210px">
          <label class="hud-field">
            <span>label</span>
            <input v-model="opts.name" class="hud-input" style="width: 120px" @input="onUpdate" />
          </label>
          <label class="hud-field">
            <span>background</span>
            <input v-model="opts.bg" type="color" @input="onUpdate" />
          </label>
          <label class="hud-field">
            <span>hidden</span>
            <input v-model="opts.hidden" type="checkbox" @change="onUpdate" />
          </label>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>

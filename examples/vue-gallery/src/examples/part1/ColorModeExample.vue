<script lang="ts" setup>
import {
  addEdge,
  Background,
  Controls,
  MiniMap,
  Panel,
  Position,
  VueFlow,
  type ColorMode,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { ref, shallowRef, watch } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodeDefaults = {
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
};

const nodes = shallowRef<Node[]>([
  { id: 'A', type: 'input', position: { x: 0, y: 150 }, data: { label: 'A' }, ...nodeDefaults },
  { id: 'B', position: { x: 250, y: 0 }, data: { label: 'B' }, ...nodeDefaults },
  { id: 'C', position: { x: 250, y: 150 }, data: { label: 'C' }, ...nodeDefaults },
  { id: 'D', position: { x: 250, y: 300 }, data: { label: 'D' }, ...nodeDefaults },
]);

const edges = shallowRef<Edge[]>([
  { id: 'A-B', source: 'A', target: 'B' },
  { id: 'A-C', source: 'A', target: 'C' },
  { id: 'A-D', source: 'A', target: 'D' },
]);

const localMode = ref<ColorMode>(props.colorMode ?? 'light');

watch(
  () => props.colorMode,
  (next) => {
    if (next) {
      localMode.value = next;
    }
  },
);

function onConnect(connection: Connection) {
  edges.value = addEdge(connection, edges.value);
}

function onModeChange(event: Event) {
  localMode.value = (event.target as HTMLSelectElement).value as ColorMode;
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :color-mode="localMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <MiniMap />
      <Background />
      <Controls />
      <Panel position="top-right">
        <div class="hud-panel">
          <label class="hud-field">
            <span>Color mode</span>
            <select class="hud-input" :value="localMode" @change="onModeChange">
              <option value="light">light</option>
              <option value="dark">dark</option>
              <option value="system">system</option>
            </select>
          </label>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>

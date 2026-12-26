<script lang="ts" setup>
import { Background, Panel, Position, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import ToolbarCustomNode from './ToolbarCustomNode.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodeTypes = { custom: markRaw(ToolbarCustomNode) };

const baseStyle = {
  border: '2px solid #ff0071',
  background: '#fff',
  color: '#111827',
  borderRadius: '20px',
};

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'custom', data: { label: 'toolbar top', toolbarPosition: Position.Top }, position: { x: 200, y: 0 }, style: baseStyle },
  { id: '2', type: 'custom', data: { label: 'toolbar right', toolbarPosition: Position.Right }, position: { x: -40, y: 100 }, style: baseStyle },
  { id: '3', type: 'custom', data: { label: 'toolbar bottom', toolbarPosition: Position.Bottom }, position: { x: 10, y: 210 }, style: baseStyle },
  { id: '4', type: 'custom', data: { label: 'toolbar left', toolbarPosition: Position.Left }, position: { x: 210, y: 290 }, style: baseStyle },
  { id: '5', type: 'custom', data: { label: 'toolbar always open', toolbarPosition: Position.Top, toolbarVisible: true }, position: { x: 0, y: -90 }, style: baseStyle },
]);

const edges = shallowRef<Edge[]>([]);
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :node-types="nodeTypes"
      :color-mode="props.colorMode"
      fit-view-on-init
    >
      <Background />
      <Panel position="top-left">
        <div class="hud-panel">Click any node to reveal its positioned NodeToolbar.</div>
      </Panel>
    </VueFlow>
  </div>
</template>

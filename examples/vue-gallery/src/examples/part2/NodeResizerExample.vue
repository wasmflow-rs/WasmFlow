<script lang="ts" setup>
import { Background, Panel, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import BottomRightResizer from './BottomRightResizer.vue';
import CustomResizableNode from './CustomResizableNode.vue';
import ResizableNode from './ResizableNode.vue';
import ResizableNodeSelected from './ResizableNodeSelected.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodeTypes = {
  resizable: markRaw(ResizableNode),
  resizableSelected: markRaw(ResizableNodeSelected),
  customResizable: markRaw(CustomResizableNode),
  bottomRightResizer: markRaw(BottomRightResizer),
};

const cardStyle = {
  background: '#fff',
  color: '#111827',
  border: '1px solid #111827',
  borderRadius: '12px',
  fontSize: '12px',
};

const nodes = shallowRef<Node[]>([
  { id: '1', type: 'resizable', data: { label: 'NodeResizer (always visible)' }, position: { x: 0, y: 40 }, style: cardStyle },
  { id: '2', type: 'resizableSelected', data: { label: 'Select me to resize' }, position: { x: 100, y: 240 }, style: cardStyle },
  { id: '3', type: 'customResizable', data: { label: 'Custom resize handle' }, position: { x: 240, y: 110 }, style: { ...cardStyle, height: '90px' } },
  { id: '4', type: 'bottomRightResizer', data: { label: 'Horizontal resize only' }, position: { x: 420, y: 20 }, style: { ...cardStyle, height: '80px' } },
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
        <div class="hud-panel">Drag resize handles or lines on any node.</div>
      </Panel>
    </VueFlow>
  </div>
</template>

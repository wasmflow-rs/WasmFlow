<script lang="ts" setup>
import { Background, Panel, Position, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const nodes = shallowRef<Node[]>([
  { id: '1', sourcePosition: Position.Right, type: 'input', data: { label: 'Input' }, position: { x: 0, y: 80 } },
  { id: '2', type: 'output', sourcePosition: Position.Right, targetPosition: Position.Left, data: { label: 'Target Node (output)' }, position: { x: 260, y: 80 } },
]);

const edges = shallowRef<Edge[]>([
  { id: 'e1-2', source: '1', target: '2', type: 'smoothstep', animated: true },
]);

function changeType() {
  nodes.value = nodes.value.map((el) => {
    if (el.type === 'input') return el;
    const nextType = el.type === 'default' ? 'output' : 'default';
    return {
      ...el,
      type: nextType,
      data: { ...el.data, label: `Target Node (${nextType})` },
    };
  });
}
</script>

<template>
  <div class="flow-fill">
    <VueFlow v-model:nodes="nodes" v-model:edges="edges" :color-mode="props.colorMode" fit-view-on-init>
      <Background />
      <Panel position="top-right">
        <div class="hud-panel">
          <button type="button" class="btn primary" @click="changeType">change type</button>
        </div>
      </Panel>
    </VueFlow>
  </div>
</template>

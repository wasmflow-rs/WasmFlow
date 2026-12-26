<script lang="ts" setup>
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  VueFlow,
  setupVueFlow,
  type Connection,
  type Edge,
  type Node,
} from '@wasmflow-rs/vue';
import { markRaw, shallowRef } from 'vue';
import FloatingConnectionLine from './FloatingConnectionLine.vue';
import FloatingEdge from './FloatingEdge.vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

const { addEdges } = setupVueFlow();

const edgeTypes = { floating: markRaw(FloatingEdge) };
const connectionLineComponent = markRaw(FloatingConnectionLine);

function buildRing() {
  const center = { x: 300, y: 260 };
  const builtNodes: Node[] = [{ id: 'target', data: { label: 'Target' }, position: center }];
  const builtEdges: Edge[] = [];
  for (let i = 0; i < 8; i += 1) {
    const rad = (i * (360 / 8) * Math.PI) / 180;
    builtNodes.push({
      id: String(i),
      data: { label: `Source ${i}` },
      position: {
        x: Math.round(220 * Math.cos(rad) + center.x),
        y: Math.round(200 * Math.sin(rad) + center.y),
      },
    });
    builtEdges.push({
      id: `edge-${i}`,
      source: String(i),
      target: 'target',
      type: 'floating',
      markerEnd: { type: MarkerType.Arrow },
    });
  }
  return { builtNodes, builtEdges };
}

const initial = buildRing();
const nodes = shallowRef<Node[]>(initial.builtNodes);
const edges = shallowRef<Edge[]>(initial.builtEdges);

function onConnect(params: Connection) {
  addEdges([{ ...params, type: 'floating', markerEnd: MarkerType.Arrow }]);
}
</script>

<template>
  <div class="flow-fill floating-edges-wrap">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :edge-types="edgeTypes"
      :connection-line-component="connectionLineComponent"
      :color-mode="props.colorMode"
      fit-view-on-init
      @connect="onConnect"
    >
      <Background variant="lines" :gap="24" />
      <MiniMap />
      <Controls />
    </VueFlow>
  </div>
</template>

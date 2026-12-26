<script lang="ts" setup>
import { Controls, MiniMap, Position, VueFlow, type Edge, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

function buildElements() {
  const nodeWidth = 80;
  const nodeGapWidth = nodeWidth * 2;
  const orientations = [
    { source: Position.Bottom, target: Position.Top },
    { source: Position.Right, target: Position.Left },
  ];
  const colors = [
    ['#1e9e99', '#4cb3ac', '#6ec9c0', '#8ddfd4'],
    ['#0f4c75', '#1b5d8b', '#276fa1', '#3282b8'],
  ];
  const types = ['default', 'step', 'smoothstep', 'straight'];
  const offsets = [
    { x: 0, y: -nodeGapWidth },
    { x: nodeGapWidth, y: -nodeGapWidth },
    { x: nodeGapWidth, y: 0 },
    { x: nodeGapWidth, y: nodeGapWidth },
    { x: 0, y: nodeGapWidth },
    { x: -nodeGapWidth, y: nodeGapWidth },
    { x: -nodeGapWidth, y: 0 },
    { x: -nodeGapWidth, y: -nodeGapWidth },
  ];

  let nextId = 0;
  const nodes: Node[] = [];
  const edges: Edge[] = [];

  for (let o = 0; o < orientations.length; o += 1) {
    const orient = orientations[o];
    for (let t = 0; t < types.length; t += 1) {
      const edgeType = types[t];
      for (let i = 0; i < offsets.length; i += 1) {
        const off = offsets[i];
        const style = {
          width: `${nodeWidth}px`,
          fontSize: '11px',
          color: '#fff',
          background: colors[o][t],
          border: '1px solid rgba(0,0,0,0.2)',
        };
        const sourceId = String(nextId++);
        const targetId = String(nextId++);
        const pos = {
          x: i * nodeWidth * 4,
          y: t * 300 + o * types.length * 300,
        };
        nodes.push(
          {
            id: sourceId,
            style,
            data: { label: `S ${sourceId}` },
            position: pos,
            sourcePosition: orient.source,
            targetPosition: orient.target,
          },
          {
            id: targetId,
            style,
            data: { label: `T ${targetId}` },
            position: { x: pos.x + off.x, y: pos.y + off.y },
            sourcePosition: orient.source,
            targetPosition: orient.target,
          },
        );
        edges.push({ id: `${sourceId}-${targetId}`, source: sourceId, target: targetId, type: edgeType });
      }
    }
  }

  return { nodes, edges };
}

const initial = buildElements();
const nodes = shallowRef<Node[]>(initial.nodes);
const edges = shallowRef<Edge[]>(initial.edges);
</script>

<template>
  <div class="flow-fill">
    <VueFlow
      v-model:nodes="nodes"
      v-model:edges="edges"
      :min-zoom="0.15"
      :color-mode="props.colorMode"
      fit-view-on-init
    >
      <MiniMap />
      <Controls />
    </VueFlow>
  </div>
</template>

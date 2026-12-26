<script lang="ts" setup>
import { Background, VueFlow, type BackgroundProps, type Node } from '@wasmflow-rs/vue';
import { shallowRef } from 'vue';

const props = defineProps<{ colorMode?: 'light' | 'dark' }>();

interface FlowVariant {
  id: string;
  label: string;
  bgs: BackgroundProps[];
}

const variants: FlowVariant[] = [
  { id: 'bg-dots', label: 'Dots', bgs: [{ variant: 'dots', gap: 16, size: 1.5 }] },
  { id: 'bg-lines', label: 'Lines [50, 50]', bgs: [{ variant: 'lines', gap: [50, 50] }] },
  { id: 'bg-cross', label: 'Cross [100, 50]', bgs: [{ variant: 'cross', gap: [100, 50], size: 8 }] },
  {
    id: 'bg-layered',
    label: 'Layered grid',
    bgs: [
      { id: 'minor', variant: 'lines', gap: 12, color: '#e5e7eb' },
      { id: 'major', variant: 'lines', gap: 60, offset: 2, color: '#9ca3af' },
    ],
  },
];

const nodes = shallowRef<Node[]>([{ id: '1', data: { label: 'Node 1' }, position: { x: 80, y: 80 } }]);
</script>

<template>
  <div class="backgrounds-grid">
    <div v-for="v in variants" :key="v.id" class="backgrounds-cell">
      <div class="backgrounds-tag">{{ v.label }}</div>
      <VueFlow :id="v.id" :nodes="nodes" :color-mode="props.colorMode" fit-view-on-init>
        <Background v-for="(bg, idx) in v.bgs" :key="idx" v-bind="bg" :id="bg.id ?? String(idx)" />
      </VueFlow>
    </div>
  </div>
</template>

<script lang="ts" setup>
import { Handle, Position, type NodeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
const channel = computed(() => String(props.data?.color ?? 'red') as 'red' | 'green' | 'blue');
const value = computed(() => Number(props.data?.value ?? 0));

function onInput(event: Event) {
  const num = Number((event.target as HTMLInputElement).value);
  const cb = props.data?.onChange as ((color: 'red' | 'green' | 'blue', val: number) => void) | undefined;
  cb?.(channel.value, num);
}
</script>

<template>
  <div class="rgb-node">
    <div style="display: flex; justify-content: space-between; font-weight: 600; text-transform: uppercase">
      <span :style="{ color: channel }">{{ channel }}</span>
      <span>{{ value }}</span>
    </div>
    <input
      class="nodrag"
      type="range"
      min="0"
      max="255"
      :value="value"
      style="width: 100%; margin-top: 6px"
      @input="onInput"
    />
  </div>
  <Handle type="source" :position="Position.Right" />
</template>

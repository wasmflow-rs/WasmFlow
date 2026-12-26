<script lang="ts" setup>
import { Handle, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value;
  const cb = props.data?.onChange as ((val: string) => void) | undefined;
  cb?.(value);
}
</script>

<template>
  <Handle type="target" :position="Position.Left" :is-connectable="props.isConnectable" />
  <div style="display: flex; flex-direction: column; gap: 6px; padding: 6px 8px; min-width: 170px">
    <div style="font-size: 12px">
      Custom Color Node: <strong>{{ props.data?.color }}</strong>
    </div>
    <input
      class="nodrag"
      type="color"
      :value="String(props.data?.color ?? '#1A192B')"
      @input="onInput"
    />
  </div>
  <Handle id="a" type="source" :position="Position.Right" style="top: 12px" :is-connectable="props.isConnectable" />
  <Handle id="b" type="source" :position="Position.Right" style="top: auto; bottom: 12px" :is-connectable="props.isConnectable" />
</template>

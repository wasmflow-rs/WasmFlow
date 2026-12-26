<script lang="ts" setup>
import { Handle, Position, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
</script>

<template>
  <Handle type="target" :position="Position.Left" />
  <div class="rgb-output" :style="{ backgroundColor: String(props.data?.rgb ?? 'rgb(0,0,0)') }">
    {{ String(props.data?.rgb ?? '') }}
  </div>
</template>

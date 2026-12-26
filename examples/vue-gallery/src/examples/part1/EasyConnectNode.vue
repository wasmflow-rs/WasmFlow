<script lang="ts" setup>
import { Handle, Position, useConnection, type NodeProps } from '@wasmflow-rs/vue';
import { computed } from 'vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
const connection = useConnection();

const isConnecting = computed(() => connection.value.inProgress);
const isTarget = computed(() => connection.value.inProgress && connection.value.fromNode?.id !== props.id);
</script>

<template>
  <div class="easy-connect-node" :class="{ target: isTarget }">
    <Handle
      v-if="!isConnecting"
      class="easy-connect-full-handle"
      :position="Position.Right"
      type="source"
    />
    <Handle
      class="easy-connect-full-handle"
      :position="Position.Left"
      type="target"
      :is-connectable-start="false"
    />
    <span>{{ isTarget ? 'Drop here' : `Drag ${props.id}` }}</span>
  </div>
</template>

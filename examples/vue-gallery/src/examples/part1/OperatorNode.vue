<script lang="ts" setup>
import { Handle, Position, useVueFlow, type NodeProps } from '@wasmflow-rs/vue';

defineOptions({ inheritAttrs: false });

const props = defineProps<NodeProps>();
const { updateNodeData } = useVueFlow();
const operators = ['+', '-', '*', '/'];

function selectOp(op: string) {
  updateNodeData(props.id, { operator: op });
}
</script>

<template>
  <Handle id="target-a" type="target" :position="Position.Left" style="top: 30%" />
  <Handle id="target-b" type="target" :position="Position.Left" style="top: 70%" />
  <div class="math-node">
    <div class="math-node-title">Operator</div>
    <div class="math-ops nodrag">
      <button
        v-for="op in operators"
        :key="op"
        type="button"
        class="math-op-btn"
        :class="{ active: props.data?.operator === op }"
        @click="selectOp(op)"
      >
        {{ op }}
      </button>
    </div>
  </div>
  <Handle type="source" :position="Position.Right" />
</template>

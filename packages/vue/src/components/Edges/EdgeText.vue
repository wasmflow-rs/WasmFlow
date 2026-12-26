<script lang="ts" setup>
import type { Rect } from '@wasmflow-rs/system';
import { computed, onMounted, shallowRef, watch } from 'vue';
import type { EdgeTextProps } from '../../types';

const props = withDefaults(defineProps<EdgeTextProps>(), {
  labelStyle: () => ({}),
  labelShowBg: true,
  labelBgStyle: () => ({}),
  labelBgPadding: () => [2, 4] as [number, number],
  labelBgBorderRadius: 2,
});

const box = shallowRef<Rect>({ x: 0, y: 0, width: 0, height: 0 });
const el = shallowRef<SVGTextElement | null>(null);

const transform = computed(() => `translate(${props.x - box.value.width / 2} ${props.y - box.value.height / 2})`);

function getBox() {
  const node = el.value;
  if (!node || typeof node.getBBox !== 'function') {
    return;
  }
  try {
    const nextBox = node.getBBox();
    if (nextBox.width !== box.value.width || nextBox.height !== box.value.height) {
      box.value = { x: nextBox.x, y: nextBox.y, width: nextBox.width, height: nextBox.height };
    }
  } catch {
    // getBBox can throw in non-rendered or jsdom SVG contexts
  }
}

watch([el, () => props.label], getBox);

onMounted(() => {
  getBox();
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(getBox);
  }
  document.fonts?.ready?.then(getBox).catch(() => {});
});
</script>

<script lang="ts">
export default {
  name: 'EdgeText',
};
</script>

<template>
  <g :transform="transform" :visibility="box.width ? 'visible' : 'hidden'" class="wasm-flow__edge-textwrapper">
    <rect
      v-if="labelShowBg"
      class="wasm-flow__edge-textbg"
      :width="`${box.width + 2 * labelBgPadding[0]}px`"
      :height="`${box.height + 2 * labelBgPadding[1]}px`"
      :x="-labelBgPadding[0]"
      :y="-labelBgPadding[1]"
      :style="labelBgStyle"
      :rx="labelBgBorderRadius"
      :ry="labelBgBorderRadius"
    />
    <text v-bind="$attrs" ref="el" class="wasm-flow__edge-text" :y="box.height / 2" dy="0.3em" :style="labelStyle">
      <slot>
        <component :is="label" v-if="label && typeof label !== 'string'" />
        <template v-else>{{ label }}</template>
      </slot>
    </text>
  </g>
</template>

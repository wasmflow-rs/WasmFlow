import { defineComponent } from 'vue';
import type { NodeProps } from '../../types';

const GroupNode = defineComponent<NodeProps>({
  name: 'GroupNode',
  inheritAttrs: false,
  props: ['id', 'type', 'data'],
  setup() {
    return () => null;
  },
});

export default GroupNode;

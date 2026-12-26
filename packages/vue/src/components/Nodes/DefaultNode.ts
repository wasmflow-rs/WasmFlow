import { Position } from '@wasmflow-rs/system';
import { defineComponent, Fragment, h } from 'vue';
import Handle from '../Handle/Handle.vue';
import type { NodeProps } from '../../types';

const DefaultNode = defineComponent<NodeProps>({
  name: 'DefaultNode',
  inheritAttrs: false,
  props: ['id', 'type', 'data', 'isConnectable', 'sourcePosition', 'targetPosition'],
  setup(props) {
    return () => {
      const label = props.data?.label;
      return h(Fragment, null, [
        h(Handle, {
          type: 'target',
          position: props.targetPosition ?? Position.Top,
          isConnectable: props.isConnectable,
        }),
        typeof label === 'object' && label !== null ? h(label as any) : (label as string),
        h(Handle, {
          type: 'source',
          position: props.sourcePosition ?? Position.Bottom,
          isConnectable: props.isConnectable,
        }),
      ]);
    };
  },
});

export default DefaultNode;

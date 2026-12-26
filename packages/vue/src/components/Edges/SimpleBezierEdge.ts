import { getSimpleBezierPath as getSimpleBezierPathSystem, Position } from '@wasmflow-rs/system';
import { defineComponent } from 'vue';
import type { SimpleBezierEdgeProps } from '../../types';
import { baseEdgeProps, createBaseEdgeRenderer } from './utils';

export interface GetSimpleBezierPathParams {
  sourceX: number;
  sourceY: number;
  sourcePosition?: Position;
  targetX: number;
  targetY: number;
  targetPosition?: Position;
}

export function getSimpleBezierPath(
  params: GetSimpleBezierPathParams,
): [path: string, labelX: number, labelY: number, offsetX: number, offsetY: number] {
  return getSimpleBezierPathSystem({
    sourceX: params.sourceX,
    sourceY: params.sourceY,
    sourcePosition: params.sourcePosition ?? Position.Bottom,
    targetX: params.targetX,
    targetY: params.targetY,
    targetPosition: params.targetPosition ?? Position.Top,
  });
}

const SimpleBezierEdge = defineComponent<SimpleBezierEdgeProps>({
  name: 'SimpleBezierEdge',
  inheritAttrs: false,
  props: [
    'sourcePosition',
    'targetPosition',
    'label',
    'labelStyle',
    'labelShowBg',
    'labelBgStyle',
    'labelBgPadding',
    'labelBgBorderRadius',
    'sourceY',
    'sourceX',
    'targetX',
    'targetY',
    'markerEnd',
    'markerStart',
    'interactionWidth',
  ],
  setup(props, { attrs }) {
    const renderBaseEdge = createBaseEdgeRenderer();

    return () => {
      const [path, labelX, labelY] = getSimpleBezierPath({
        sourceX: props.sourceX,
        sourceY: props.sourceY,
        targetX: props.targetX,
        targetY: props.targetY,
        sourcePosition: props.sourcePosition ?? Position.Bottom,
        targetPosition: props.targetPosition ?? Position.Top,
      });

      return renderBaseEdge({ path, labelX, labelY, ...baseEdgeProps(props, attrs) });
    };
  },
});

export default SimpleBezierEdge;

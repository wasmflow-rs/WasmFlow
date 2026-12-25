import { h } from 'vue';
import BaseEdge from '../Edges/BaseEdge.vue';
import type { BaseEdgeProps, EdgeProps } from '../../types';

export function baseEdgeProps(props: Partial<EdgeProps>, attrs: Record<string, any>): Omit<BaseEdgeProps, 'path' | 'labelX' | 'labelY'> & Record<string, any> {
  return {
    ...attrs,
    label: props.label,
    labelStyle: props.labelStyle,
    labelShowBg: props.labelShowBg,
    labelBgStyle: props.labelBgStyle,
    labelBgPadding: props.labelBgPadding,
    labelBgBorderRadius: props.labelBgBorderRadius,
    markerStart: props.markerStart,
    markerEnd: props.markerEnd,
    interactionWidth: props.interactionWidth,
  };
}

export function createBaseEdgeRenderer() {
  return (edgeProps: BaseEdgeProps & Record<string, any>) => h(BaseEdge, edgeProps);
}

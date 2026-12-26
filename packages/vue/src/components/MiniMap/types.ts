import type { PanelPosition } from '@wasmflow-rs/system';
import type { InjectionKey, Slots as VueSlots } from 'vue';
import type { Edge, InternalNode, Node } from '../../types';

export type ShapeRendering = 'auto' | 'optimizeSpeed' | 'crispEdges' | 'geometricPrecision';
export type MiniMapNodeFunc = (node: InternalNode) => string | undefined;

export const MiniMapSlotsKey: InjectionKey<VueSlots> = Symbol('miniMapSlots');
export const Slots = MiniMapSlotsKey;

export interface MiniMapSlots extends Record<`node-${string}`, (nodeProps: MiniMapNodeProps) => any> {}

export interface MiniMapProps {
  width?: number;
  height?: number;
  nodeColor?: string | MiniMapNodeFunc;
  nodeStrokeColor?: string | MiniMapNodeFunc;
  nodeClassName?: string | MiniMapNodeFunc;
  nodeBorderRadius?: number;
  nodeStrokeWidth?: number;
  bgColor?: string;
  maskColor?: string;
  maskStrokeColor?: string;
  maskStrokeWidth?: number;
  maskBorderRadius?: number;
  position?: PanelPosition;
  pannable?: boolean;
  zoomable?: boolean;
  ariaLabel?: string | null;
  inversePan?: boolean;
  zoomStep?: number;
  offsetScale?: number;
}

export interface MiniMapNodeProps {
  id: string;
  position: { x: number; y: number };
  dimensions: { width: number; height: number };
  selected?: boolean;
  dragging?: boolean;
  color?: string;
  strokeColor?: string;
  strokeWidth?: number;
  borderRadius?: number;
  shapeRendering?: ShapeRendering;
  type?: string;
  hidden?: boolean;
}

export interface MiniMapEmits {
  click: [payload: { event: MouseEvent; position: { x: number; y: number } }];
  nodeClick: [payload: { event: MouseEvent; node: Node; connectedEdges: Edge[] }];
  nodeDblclick: [payload: { event: MouseEvent; node: Node; connectedEdges: Edge[] }];
  nodeMouseenter: [payload: { event: MouseEvent; node: Node; connectedEdges: Edge[] }];
  nodeMousemove: [payload: { event: MouseEvent; node: Node; connectedEdges: Edge[] }];
  nodeMouseleave: [payload: { event: MouseEvent; node: Node; connectedEdges: Edge[] }];
}

export interface MiniMapNodeEmits {
  click: [event: MouseEvent];
  dblclick: [event: MouseEvent];
  mouseenter: [event: MouseEvent];
  mousemove: [event: MouseEvent];
  mouseleave: [event: MouseEvent];
}

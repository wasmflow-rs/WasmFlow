import type { PanelPosition } from '@wasmflow-rs/system';
import type { Component } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';
import type { Node } from '../../types/index.js';

export type GetMiniMapNodeAttribute = (node: Node) => string;

export type MiniMapNodeProps = {
  id: string;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  borderRadius?: number;
  class?: ClassValue;
  color?: string;
  shapeRendering?: string;
  strokeColor?: string;
  strokeWidth?: number;
  selected?: boolean;
};

export type MiniMapProps = {
  bgColor?: string;
  nodeColor?: string | GetMiniMapNodeAttribute;
  nodeStrokeColor?: string | GetMiniMapNodeAttribute;
  nodeClass?: string | GetMiniMapNodeAttribute;
  nodeBorderRadius?: number;
  nodeStrokeWidth?: number;
  nodeComponent?: Component<MiniMapNodeProps>;
  maskColor?: string;
  maskStrokeColor?: string;
  maskStrokeWidth?: number;
  position?: PanelPosition;
  class?: ClassValue;
  style?: string;
  ariaLabel?: string | null;
  width?: number;
  height?: number;
  offsetScale?: number;
  pannable?: boolean;
  zoomable?: boolean;
  inversePan?: boolean;
  zoomStep?: number;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;

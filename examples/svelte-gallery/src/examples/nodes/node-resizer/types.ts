import type {
  CoordinateExtent,
  Node,
  OnResize,
  OnResizeEnd,
  OnResizeStart,
  ShouldResize,
} from '@wasmflow-rs/svelte';

export type ResizeNodeData = {
  minWidth?: number;
  maxWidth?: number;
  minHeight?: number;
  maxHeight?: number;
  shouldResize?: ShouldResize;
  onResizeStart?: OnResizeStart;
  onResize?: OnResize;
  onResizeEnd?: OnResizeEnd;
  keepAspectRatio?: boolean;
  label?: string;
  isVisible?: boolean;
  extent?: CoordinateExtent;
};

export type ResizeNode = Node<ResizeNodeData>;

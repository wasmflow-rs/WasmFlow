import {
  ResizeControlVariant,
  type ControlLinePosition,
  type ControlPosition,
  type ResizeControlDirection,
  type ResizeDragEvent,
  type ResizeParams,
  type ResizeParamsWithDirection,
  type ShouldResize,
} from '@wasmflow-rs/system';
import type { Styles } from '../../types';

export {
  ResizeControlVariant,
  type ControlLinePosition,
  type ControlPosition,
  type ResizeControlDirection,
  type ResizeDragEvent,
  type ResizeParams,
  type ResizeParamsWithDirection,
  type ShouldResize,
};

export interface NodeResizerProps {
  nodeId?: string;
  isVisible?: boolean;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  color?: string;
  handleClassName?: string;
  handleStyle?: Styles;
  lineClassName?: string;
  lineStyle?: Styles;
  keepAspectRatio?: boolean;
  autoScale?: boolean;
  shouldResize?: ShouldResize;
}

export interface ResizeControlProps {
  nodeId?: string;
  position?: ControlPosition;
  variant?: ResizeControlVariant | `${ResizeControlVariant}`;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
  color?: string;
  keepAspectRatio?: boolean;
  autoScale?: boolean;
  resizeDirection?: ResizeControlDirection;
  shouldResize?: ShouldResize;
}

export interface NodeResizerEmits {
  resizeStart: [payload: { event: ResizeDragEvent; params: ResizeParams }];
  resize: [payload: { event: ResizeDragEvent; params: ResizeParamsWithDirection }];
  resizeEnd: [payload: { event: ResizeDragEvent; params: ResizeParams }];
}

export type ResizeControlLineProps = Omit<ResizeControlProps, 'position' | 'resizeDirection'> & {
  position?: ControlLinePosition;
};

export interface OnResizeStart {
  event: ResizeDragEvent;
  params: ResizeParams;
}

export interface OnResize {
  event: ResizeDragEvent;
  params: ResizeParamsWithDirection;
}

export interface OnResizeEnd {
  event: ResizeDragEvent;
  params: ResizeParams;
}

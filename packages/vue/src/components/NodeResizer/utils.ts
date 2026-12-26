import { ResizeControlVariant, type ControlPosition } from '@wasmflow-rs/system';

export const DefaultPositions: Record<ResizeControlVariant, ControlPosition> = {
  [ResizeControlVariant.Line]: 'right',
  [ResizeControlVariant.Handle]: 'bottom-right',
};

export const StylingProperty: Record<ResizeControlVariant, string> = {
  [ResizeControlVariant.Line]: 'borderColor',
  [ResizeControlVariant.Handle]: 'backgroundColor',
};

import type { PanelPosition } from '@wasmflow-rs/system';
import type { FitViewOptions } from '../../types';

export interface ControlProps {
  showZoom?: boolean;
  showFitView?: boolean;
  showInteractive?: boolean;
  fitViewOptions?: FitViewOptions;
  position?: PanelPosition;
  orientation?: 'horizontal' | 'vertical';
  ariaLabel?: string;
}

export interface ControlEmits {
  zoomIn: [];
  zoomOut: [];
  fitView: [];
  interactionChange: [active: boolean];
}

export interface ControlButtonProps {
  disabled?: boolean;
  label?: string;
}

export interface ControlButtonEmits {
  click: [event: MouseEvent];
}

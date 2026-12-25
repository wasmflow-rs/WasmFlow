import type { EdgeToolbarAlignX, EdgeToolbarAlignY, EdgeToolbarBaseProps } from '@wasmflow/system';

export type { EdgeToolbarBaseProps };

export interface EdgeToolbarProps {
  edgeId: string;
  x: number;
  y: number;
  isVisible?: boolean;
  alignX?: EdgeToolbarAlignX;
  alignY?: EdgeToolbarAlignY;
}

import type { EdgeToolbarAlignX, EdgeToolbarAlignY } from '@wasmflow/system';

export interface EdgeToolbarProps {
  edgeId: string;
  x: number;
  y: number;
  isVisible?: boolean;
  alignX?: EdgeToolbarAlignX;
  alignY?: EdgeToolbarAlignY;
}

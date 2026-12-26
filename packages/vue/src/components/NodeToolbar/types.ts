import type { Align, Position } from '@wasmflow-rs/system';

export interface NodeToolbarProps {
  nodeId?: string | string[];
  isVisible?: boolean;
  position?: Position;
  offset?: number;
  align?: Align;
}

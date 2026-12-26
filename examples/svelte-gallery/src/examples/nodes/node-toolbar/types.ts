import type { Node, Position } from '@wasmflow-rs/svelte';

export type ToolbarNode = Node<{
  toolbarVisible?: boolean;
  toolbarPosition: Position;
  toolbarAlign?: 'start' | 'center' | 'end';
  label: string;
}>;

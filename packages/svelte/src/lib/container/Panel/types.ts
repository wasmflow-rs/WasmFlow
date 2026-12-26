import type { PanelPosition } from '@wasmflow-rs/system';
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLAttributes } from 'svelte/elements';

export type PanelProps = {
  position?: PanelPosition;
  class?: ClassValue;
  style?: string;
  children?: Snippet;
} & Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'style'>;

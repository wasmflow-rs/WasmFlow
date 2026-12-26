import type { Node } from '@wasmflow-rs/svelte';

export type TextNodeType = Node<{ text: string }, 'text'>;
export type UppercaseNodeType = Node<{ text: string }, 'uppercase'>;
export type ResultNodeType = Node<Record<string, never>, 'result'>;

export type PipelineNode = TextNodeType | UppercaseNodeType | ResultNodeType;

export function isTextNode(
  node: { type?: string; data?: Record<string, unknown> } | null | undefined,
): node is { type: 'text' | 'uppercase'; data: { text: string } } {
  return Boolean(node && (node.type === 'text' || node.type === 'uppercase'));
}

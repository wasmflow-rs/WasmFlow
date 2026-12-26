import type { Component } from 'svelte';
import type { ClassValue, DOMAttributes, HTMLAttributes } from 'svelte/elements';
import type { InternalNodeBase, NodeBase, Position } from '@wasmflow-rs/system';

export type Node<
  NodeData extends Record<string, unknown> = Record<string, unknown>,
  NodeType extends string | undefined = string | undefined,
> = Omit<NodeBase<NodeData, NodeType>, 'style'> & {
  class?: ClassValue;
  style?: string;
  focusable?: boolean;
  ariaRole?: HTMLAttributes<HTMLDivElement>['role'];
  domAttributes?: Omit<
    HTMLAttributes<HTMLDivElement>,
    | 'id'
    | 'style'
    | 'class'
    | 'draggable'
    | 'role'
    | 'aria-label'
    | keyof DOMAttributes<HTMLDivElement>
  >;
};

export type InternalNode<NodeType extends Node = Node> = Omit<
  InternalNodeBase<NodeType & NodeBase>,
  'internals'
> & {
  internals: InternalNodeBase<NodeType & NodeBase>['internals'] & {
    userNode: NodeType;
  };
};

export type NodeProps<NodeType extends Node = Node> = {
  id: string;
  data: NodeType['data'];
  type: NonNullable<NodeType['type']> | string;
  selected: boolean;
  draggable: boolean;
  selectable: boolean;
  connectable: boolean;
  deletable: boolean;
  dragging: boolean;
  zIndex: number;
  width?: number;
  height?: number;
  parentId?: string;
  sourcePosition?: Position;
  targetPosition?: Position;
  dragHandle?: string;
  positionAbsoluteX: number;
  positionAbsoluteY: number;
  isConnectable: boolean;
};

export type NodeTypes = Record<
  string,
  Component<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any
  >
>;

export type BuiltInNode =
  | Node<{ label: string }, 'input' | 'output' | 'default' | undefined>
  | Node<Record<string, never>, 'group'>;

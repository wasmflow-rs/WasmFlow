import { memo, type ReactNode } from 'react';
import { Position } from '@wasmflow-rs/system';
import { Handle } from './Handle';
import type { NodeProps } from '../types';

function DefaultNodeComponent({ data, isConnectable, targetPosition = Position.Top, sourcePosition = Position.Bottom }: NodeProps) {
  return (
    <>
      <Handle type="target" position={targetPosition} isConnectable={isConnectable} />
      {data?.label as ReactNode}
      <Handle type="source" position={sourcePosition} isConnectable={isConnectable} />
    </>
  );
}

function InputNodeComponent({ data, isConnectable, sourcePosition = Position.Bottom }: NodeProps) {
  return (
    <>
      {data?.label as ReactNode}
      <Handle type="source" position={sourcePosition} isConnectable={isConnectable} />
    </>
  );
}

function OutputNodeComponent({ data, isConnectable, targetPosition = Position.Top }: NodeProps) {
  return (
    <>
      <Handle type="target" position={targetPosition} isConnectable={isConnectable} />
      {data?.label as ReactNode}
    </>
  );
}

function GroupNodeComponent() {
  return null;
}

export const DefaultNode = memo(DefaultNodeComponent);
export const InputNode = memo(InputNodeComponent);
export const OutputNode = memo(OutputNodeComponent);
export const GroupNode = memo(GroupNodeComponent);

export const builtinNodeTypes = {
  default: DefaultNode,
  input: InputNode,
  output: OutputNode,
  group: GroupNode,
};

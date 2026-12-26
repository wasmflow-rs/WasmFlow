import type { Component } from 'svelte';
import type { ClassValue, HTMLAttributes, SVGAttributes } from 'svelte/elements';
import type {
  BezierPathOptions,
  EdgeBase,
  EdgeMarkerType,
  EdgePosition,
  SmoothStepPathOptions,
  StepPathOptions,
} from '@wasmflow-rs/system';

import type { Node } from './nodes.js';

export type Edge<
  EdgeData extends Record<string, unknown> = Record<string, unknown>,
  EdgeType extends string | undefined = string | undefined,
> = Omit<EdgeBase<EdgeData, EdgeType>, 'style' | 'label'> & {
  label?: string;
  labelStyle?: string;
  style?: string;
  class?: ClassValue;
  focusable?: boolean;
  ariaRole?: HTMLAttributes<HTMLElement>['role'];
  domAttributes?: Omit<
    SVGAttributes<SVGGElement>,
    'id' | 'style' | 'class' | 'role' | 'aria-label'
  >;
};

export type BaseEdgeProps = {
  id?: string;
  path: string;
  labelX?: number;
  labelY?: number;
  markerStart?: string;
  markerEnd?: string;
  interactionWidth?: number;
  label?: string;
  labelStyle?: string;
  style?: string;
  class?: ClassValue;
} & Omit<SVGAttributes<SVGPathElement>, 'id' | 'd' | 'style' | 'class' | 'markerStart' | 'markerEnd'>;

type SmoothStepEdge<EdgeData extends Record<string, unknown> = Record<string, unknown>> = Edge<
  EdgeData,
  'smoothstep'
> & {
  pathOptions?: SmoothStepPathOptions;
};

type BezierEdge<EdgeData extends Record<string, unknown> = Record<string, unknown>> = Edge<
  EdgeData,
  'default'
> & {
  pathOptions?: BezierPathOptions;
};

type StepEdge<EdgeData extends Record<string, unknown> = Record<string, unknown>> = Edge<
  EdgeData,
  'step'
> & {
  pathOptions?: StepPathOptions;
};

type StraightEdge<EdgeData extends Record<string, unknown> = Record<string, unknown>> = Edge<
  EdgeData,
  'straight'
>;

export type BuiltInEdge = SmoothStepEdge | BezierEdge | StepEdge | StraightEdge;

export type EdgeProps<EdgeType extends Edge = Edge> = Omit<
  EdgeType,
  'sourceHandle' | 'targetHandle' | 'markerStart' | 'markerEnd'
> &
  EdgePosition & {
    type: string;
    markerStart?: string;
    markerEnd?: string;
    sourceHandleId?: string | null;
    targetHandleId?: string | null;
  };

export type EdgeComponentProps = EdgePosition & {
  id?: EdgeProps['id'];
  hidden?: EdgeProps['hidden'];
  deletable?: EdgeProps['deletable'];
  selectable?: EdgeProps['selectable'];
  markerStart?: EdgeProps['markerStart'];
  markerEnd?: EdgeProps['markerEnd'];
  zIndex?: EdgeProps['zIndex'];
  ariaLabel?: EdgeProps['ariaLabel'];
  interactionWidth?: EdgeProps['interactionWidth'];
  label?: EdgeProps['label'];
  labelStyle?: EdgeProps['labelStyle'];
  style?: EdgeProps['style'];
  class?: EdgeProps['class'];
};

export type EdgeComponentWithPathOptions<PathOptions> = EdgeComponentProps & {
  pathOptions?: PathOptions;
};

export type BezierEdgeProps = EdgeComponentWithPathOptions<BezierPathOptions>;
export type SimpleBezierEdgeProps = EdgeComponentProps;
export type SmoothStepEdgeProps = EdgeComponentWithPathOptions<SmoothStepPathOptions>;
export type StepEdgeProps = EdgeComponentWithPathOptions<StepPathOptions>;
export type StraightEdgeProps = Omit<EdgeComponentProps, 'sourcePosition' | 'targetPosition'>;

export type EdgeTypes = Record<
  string,
  Component<
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    any
  >
>;

export type DefaultEdgeOptions = Omit<
  Partial<Edge>,
  'id' | 'source' | 'target' | 'sourceHandle' | 'targetHandle'
> & {
  markerStart?: EdgeMarkerType;
  markerEnd?: EdgeMarkerType;
};

export type EdgeLayouted<EdgeType extends Edge = Edge> = EdgeType &
  EdgePosition & {
    sourceNode?: Node;
    targetNode?: Node;
    sourceHandleId?: string | null;
    targetHandleId?: string | null;
    edge: EdgeType;
  };

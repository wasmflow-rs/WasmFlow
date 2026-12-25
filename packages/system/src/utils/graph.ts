import type {
  CoordinateExtent,
  FitViewOptionsBase,
  FitViewParamsBase,
  InternalNodeBase,
  NodeBase,
  NodeLookup,
  NodeOrigin,
  OnError,
  Rect,
  Transform,
  XYPosition,
} from '../types';
import { defaultFitViewPadding, errorMessages } from './constants';
import {
  boxToRect,
  clampPosition,
  getBoundsOfBoxes,
  getNodeDimensions,
  getRectsOverlappingArea,
  getViewportForBounds,
  isCoordinateExtent,
  nodeToBox,
} from './general';

export function isInternalNodeBase<NodeType extends InternalNodeBase = InternalNodeBase>(
  element: unknown,
): element is NodeType {
  return (
    Boolean(element) &&
    typeof element === 'object' &&
    'id' in (element as object) &&
    'internals' in (element as object) &&
    !('source' in (element as object)) &&
    !('target' in (element as object))
  );
}

export function getNodePositionWithOrigin(node: NodeBase, nodeOrigin: NodeOrigin = [0, 0]): XYPosition {
  const { width, height } = getNodeDimensions(node);
  const origin = node.origin ?? nodeOrigin;
  return {
    x: node.position.x - width * origin[0],
    y: node.position.y - height * origin[1],
  };
}

export type GetInternalNodesBoundsParams<NodeType> = {
  useRelativePosition?: boolean;
  filter?: (node: NodeType) => boolean;
};

export function getInternalNodesBounds<NodeType extends InternalNodeBase>(
  nodeLookup: Map<string, NodeType>,
  params: GetInternalNodesBoundsParams<NodeType> = {},
): Rect {
  let box = { x: Infinity, y: Infinity, x2: -Infinity, y2: -Infinity };
  let hasVisibleNodes = false;

  nodeLookup.forEach((node) => {
    if (params.filter === undefined || params.filter(node)) {
      box = getBoundsOfBoxes(box, nodeToBox(node));
      hasVisibleNodes = true;
    }
  });

  return hasVisibleNodes ? boxToRect(box) : { x: 0, y: 0, width: 0, height: 0 };
}

export function getNodesInside<NodeType extends NodeBase = NodeBase>(
  nodes: Map<string, InternalNodeBase<NodeType>>,
  rect: Rect,
  [tx, ty, tScale]: Transform = [0, 0, 1],
  partially = false,
  excludeNonSelectableNodes = false,
): InternalNodeBase<NodeType>[] {
  const paneX = (rect.x - tx) / tScale;
  const paneY = (rect.y - ty) / tScale;
  const paneWidth = rect.width / tScale;
  const paneHeight = rect.height / tScale;

  const visibleNodes: InternalNodeBase<NodeType>[] = [];

  for (const node of nodes.values()) {
    const { measured, selectable = true, hidden = false } = node;
    if ((excludeNonSelectableNodes && !selectable) || hidden) {
      continue;
    }

    const width = measured.width ?? node.width ?? node.initialWidth ?? 0;
    const height = measured.height ?? node.height ?? node.initialHeight ?? 0;
    const { x, y } = node.internals.positionAbsolute;

    const overlappingArea = getRectsOverlappingArea(paneX, paneY, paneWidth, paneHeight, x, y, width, height);
    const area = width * height;

    const partiallyVisible = partially && overlappingArea > 0;
    const forceInitialRender = !node.internals.handleBounds;
    const isVisible = forceInitialRender || partiallyVisible || overlappingArea >= area;

    if (isVisible || node.dragging) {
      visibleNodes.push(node);
    }
  }

  return visibleNodes;
}

function getFitViewNodes<
  Params extends NodeLookup<InternalNodeBase<NodeBase>>,
  Options extends FitViewOptionsBase<NodeBase>,
>(nodeLookup: Params, options?: Options) {
  const fitViewNodes: NodeLookup = new Map();
  const optionNodeIds = options?.nodes ? new Set(options.nodes.map((node) => node.id)) : null;

  nodeLookup.forEach((n) => {
    let isVisible: boolean;
    if (options?.includeHiddenNodes) {
      const { width, height } = getNodeDimensions(n);
      isVisible = width > 0 && height > 0;
    } else {
      isVisible = Boolean(n.measured.width && n.measured.height && !n.hidden);
    }

    if (isVisible && (!optionNodeIds || optionNodeIds.has(n.id))) {
      fitViewNodes.set(n.id, n);
    }
  });

  return fitViewNodes;
}

export async function fitViewport<
  Params extends FitViewParamsBase<NodeBase>,
  Options extends FitViewOptionsBase<NodeBase>,
>(
  { nodes, width, height, panZoom, minZoom, maxZoom }: Params,
  options?: Omit<Options, 'nodes' | 'includeHiddenNodes'>,
): Promise<boolean> {
  if (nodes.size === 0) {
    return true;
  }

  const nodesToFit = getFitViewNodes(nodes, options as FitViewOptionsBase<NodeBase> | undefined);

  if (nodesToFit.size === 0) {
    return true;
  }

  const bounds = getInternalNodesBounds(nodesToFit);

  const viewport = getViewportForBounds(
    bounds,
    width,
    height,
    options?.minZoom ?? minZoom,
    options?.maxZoom ?? maxZoom,
    options?.padding ?? defaultFitViewPadding,
  );

  return panZoom.setViewport(viewport, {
    duration: options?.duration,
    ease: options?.ease,
    interpolate: options?.interpolate,
  });
}

export function getNodeExtent(
  node: Pick<InternalNodeBase, 'extent' | 'parentId' | 'expandParent'>,
  nodeLookup: NodeLookup,
  nodeExtent?: CoordinateExtent,
  onError?: OnError,
): CoordinateExtent | undefined {
  const parentNode = node.parentId ? nodeLookup.get(node.parentId) : undefined;
  const { x: parentX, y: parentY } = parentNode?.internals.positionAbsolute ?? { x: 0, y: 0 };

  if (node.extent === 'parent') {
    if (node.expandParent) {
      return undefined;
    }

    if (!parentNode) {
      onError?.('005', errorMessages.error005());
      return undefined;
    }
    const { width, height } = getNodeDimensions(parentNode);
    return width && height
      ? [
          [parentX, parentY],
          [parentX + width, parentY + height],
        ]
      : undefined;
  }

  if (parentNode && isCoordinateExtent(node.extent)) {
    return [
      [node.extent[0][0] + parentX, node.extent[0][1] + parentY],
      [node.extent[1][0] + parentX, node.extent[1][1] + parentY],
    ];
  }

  return isCoordinateExtent(node.extent) ? node.extent : nodeExtent;
}

export function calculateNodePosition<NodeType extends NodeBase>({
  nodeId,
  nextPosition,
  nodeLookup,
  nodeOrigin = [0, 0],
  nodeExtent,
  onError,
}: {
  nodeId: string;
  nextPosition: XYPosition;
  nodeLookup: NodeLookup<InternalNodeBase<NodeType>>;
  nodeOrigin?: NodeOrigin;
  nodeExtent?: CoordinateExtent;
  onError?: OnError;
}): { position: XYPosition; positionAbsolute: XYPosition } {
  const node = nodeLookup.get(nodeId)!;
  const parentNode = node.parentId ? nodeLookup.get(node.parentId) : undefined;
  const { x: parentX, y: parentY } = parentNode ? parentNode.internals.positionAbsolute : { x: 0, y: 0 };

  const origin = node.origin ?? nodeOrigin;
  const extent = getNodeExtent(node, nodeLookup, nodeExtent, onError);

  const positionAbsolute = isCoordinateExtent(extent)
    ? clampPosition(nextPosition, extent, node.measured)
    : nextPosition;

  if (node.measured.width === undefined || node.measured.height === undefined) {
    onError?.('015', errorMessages.error015());
  }

  return {
    position: {
      x: positionAbsolute.x - parentX + (node.measured.width ?? 0) * origin[0],
      y: positionAbsolute.y - parentY + (node.measured.height ?? 0) * origin[1],
    },
    positionAbsolute,
  };
}

export function changeParentNode(
  nodeId: string,
  nodeLookup: NodeLookup<InternalNodeBase>,
  parentId: string | null,
  nodeOrigin: NodeOrigin,
  updateNodeCallback: (args: { nodeId: string; parentId: string | null; x: number; y: number }) => void,
): void {
  const node = nodeLookup.get(nodeId);
  if (!node) {
    console.warn(`changeParent: Node "${nodeId}" does not exists`);
    return;
  }

  if (parentId === nodeId) {
    return;
  }

  const childPosition = node.internals.positionAbsolute;
  const childOrigin = node.origin ?? nodeOrigin;
  const childDimensions = getNodeDimensions(node);

  const originCorrection = {
    x: childOrigin[0] * childDimensions.width,
    y: childOrigin[1] * childDimensions.height,
  };

  if (parentId === null) {
    updateNodeCallback({
      nodeId,
      parentId,
      x: childPosition.x + originCorrection.x,
      y: childPosition.y + originCorrection.y,
    });
    return;
  }

  const parentNode = nodeLookup.get(parentId);
  if (!parentNode) {
    console.warn(`changeParent: Parent node "${parentId}" does not exists`);
    return;
  }

  const parentPosition = parentNode.internals.positionAbsolute;
  updateNodeCallback({
    nodeId,
    parentId,
    x: childPosition.x + originCorrection.x - parentPosition.x,
    y: childPosition.y + originCorrection.y - parentPosition.y,
  });
}

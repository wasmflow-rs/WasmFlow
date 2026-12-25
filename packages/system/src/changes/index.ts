import type {
  AddChange,
  DataChange,
  DimensionChange,
  Dimensions,
  EdgeBase,
  EdgeChange,
  ElementChangeType,
  InternalNodeBase,
  NodeBase,
  NodeChange,
  NodeLookup,
  NodeOrigin,
  ParentExpandChild,
  ParentLookup,
  PositionChange,
  RemoveChange,
  ReplaceChange,
  SelectionChange,
  UpdateChange,
  XYPosition,
} from '../types';
import { getWasm } from '../wasm';
import {
  sanitizeEdgeForWasm,
  sanitizeInternalNodeForWasm,
  sanitizeNodeForWasm,
} from '../utils/wasm-sanitize';

type ChangeOfType<ChangeType extends { type: string }, T extends ChangeType['type']> = Extract<
  ChangeType,
  { type: T }
>;

export function selectionChange(id: string, selected: boolean): SelectionChange {
  return { id, type: 'select', selected };
}

export const createSelectionChange = selectionChange;

export function positionChange(id: string, position: XYPosition, dragging?: boolean): PositionChange {
  return { id, type: 'position', position, ...(dragging !== undefined ? { dragging } : {}) };
}

export function dimensionChange(
  id: string,
  dimensions: Dimensions,
  options?: { resizing?: boolean; setAttributes?: boolean | 'width' | 'height' },
): DimensionChange {
  return { id, type: 'dimensions', dimensions, ...options };
}

export function removeChange(id: string): RemoveChange {
  return { id, type: 'remove' };
}

export function addChange<T extends { id: string }>(item: T, index?: number): AddChange<T> {
  return { id: item.id, item, type: 'add', ...(index !== undefined ? { index } : {}) };
}

export function replaceChange<T extends { id: string }>(item: T): ReplaceChange<T> {
  return { id: item.id, item, type: 'replace' };
}

export function updateChange<T extends { id: string }>(id: string, item: Partial<T>): UpdateChange<T> {
  return { id, item, type: 'update' };
}

export function dataChange<Data = Record<string, unknown>>(id: string, data: Data, replace: true): DataChange<Data>;
export function dataChange<Data = Record<string, unknown>>(
  id: string,
  data: Partial<Data>,
  replace?: false,
): DataChange<Data>;
export function dataChange<Data = Record<string, unknown>>(
  id: string,
  data: Partial<Data>,
  replace?: boolean,
): DataChange<Data> {
  return (replace ? { id, type: 'data', data, replace: true } : { id, type: 'data', data }) as DataChange<Data>;
}

export function getSelectionChanges(
  items: Map<string, { id: string; selected?: boolean }>,
  selectedIds: Set<string> = new Set(),
): SelectionChange[] {
  const changes: SelectionChange[] = [];

  for (const [, item] of items) {
    const willBeSelected = selectedIds.has(item.id);

    if (!(item.selected === undefined && !willBeSelected) && item.selected !== willBeSelected) {
      changes.push(selectionChange(item.id, willBeSelected));
    }
  }

  return changes;
}

export function getDeselectionChanges(
  items: Map<string, { id: string; selected?: boolean }>,
  deselectedIds: Set<string> | null = new Set(),
): SelectionChange[] {
  const changes: SelectionChange[] = [];

  for (const [, item] of items) {
    const shouldDeselect = deselectedIds ? deselectedIds.has(item.id) : true;

    if (shouldDeselect && item.selected) {
      changes.push(selectionChange(item.id, false));
    }
  }

  return changes;
}

export function handleParentExpand(
  children: ParentExpandChild[],
  nodeLookup: NodeLookup,
  parentLookup: ParentLookup,
  nodeOrigin: NodeOrigin = [0, 0],
): (DimensionChange | PositionChange)[] {
  const nodesArray = Array.from(nodeLookup.values()).map(sanitizeInternalNodeForWasm);
  const parentsArray = Array.from(parentLookup.entries()).map(([parentId, childMap]) => ({
    parentId,
    childIds: Array.from(childMap.keys()),
  }));
  return getWasm().handleExpandParent(
    children,
    nodesArray,
    parentsArray,
    nodeOrigin,
  ) as (DimensionChange | PositionChange)[];
}

function stripNodeForWasm<T extends NodeBase>(node: T): Record<string, unknown> {
  const { data: _d, style: _s, domAttributes: _da, ...rest } = node as T & Record<string, unknown>;
  return { ...rest, data: {} };
}

function stripEdgeForWasm<T extends EdgeBase>(edge: T): Record<string, unknown> {
  const {
    data: _d,
    label: _l,
    labelStyle: _ls,
    labelBgStyle: _lbs,
    style: _s,
    domAttributes: _da,
    ...rest
  } = edge as T & Record<string, unknown>;
  return rest;
}

function stripExtraKeys<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (
      v === undefined ||
      typeof v === 'function' ||
      typeof v === 'symbol' ||
      k === 'data' ||
      k === 'label' ||
      k === 'labelStyle' ||
      k === 'labelBgStyle' ||
      k === 'style' ||
      k === 'domAttributes'
    ) {
      continue;
    }
    out[k] = v;
  }
  return out;
}

export function applyNodeChanges<NodeType extends NodeBase = NodeBase>(
  changes: NodeChange<NodeType>[],
  nodes: NodeType[],
): NodeType[] {
  if (!changes.length) {
    return nodes;
  }

  const baseExtras = new Map<string, Record<string, unknown>>();
  for (const n of nodes) {
    baseExtras.set(n.id, n as unknown as Record<string, unknown>);
  }

  const itemExtras = new Map<string, Record<string, unknown>>();
  const dataOverrides = new Map<string, { data: unknown; replace: boolean }>();

  const cleanChanges = changes.map((c) => {
    if (c.type === 'add' || c.type === 'replace') {
      itemExtras.set(c.item.id, c.item as unknown as Record<string, unknown>);
      return { ...c, item: stripNodeForWasm(c.item) };
    }
    if (c.type === 'update') {
      itemExtras.set(c.id, { ...(itemExtras.get(c.id) ?? {}), ...(c.item as unknown as Record<string, unknown>) });
      return { ...c, item: stripExtraKeys(c.item as unknown as Record<string, unknown>) };
    }
    if (c.type === 'data') {
      const prev = dataOverrides.get(c.id);
      if (c.replace) {
        dataOverrides.set(c.id, { data: c.data, replace: true });
      } else if (prev?.replace) {
        dataOverrides.set(c.id, {
          data: { ...(prev.data as Record<string, unknown>), ...(c.data as Record<string, unknown>) },
          replace: true,
        });
      } else {
        dataOverrides.set(c.id, {
          data: { ...(prev?.data as Record<string, unknown>), ...(c.data as Record<string, unknown>) },
          replace: false,
        });
      }
      return { ...c, data: {} };
    }
    return c;
  });

  const cleanNodes = nodes.map(sanitizeNodeForWasm);
  const result = getWasm().applyNodeChanges(cleanChanges, cleanNodes) as NodeType[];

  return result.map((node) => {
    const base = baseExtras.get(node.id);
    const over = itemExtras.get(node.id);
    const hydrated: Record<string, unknown> = { ...node };
    for (const field of ['style', 'domAttributes'] as const) {
      if (over && field in over) {
        hydrated[field] = over[field];
      } else if (base && field in base) {
        hydrated[field] = base[field];
      }
    }
    const dataOv = dataOverrides.get(node.id);
    const sourceData = over && 'data' in over ? over.data : base?.data;
    if (dataOv) {
      hydrated.data = dataOv.replace
        ? dataOv.data
        : { ...(sourceData as Record<string, unknown>), ...(dataOv.data as Record<string, unknown>) };
    } else if (sourceData !== undefined) {
      hydrated.data = sourceData;
    }
    return hydrated as NodeType;
  });
}

export function applyEdgeChange<EdgeType extends EdgeBase = EdgeBase>(
  edge: EdgeType,
  change: EdgeChange<EdgeType>,
): void {
  switch (change.type) {
    case 'select': {
      edge.selected = change.selected;
      break;
    }

    case 'update': {
      Object.assign(edge, change.item);
      break;
    }

    case 'data': {
      edge.data = (change.replace ? change.data : { ...edge.data, ...change.data }) as EdgeType['data'];
      break;
    }

    default:
      return;
  }
}

export function applyEdgeChanges<EdgeType extends EdgeBase = EdgeBase>(
  changes: EdgeChange<EdgeType>[],
  edges: EdgeType[],
): EdgeType[] {
  if (!changes.length) {
    return edges;
  }

  const baseExtras = new Map<string, Record<string, unknown>>();
  for (const e of edges) {
    baseExtras.set(e.id, e as unknown as Record<string, unknown>);
  }

  const itemExtras = new Map<string, Record<string, unknown>>();
  const dataOverrides = new Map<string, { data: unknown; replace: boolean }>();

  const cleanChanges = changes.map((c) => {
    if (c.type === 'add' || c.type === 'replace') {
      itemExtras.set(c.item.id, c.item as unknown as Record<string, unknown>);
      return { ...c, item: stripEdgeForWasm(c.item) };
    }
    if (c.type === 'update') {
      itemExtras.set(c.id, { ...(itemExtras.get(c.id) ?? {}), ...(c.item as unknown as Record<string, unknown>) });
      return { ...c, item: stripExtraKeys(c.item as unknown as Record<string, unknown>) };
    }
    if (c.type === 'data') {
      const prev = dataOverrides.get(c.id);
      if (c.replace) {
        dataOverrides.set(c.id, { data: c.data, replace: true });
      } else if (prev?.replace) {
        dataOverrides.set(c.id, {
          data: { ...(prev.data as Record<string, unknown>), ...(c.data as Record<string, unknown>) },
          replace: true,
        });
      } else {
        dataOverrides.set(c.id, {
          data: { ...(prev?.data as Record<string, unknown>), ...(c.data as Record<string, unknown>) },
          replace: false,
        });
      }
      return { ...c, data: {} };
    }
    return c;
  });

  const cleanEdges = edges.map(sanitizeEdgeForWasm);
  const result = getWasm().applyEdgeChanges(cleanChanges, cleanEdges) as EdgeType[];

  return result.map((edge) => {
    const base = baseExtras.get(edge.id);
    const over = itemExtras.get(edge.id);
    const hydrated: Record<string, unknown> = { ...edge };
    for (const field of ['label', 'labelStyle', 'labelBgStyle', 'style', 'domAttributes'] as const) {
      if (over && field in over) {
        hydrated[field] = over[field];
      } else if (base && field in base) {
        hydrated[field] = base[field];
      }
    }
    const dataOv = dataOverrides.get(edge.id);
    const sourceData = over && 'data' in over ? over.data : base?.data;
    if (dataOv) {
      hydrated.data = dataOv.replace
        ? dataOv.data
        : { ...(sourceData as Record<string, unknown>), ...(dataOv.data as Record<string, unknown>) };
    } else if (sourceData !== undefined) {
      hydrated.data = sourceData;
    }
    return hydrated as EdgeType;
  });
}

export class Changeset<
  ElementType extends NodeBase | EdgeBase,
  ChangeType extends ElementChangeType<ElementType>,
> {
  private changeTypes: Partial<Record<ChangeType['type'], boolean>> = {};
  private changeMap = new Map<string, ChangeType[]>();
  private addChanges = new Map<string, ChangeOfType<ChangeType, 'add'>>();

  constructor(private applyFn: (changes: ChangeType[], elements: ElementType[]) => ElementType[]) {}

  add(change: ChangeType | ChangeType[]): void {
    const list = Array.isArray(change) ? change : [change];
    for (const item of list) {
      this.changeTypes[item.type as ChangeType['type']] = true;
      if (item.type === 'add') {
        this.addChanges.set(item.id, item as ChangeOfType<ChangeType, 'add'>);
        continue;
      }
      const arr = this.changeMap.get(item.id);
      if (arr) {
        arr.push(item);
      } else {
        this.changeMap.set(item.id, [item]);
      }
    }
  }

  remove(change: ChangeType): void {
    if (change.type === 'add') {
      if (this.addChanges.get(change.id) === change) {
        this.addChanges.delete(change.id);
      }
      return;
    }

    const changes = this.changeMap.get(change.id);
    if (!changes) {
      return;
    }

    const index = changes.indexOf(change);
    if (index < 0) {
      return;
    }

    if (changes.length === 1) {
      this.changeMap.delete(change.id);
      return;
    }

    changes.splice(index, 1);
  }

  getForElement(elementId: string): ChangeType[] {
    return this.changeMap.get(elementId) ?? [];
  }

  removeForElement(elementId: string): void {
    this.changeMap.delete(elementId);
    this.addChanges.delete(elementId);
  }

  clear(): void {
    this.changeTypes = {};
    this.changeMap.clear();
    this.addChanges.clear();
  }

  isEmpty(): boolean {
    return this.changeMap.size === 0 && this.addChanges.size === 0;
  }

  *[Symbol.iterator](): Iterator<ChangeType> {
    yield* this.addChanges.values();
    for (const changes of this.changeMap.values()) {
      yield* changes;
    }
  }

  getNewElements(): ElementType[] {
    const newElements: ElementType[] = [];
    for (const change of this.addChanges.values()) {
      newElements.push(change.item as ElementType);
    }
    return newElements;
  }

  toArray(): ChangeType[] {
    const out: ChangeType[] = [];
    for (const change of this.addChanges.values()) {
      out.push(change);
    }
    for (const arr of this.changeMap.values()) {
      for (const change of arr) {
        out.push(change);
      }
    }
    return out;
  }

  getByType<T extends ChangeType['type']>(changeType: T): ChangeOfType<ChangeType, T>[] {
    if (this.changeTypes[changeType]) {
      if (changeType === 'add') {
        return Array.from(this.addChanges.values()) as unknown as ChangeOfType<ChangeType, T>[];
      }

      const changesOfType: ChangeOfType<ChangeType, T>[] = [];
      for (const changes of this.changeMap.values()) {
        for (const change of changes) {
          if (change.type === changeType) {
            changesOfType.push(change as ChangeOfType<ChangeType, T>);
          }
        }
      }
      return changesOfType;
    }
    return [];
  }

  applyTo(elements: ElementType[]): ElementType[] {
    return this.applyFn(this.toArray(), elements);
  }
}

export class NodeChangeset<NodeType extends NodeBase = NodeBase> extends Changeset<
  NodeType,
  NodeChange<NodeType>
> {
  constructor(changes?: NodeChange<NodeType>[]) {
    super((ch, els) => applyNodeChanges(ch, els));
    if (changes) {
      this.add(changes);
    }
  }

  getForNode(nodeId: string): NodeChange<NodeType>[] {
    return this.getForElement(nodeId);
  }

  removeForNode(nodeId: string): void {
    this.removeForElement(nodeId);
  }

  getNewNodes(): NodeType[] {
    return this.getNewElements();
  }
}

export class EdgeChangeset<EdgeType extends EdgeBase = EdgeBase> extends Changeset<
  EdgeType,
  EdgeChange<EdgeType>
> {
  constructor(changes?: EdgeChange<EdgeType>[]) {
    super((ch, els) => applyEdgeChanges(ch, els));
    if (changes) {
      this.add(changes);
    }
  }

  getForEdge(edgeId: string): EdgeChange<EdgeType>[] {
    return this.getForElement(edgeId);
  }

  removeForEdge(edgeId: string): void {
    this.removeForElement(edgeId);
  }

  getNewEdges(): EdgeType[] {
    return this.getNewElements();
  }
}

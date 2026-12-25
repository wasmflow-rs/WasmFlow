import type {
  AddChange,
  DataChange,
  DimensionChange,
  Dimensions,
  EdgeBase,
  EdgeChange,
  NodeBase,
  NodeChange,
  PositionChange,
  RemoveChange,
  ReplaceChange,
  SelectionChange,
  UpdateChange,
  XYPosition,
} from '../types';
import { getWasm } from '../wasm';

export function selectionChange(id: string, selected: boolean): SelectionChange {
  return { id, type: 'select', selected };
}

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

export function dataChange<Data = Record<string, unknown>>(
  id: string,
  data: Partial<Data>,
  replace?: boolean,
): DataChange<Data> {
  return (replace ? { id, type: 'data', data, replace: true } : { id, type: 'data', data }) as DataChange<Data>;
}

export function applyNodeChanges<NodeType extends NodeBase = NodeBase>(
  changes: NodeChange<NodeType>[],
  nodes: NodeType[],
): NodeType[] {
  if (!changes.length) {
    return nodes;
  }
  return getWasm().applyNodeChanges(changes, nodes) as NodeType[];
}

export function applyEdgeChanges<EdgeType extends EdgeBase = EdgeBase>(
  changes: EdgeChange<EdgeType>[],
  edges: EdgeType[],
): EdgeType[] {
  if (!changes.length) {
    return edges;
  }
  return getWasm().applyEdgeChanges(changes, edges) as EdgeType[];
}

export class Changeset<
  ElementType extends NodeBase | EdgeBase,
  ChangeType extends NodeChange<NodeBase> | EdgeChange<EdgeBase>,
> {
  private changeMap = new Map<string, ChangeType[]>();
  private addChanges = new Map<string, AddChange<ElementType>>();

  constructor(private applyFn: (changes: ChangeType[], elements: ElementType[]) => ElementType[]) {}

  add(change: ChangeType | ChangeType[]): void {
    const list = Array.isArray(change) ? change : [change];
    for (const item of list) {
      if (item.type === 'add') {
        this.addChanges.set(item.id, item as AddChange<ElementType>);
      } else {
        const arr = this.changeMap.get(item.id);
        if (arr) {
          arr.push(item);
        } else {
          this.changeMap.set(item.id, [item]);
        }
      }
    }
  }

  getForElement(id: string): ChangeType[] {
    return this.changeMap.get(id) ?? [];
  }

  removeForElement(id: string): void {
    this.changeMap.delete(id);
    this.addChanges.delete(id);
  }

  clear(): void {
    this.changeMap.clear();
    this.addChanges.clear();
  }

  isEmpty(): boolean {
    return this.changeMap.size === 0 && this.addChanges.size === 0;
  }

  toArray(): ChangeType[] {
    const out: ChangeType[] = [...(this.addChanges.values() as unknown as ChangeType[])];
    for (const arr of this.changeMap.values()) {
      out.push(...arr);
    }
    return out;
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
}

type ElementData = { id: string; type?: string; data?: unknown };

/**
 * Collects the `id`, `type` and `data` of the elements (nodes or edges) with the given ids.
 */
export function getElementsData<ElementType extends ElementData>(
  ids: string | string[] | null | undefined,
  getElement: (id: string) => ElementType | undefined,
): Pick<ElementType, 'id' | 'type' | 'data'> | Pick<ElementType, 'id' | 'type' | 'data'>[] | null {
  const isArrayOfIds = Array.isArray(ids);
  const data: Pick<ElementType, 'id' | 'type' | 'data'>[] = [];

  for (const id of isArrayOfIds ? ids : ids != null ? [ids] : []) {
    const element = getElement(id);

    if (element) {
      data.push({ id: element.id, type: element.type, data: element.data });
    }
  }

  return isArrayOfIds ? data : (data[0] ?? null);
}

/**
 * Compares the `id`, `type` and `data` of one or multiple elements (nodes or edges).
 */
export function shallowElementData(
  a: ElementData | ElementData[] | null,
  b: ElementData | ElementData[] | null,
): boolean {
  if (a === null || b === null) {
    return false;
  }

  const _a = Array.isArray(a) ? a : [a];
  const _b = Array.isArray(b) ? b : [b];

  if (_a.length !== _b.length) {
    return false;
  }

  for (let i = 0; i < _a.length; i++) {
    if (_a[i].id !== _b[i].id || _a[i].type !== _b[i].type || !Object.is(_a[i].data, _b[i].data)) {
      return false;
    }
  }

  return true;
}

/** @deprecated Use `shallowElementData` instead. */
export const shallowNodeData = shallowElementData;

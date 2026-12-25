export function getElementsData(ids, lookup) {
    if (ids === null || ids === undefined) {
        return null;
    }
    if (Array.isArray(ids)) {
        const out = [];
        for (const id of ids) {
            const el = lookup(id);
            if (el) {
                out.push({ id: el.id, data: el.data, type: el.type });
            }
        }
        return out;
    }
    const el = lookup(ids);
    if (!el) {
        return null;
    }
    return { id: el.id, data: el.data, type: el.type };
}
export function shallowElementData(a, b) {
    if (a === b)
        return true;
    if (a === null || b === null || a === undefined || b === undefined)
        return false;
    if (Array.isArray(a) && Array.isArray(b)) {
        if (a.length !== b.length)
            return false;
        for (let i = 0; i < a.length; i++) {
            if (!shallowElementItem(a[i], b[i]))
                return false;
        }
        return true;
    }
    if (Array.isArray(a) || Array.isArray(b))
        return false;
    return shallowElementItem(a, b);
}
function shallowElementItem(a, b) {
    if (a === b)
        return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object')
        return false;
    const oa = a;
    const ob = b;
    return oa.id === ob.id && oa.type === ob.type && oa.data === ob.data;
}

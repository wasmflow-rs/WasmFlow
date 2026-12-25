import { isEdgeBase, isNodeBase } from '@wasmflow/system';
export { addEdge, reconnectEdge } from './edges.js';
export { getElementsData, shallowElementData } from './data.js';
export { matchesKeyDefinitions, isModifierReleased, normalizeKeyDefinitions } from './keyboard.js';
export { mergeStyles, toStyleString, toEngineNode, toEngineEdge, getMarkerUrl } from './style.js';
export function isNode(element) {
    return isNodeBase(element);
}
export function isEdge(element) {
    return isEdgeBase(element);
}
export function areConnectionMapsEqual(a, b) {
    if (a === b)
        return true;
    if (a.size !== b.size)
        return false;
    for (const key of a.keys()) {
        if (!b.has(key))
            return false;
    }
    return true;
}
export function handleConnectionChange(current, previous, cb) {
    if (!cb)
        return;
    const changed = [];
    for (const [key, val] of current) {
        if (!previous.has(key)) {
            changed.push(val);
        }
    }
    if (changed.length > 0) {
        cb(changed);
    }
}

import { addChange, dataChange, getNodesBounds as getNodesBoundsSystem, pointToRendererPoint, positionChange, removeChange, rendererPointToPoint, replaceChange, updateChange, } from '@wasmflow/system';
import { useSvelteFlowStore } from '../store/index.js';
import { isEdge, isNode, toEngineNode } from '../utils/index.js';
function isRectObject(value) {
    return (Boolean(value) &&
        typeof value === 'object' &&
        'x' in value &&
        'y' in value &&
        'width' in value &&
        'height' in value);
}
export function useSvelteFlow() {
    const store = useSvelteFlowStore();
    const getInternalNode = (id) => store.nodeLookup.get(id);
    function getNodeRect(nodeOrRect) {
        if (isRectObject(nodeOrRect))
            return nodeOrRect;
        const internal = store.nodeLookup.get(nodeOrRect.id);
        if (!internal)
            return null;
        return {
            x: internal.internals.positionAbsolute.x,
            y: internal.internals.positionAbsolute.y,
            width: internal.measured?.width ?? internal.width ?? 0,
            height: internal.measured?.height ?? internal.height ?? 0,
        };
    }
    function updateNode(id, nodeUpdate, options = { replace: false }) {
        const node = store.nodeLookup.get(id)?.internals.userNode;
        if (!node)
            return;
        const nextNode = typeof nodeUpdate === 'function' ? nodeUpdate(node) : nodeUpdate;
        const changes = [];
        if (options.replace && isNode(nextNode)) {
            changes.push(replaceChange(nextNode));
        }
        else {
            const { position, data, ...rest } = nextNode;
            if (position && (position.x !== node.position.x || position.y !== node.position.y)) {
                changes.push(positionChange(id, position));
            }
            if (data && data !== node.data) {
                changes.push(dataChange(id, data, true));
            }
            if (Object.keys(rest).length > 0) {
                changes.push(updateChange(id, rest));
            }
        }
        store.queueNodeChanges(changes);
    }
    function updateEdge(id, edgeUpdate, options = { replace: false }) {
        const edge = store.edgeLookup.get(id);
        if (!edge)
            return;
        const nextEdge = typeof edgeUpdate === 'function' ? edgeUpdate(edge) : edgeUpdate;
        const changes = [];
        if (options.replace && isEdge(nextEdge)) {
            changes.push(replaceChange(nextEdge));
        }
        else {
            const { data, ...rest } = nextEdge;
            if (data && data !== edge.data) {
                changes.push(dataChange(id, data, true));
            }
            if (Object.keys(rest).length > 0) {
                changes.push(updateChange(id, rest));
            }
        }
        store.queueEdgeChanges(changes);
    }
    return {
        zoomIn: (options) => store.zoomIn(options),
        zoomOut: (options) => store.zoomOut(options),
        getInternalNode,
        getNode: (id) => getInternalNode(id)?.internals.userNode,
        getNodes: (ids) => ids === undefined
            ? store.nodes
            : ids.map((id) => store.nodeLookup.get(id)?.internals.userNode).filter((n) => Boolean(n)),
        getEdge: (id) => store.edgeLookup.get(id),
        getEdges: (ids) => ids === undefined
            ? store.edges
            : ids.map((id) => store.edgeLookup.get(id)).filter((e) => Boolean(e)),
        setZoom: (zoomLevel, options) => store.setZoom(zoomLevel, options),
        getZoom: () => store.viewport.zoom,
        setViewport: (nextViewport, options) => store.setViewport(nextViewport, options),
        getViewport: () => ({ x: store.viewport.x, y: store.viewport.y, zoom: store.viewport.zoom }),
        setCenter: (x, y, options) => store.setCenter(x, y, options),
        fitView: (options) => store.fitView(options),
        fitBounds: (bounds, options) => store.fitBounds(bounds, options),
        getIntersectingNodes: (nodeOrRect, partially = true, nodesToIntersect) => {
            const area = getNodeRect(nodeOrRect);
            if (!area)
                return [];
            const excludeId = isRectObject(nodeOrRect) ? null : nodeOrRect.id;
            const ids = new Set(store.engine.getIntersectingNodeIds(area, partially, excludeId));
            const source = nodesToIntersect ?? store.nodes;
            return source.filter((n) => ids.has(n.id));
        },
        isNodeIntersecting: (nodeOrRect, area, partially = true) => {
            const rect = getNodeRect(nodeOrRect);
            if (!rect)
                return false;
            return store.engine.isRectIntersecting(rect, area, partially);
        },
        deleteElements: async ({ nodes: nodesToRemove = [], edges: edgesToRemove = [], }) => {
            const raw = store.engine.deleteElements(nodesToRemove.map((n) => n.id), edgesToRemove.map((e) => e.id));
            let matchingNodes = raw.nodes
                .map((n) => store.nodeLookup.get(n.id)?.internals.userNode)
                .filter((n) => Boolean(n));
            let matchingEdges = raw.edges
                .map((e) => store.edgeLookup.get(e.id))
                .filter((e) => Boolean(e));
            if (store.onbeforedelete && (matchingNodes.length > 0 || matchingEdges.length > 0)) {
                const res = await store.onbeforedelete({ nodes: matchingNodes, edges: matchingEdges });
                if (res === false) {
                    return { deletedNodes: [], deletedEdges: [] };
                }
                if (typeof res === 'object') {
                    matchingNodes = res.nodes;
                    matchingEdges = res.edges;
                }
            }
            if (matchingNodes.length > 0) {
                store.queueNodeChanges(matchingNodes.map((n) => removeChange(n.id)));
            }
            if (matchingEdges.length > 0) {
                store.queueEdgeChanges(matchingEdges.map((e) => removeChange(e.id)));
            }
            if (matchingNodes.length > 0 || matchingEdges.length > 0) {
                store.ondelete?.({ nodes: matchingNodes, edges: matchingEdges });
            }
            return { deletedNodes: matchingNodes, deletedEdges: matchingEdges };
        },
        screenToFlowPosition: (position, options = { snapToGrid: true }) => {
            const bounds = store.domNode?.getBoundingClientRect();
            const corrected = {
                x: position.x - (bounds?.left ?? 0),
                y: position.y - (bounds?.top ?? 0),
            };
            const useSnap = Boolean(options.snapToGrid && store.snapGrid);
            return pointToRendererPoint(corrected, [store.viewport.x, store.viewport.y, store.viewport.zoom], useSnap, store.snapGrid ?? [1, 1]);
        },
        flowToScreenPosition: (position) => {
            const bounds = store.domNode?.getBoundingClientRect();
            const pt = rendererPointToPoint(position, [store.viewport.x, store.viewport.y, store.viewport.zoom]);
            return {
                x: pt.x + (bounds?.left ?? 0),
                y: pt.y + (bounds?.top ?? 0),
            };
        },
        addNodes: (payload) => {
            const list = Array.isArray(payload) ? payload : [payload];
            store.queueNodeChanges(list.map((n) => addChange(n)));
        },
        addEdges: (payload) => {
            const list = Array.isArray(payload) ? payload : [payload];
            store.queueEdgeChanges(list.map((e) => addChange(e)));
        },
        updateNode,
        updateNodeData: (id, dataUpdate, options) => {
            const node = store.nodeLookup.get(id)?.internals.userNode;
            if (!node)
                return;
            const nextData = typeof dataUpdate === 'function' ? dataUpdate(node) : dataUpdate;
            store.queueNodeChanges([
                (options?.replace
                    ? dataChange(id, nextData, true)
                    : dataChange(id, nextData, false)),
            ]);
        },
        changeParent: (nodeId, parentId) => {
            const next = store.engine.changeParent(nodeId, parentId);
            if (next) {
                updateNode(nodeId, {
                    parentId: parentId ?? undefined,
                    position: { x: next.x, y: next.y },
                });
            }
        },
        updateEdge,
        updateEdgeData: (id, dataUpdate, options) => {
            const edge = store.edgeLookup.get(id);
            if (!edge)
                return;
            const nextData = typeof dataUpdate === 'function' ? dataUpdate(edge) : dataUpdate;
            store.queueEdgeChanges([
                (options?.replace
                    ? dataChange(id, nextData, true)
                    : dataChange(id, nextData, false)),
            ]);
        },
        toObject: () => ({
            nodes: store.nodes.map((n) => ({ ...n, position: { ...n.position } })),
            edges: store.edges.map((e) => ({ ...e })),
            viewport: { x: store.viewport.x, y: store.viewport.y, zoom: store.viewport.zoom },
        }),
        getNodesBounds: (targets) => {
            const resolved = targets
                .map((t) => {
                if (typeof t === 'string')
                    return store.nodeLookup.get(t)?.internals.userNode;
                return 'internals' in t ? t.internals.userNode : t;
            })
                .filter((n) => Boolean(n))
                .map(toEngineNode);
            return getNodesBoundsSystem(resolved, { nodeOrigin: store.nodeOrigin });
        },
        getNodeConnections: ({ type, handleId, nodeId, }) => store.getNodeConnections({ type, handleId, nodeId }),
    };
}

import { addChange, applyEdgeChanges, applyNodeChanges, ConnectionLineType, ConnectionMode, defaultAriaLabelConfig, EdgeChangeset, getDimensions, getHandleBounds, getViewportForBounds, infiniteExtent, NodeChangeset, PanOnScrollMode, selectionChange, SelectionMode, WasmFlowEngine, } from '@wasmflow/system';
import { addEdge as addEdgeUtil, toEngineEdge, toEngineNode } from '../utils/index.js';
let storeCounter = 0;
export const idleConnection = {
    inProgress: false,
    isValid: null,
    from: null,
    fromHandle: null,
    fromPosition: null,
    fromNode: null,
    to: null,
    toHandle: null,
    toPosition: null,
    toNode: null,
    pointer: null,
};
function mergeNodeResults(prevNodes, applied, changes) {
    const prevById = new Map();
    for (const n of prevNodes)
        prevById.set(n.id, n);
    const addedOrReplaced = new Map();
    for (const c of changes) {
        if (c.type === 'add' || c.type === 'replace') {
            addedOrReplaced.set(c.id, c.item);
        }
        else if (c.type === 'update') {
            addedOrReplaced.set(c.id, { ...(addedOrReplaced.get(c.id) ?? {}), ...c.item });
        }
    }
    return applied.map((base) => {
        const prev = prevById.get(base.id);
        const patch = addedOrReplaced.get(base.id);
        const merged = { ...(prev ?? {}), ...base, ...(patch ?? {}) };
        merged.position = base.position;
        merged.data = base.data;
        if (base.measured)
            merged.measured = base.measured;
        if (base.selected !== undefined)
            merged.selected = base.selected;
        if (base.dragging !== undefined)
            merged.dragging = base.dragging;
        if (base.width !== undefined)
            merged.width = base.width;
        if (base.height !== undefined)
            merged.height = base.height;
        return merged;
    });
}
function mergeEdgeResults(prevEdges, applied, changes) {
    const prevById = new Map();
    for (const e of prevEdges)
        prevById.set(e.id, e);
    const addedOrReplaced = new Map();
    for (const c of changes) {
        if (c.type === 'add' || c.type === 'replace') {
            addedOrReplaced.set(c.id, c.item);
        }
        else if (c.type === 'update') {
            addedOrReplaced.set(c.id, { ...(addedOrReplaced.get(c.id) ?? {}), ...c.item });
        }
    }
    return applied.map((base) => {
        const prev = prevById.get(base.id);
        const patch = addedOrReplaced.get(base.id);
        const merged = { ...(prev ?? {}), ...base, ...(patch ?? {}) };
        if (base.data !== undefined)
            merged.data = base.data;
        if (base.selected !== undefined)
            merged.selected = base.selected;
        if (patch && 'label' in patch)
            merged.label = patch.label;
        else if (prev && prev.label !== undefined)
            merged.label = prev.label;
        return merged;
    });
}
function sanitizeNodeChange(change) {
    if (change.type === 'add' || change.type === 'replace') {
        return { ...change, item: toEngineNode(change.item) };
    }
    if (change.type === 'update') {
        const { style: _s, class: _c, domAttributes: _d, ariaRole: _a, ...rest } = change.item;
        return { ...change, item: rest };
    }
    return change;
}
function sanitizeEdgeChange(change) {
    if (change.type === 'add' || change.type === 'replace') {
        return { ...change, item: toEngineEdge(change.item) };
    }
    if (change.type === 'update') {
        const { style: _s, class: _c, domAttributes: _d, ariaRole: _a, ...rest } = change.item;
        return { ...change, item: rest };
    }
    return change;
}
export function createSvelteFlowStore(options = {}) {
    const flowId = options.id ?? `wf-${++storeCounter}`;
    const engine = new WasmFlowEngine(undefined);
    let destroyed = false;
    let nodes = $state.raw([]);
    let edges = $state.raw([]);
    let internalNodes = $state.raw([]);
    let nodeLookup = $state.raw(new Map());
    let edgeLookup = $state.raw(new Map());
    let visibleNodeIds = $state.raw([]);
    let visibleEdgeIds = $state.raw([]);
    let edgeGeometries = $state.raw(new Map());
    let viewport = $state.raw(options.initialViewport ? { ...options.initialViewport } : { x: 0, y: 0, zoom: 1 });
    let width = $state(0);
    let height = $state(0);
    let domNode = $state.raw(null);
    let paneNode = $state.raw(null);
    let panZoom = $state.raw(null);
    let nodeTypes = $state.raw({});
    let edgeTypes = $state.raw({});
    let defaultEdgeOptions = $state.raw(undefined);
    let defaultMarkerColor = $state('#b1b1b7');
    let minZoom = $state(0.5);
    let maxZoom = $state(2);
    let translateExtent = $state.raw(infiniteExtent);
    let nodeExtent = $state.raw(infiniteExtent);
    let nodeOrigin = $state.raw([0, 0]);
    let snapGrid = $state.raw(undefined);
    let nodesDraggable = $state(true);
    let nodesConnectable = $state(true);
    let nodesFocusable = $state(true);
    let edgesFocusable = $state(true);
    let elementsSelectable = $state(true);
    let selectNodesOnDrag = $state(true);
    let elevateNodesOnSelect = $state(true);
    let elevateEdgesOnSelect = $state(true);
    let zIndexMode = $state('basic');
    let onlyRenderVisibleElements = $state(false);
    let autoPanOnConnect = $state(true);
    let autoPanOnNodeDrag = $state(true);
    let autoPanOnSelection = $state(true);
    let autoPanSpeed = $state(15);
    let autoPanOnNodeFocus = $state(true);
    let nodeDragThreshold = $state(1);
    let paneDragThreshold = $state(1);
    let connectionDragThreshold = $state(1);
    let connectionRadius = $state(20);
    let connectionMode = $state(ConnectionMode.Strict);
    let connectionLineType = $state(ConnectionLineType.Bezier);
    let connectionLineComponent = $state.raw(undefined);
    let connectionLineStyle = $state(undefined);
    let connectionLineContainerStyle = $state(undefined);
    let clickConnect = $state(false);
    let disableKeyboardA11y = $state(false);
    let noDragClass = $state('nodrag');
    let noWheelClass = $state('nowheel');
    let noPanClass = $state('nopan');
    let selectionMode = $state(SelectionMode.Full);
    let selectionOnDrag = $state(false);
    let panOnDrag = $state.raw(true);
    let panOnScroll = $state(false);
    let panOnScrollMode = $state(PanOnScrollMode.Free);
    let panOnScrollSpeed = $state(0.5);
    let preventScrolling = $state(true);
    let zoomOnScroll = $state(true);
    let zoomOnPinch = $state(true);
    let zoomOnDoubleClick = $state(true);
    let ariaLabelConfig = $state.raw({ ...defaultAriaLabelConfig });
    let ariaLiveMessage = $state('');
    let proOptions = $state.raw(undefined);
    let connection = $state.raw(idleConnection);
    let clickStartHandle = $state.raw(null);
    let selectionRect = $state.raw(null);
    let selectionRectMode = $state(null);
    let userSelectionActive = $state(false);
    let nodesSelectionActive = $state(false);
    let multiSelectionActive = $state(false);
    let panActivationKeyPressed = $state(false);
    let zoomActivationKeyPressed = $state(false);
    let selectionKeyPressed = $state(false);
    let dragging = $state(false);
    let nodesInitialized = $state(false);
    let viewportInitialized = $state(false);
    const selectionChangeHandlers = new Map();
    let lastSelectedNodeKey = '';
    let lastSelectedEdgeKey = '';
    function rebuildNodeLookup(currentNodes) {
        const userById = new Map();
        for (const n of currentNodes)
            userById.set(n.id, n);
        const engineInternals = engine.getInternalNodes();
        const nextLookup = new Map();
        const nextInternals = [];
        for (const raw of engineInternals) {
            const userNode = userById.get(raw.id);
            if (!userNode)
                continue;
            const wrapped = {
                ...userNode,
                measured: raw.measured ?? userNode.measured ?? {},
                internals: {
                    ...raw.internals,
                    userNode,
                },
            };
            nextLookup.set(wrapped.id, wrapped);
            nextInternals.push(wrapped);
        }
        internalNodes = nextInternals;
        nodeLookup = nextLookup;
    }
    function notifySelectionChangeIfNeeded() {
        const selectedNodes = nodes.filter((n) => n.selected);
        const selectedEdges = edges.filter((e) => e.selected);
        const nKey = selectedNodes.map((n) => n.id).sort().join('\0');
        const eKey = selectedEdges.map((e) => e.id).sort().join('\0');
        if (nKey === lastSelectedNodeKey && eKey === lastSelectedEdgeKey) {
            return;
        }
        lastSelectedNodeKey = nKey;
        lastSelectedEdgeKey = eKey;
        nodesSelectionActive = selectedNodes.length > 1;
        const payload = { nodes: selectedNodes, edges: selectedEdges };
        store.onselectionchange?.(payload);
        for (const handler of selectionChangeHandlers.values()) {
            handler(payload);
        }
    }
    function refreshEdgeGeometries() {
        if (destroyed)
            return;
        const nextVisibleEdges = engine.getVisibleEdgeIds(onlyRenderVisibleElements);
        const geomList = engine.getEdgeGeometries(onlyRenderVisibleElements);
        const nextGeoms = new Map();
        for (const g of geomList) {
            nextGeoms.set(g.id, g);
        }
        visibleEdgeIds = nextVisibleEdges;
        edgeGeometries = nextGeoms;
    }
    function refreshVisibility() {
        if (destroyed)
            return;
        visibleNodeIds = engine.getVisibleNodeIds(onlyRenderVisibleElements);
        refreshEdgeGeometries();
    }
    function syncEngineOptions() {
        if (destroyed)
            return;
        engine.updateOptions({
            nodeOrigin,
            nodeExtent,
            translateExtent,
            minZoom,
            maxZoom,
            elevateNodesOnSelect,
            elevateEdgesOnSelect,
            zIndexMode,
            connectionMode,
            snapToGrid: Boolean(snapGrid),
            snapGrid: snapGrid ?? [15, 15],
            nodesDraggable,
            onlyRenderVisibleElements,
            autoPanSpeed,
            autoPanOnNodeDrag,
            autoPanOnConnect,
            nodeDragThreshold,
            connectionRadius,
            defaultEdgeType: defaultEdgeOptions?.type,
        });
    }
    function setNodes(nextNodes) {
        if (destroyed)
            return;
        const adopt = engine.setNodes(nextNodes.map(toEngineNode));
        nodes = nextNodes;
        rebuildNodeLookup(nextNodes);
        visibleNodeIds = engine.getVisibleNodeIds(onlyRenderVisibleElements);
        nodesInitialized = adopt.nodesInitialized;
        refreshEdgeGeometries();
        notifySelectionChangeIfNeeded();
    }
    function setEdges(nextEdges) {
        if (destroyed)
            return;
        const normalized = defaultEdgeOptions
            ? nextEdges.map((e) => ({ ...defaultEdgeOptions, ...e }))
            : nextEdges;
        engine.setEdges(normalized.map(toEngineEdge));
        const nextLookup = new Map();
        for (const e of normalized) {
            nextLookup.set(e.id, e);
        }
        edges = normalized;
        edgeLookup = nextLookup;
        refreshEdgeGeometries();
        notifySelectionChangeIfNeeded();
    }
    function applyViewportResult(next) {
        viewport = { x: next.x, y: next.y, zoom: next.zoom };
        refreshVisibility();
    }
    async function setViewport(nextViewport, opts) {
        if (destroyed)
            return false;
        const target = {
            x: nextViewport.x ?? viewport.x,
            y: nextViewport.y ?? viewport.y,
            zoom: nextViewport.zoom ?? viewport.zoom,
        };
        if (panZoom) {
            return panZoom.setViewport(target, opts);
        }
        const constrained = engine.setViewport(target);
        applyViewportResult(constrained);
        return true;
    }
    function queueNodeChanges(changes) {
        if (!changes.length || destroyed)
            return;
        const changeset = new NodeChangeset(changes);
        store.onnodeschange?.(changeset);
        const remaining = changeset.toArray();
        if (!remaining.length)
            return;
        const applied = applyNodeChanges(remaining.map(sanitizeNodeChange), nodes.map(toEngineNode));
        const nextNodes = mergeNodeResults(nodes, applied, remaining);
        setNodes(nextNodes);
    }
    function queueEdgeChanges(changes) {
        if (!changes.length || destroyed)
            return;
        const changeset = new EdgeChangeset(changes);
        store.onedgeschange?.(changeset);
        const remaining = changeset.toArray();
        if (!remaining.length)
            return;
        const applied = applyEdgeChanges(remaining.map(sanitizeEdgeChange), edges.map(toEngineEdge));
        const nextEdges = mergeEdgeResults(edges, applied, remaining);
        setEdges(nextEdges);
    }
    function addEdge(edge) {
        const next = addEdgeUtil(edge, edges);
        if (next !== edges) {
            setEdges(next);
        }
    }
    function updateNodeMeasurements(items) {
        if (!items.length || destroyed)
            return;
        engine.updateNodeMeasurements(items.map((item) => ({
            ...item,
            force: Boolean(item.force),
        })));
        rebuildNodeLookup(nodes);
        const metrics = engine.getMetrics();
        nodesInitialized = metrics.nodesInitialized;
        visibleNodeIds = engine.getVisibleNodeIds(onlyRenderVisibleElements);
        refreshEdgeGeometries();
    }
    function updateNodeInternals(updates) {
        if (!updates.size || destroyed)
            return;
        const batch = [];
        for (const update of updates.values()) {
            const dims = getDimensions(update.nodeElement);
            const nodeBounds = update.nodeElement.getBoundingClientRect();
            const source = getHandleBounds('source', update.nodeElement, nodeBounds, viewport.zoom, update.id);
            const target = getHandleBounds('target', update.nodeElement, nodeBounds, viewport.zoom, update.id);
            batch.push({
                id: update.id,
                width: dims.width,
                height: dims.height,
                handleBounds: { source, target },
                force: Boolean(update.force),
            });
        }
        updateNodeMeasurements(batch);
    }
    function updateNodePositions(dragItems, isDragging = false) {
        if (!dragItems.length || destroyed)
            return;
        const changes = dragItems.map((item) => ({
            id: item.id,
            type: 'position',
            position: item.position,
            positionAbsolute: item.positionAbsolute,
            dragging: isDragging,
        }));
        queueNodeChanges(changes);
    }
    function unselectNodesAndEdges(params) {
        const nodesToUnselect = params?.nodes ?? nodes.filter((n) => n.selected);
        const edgesToUnselect = params?.edges ?? edges.filter((e) => e.selected);
        if (nodesToUnselect.length) {
            queueNodeChanges(nodesToUnselect.map((n) => selectionChange(n.id, false)));
        }
        if (edgesToUnselect.length) {
            queueEdgeChanges(edgesToUnselect.map((e) => selectionChange(e.id, false)));
        }
        nodesSelectionActive = false;
    }
    function addSelectedNodes(ids) {
        const idSet = new Set(ids);
        const changes = [];
        for (const n of nodes) {
            const shouldSelect = idSet.has(n.id) || (multiSelectionActive && Boolean(n.selected));
            if (Boolean(n.selected) !== shouldSelect) {
                changes.push(selectionChange(n.id, shouldSelect));
            }
        }
        if (changes.length)
            queueNodeChanges(changes);
        if (!multiSelectionActive) {
            const edgeChanges = edges
                .filter((e) => e.selected)
                .map((e) => selectionChange(e.id, false));
            if (edgeChanges.length)
                queueEdgeChanges(edgeChanges);
        }
    }
    function addSelectedEdges(ids) {
        const idSet = new Set(ids);
        const changes = [];
        for (const e of edges) {
            const shouldSelect = idSet.has(e.id) || (multiSelectionActive && Boolean(e.selected));
            if (Boolean(e.selected) !== shouldSelect) {
                changes.push(selectionChange(e.id, shouldSelect));
            }
        }
        if (changes.length)
            queueEdgeChanges(changes);
        if (!multiSelectionActive) {
            const nodeChanges = nodes
                .filter((n) => n.selected)
                .map((n) => selectionChange(n.id, false));
            if (nodeChanges.length)
                queueNodeChanges(nodeChanges);
        }
    }
    function handleNodeSelection(id, unselect = false, nodeRef) {
        const target = nodeLookup.get(id);
        if (!target || target.selectable === false || !elementsSelectable)
            return;
        if (multiSelectionActive) {
            queueNodeChanges([selectionChange(id, unselect ? false : !target.selected)]);
        }
        else if (!target.selected || unselect) {
            const changes = nodes
                .filter((n) => n.selected && n.id !== id)
                .map((n) => selectionChange(n.id, false));
            changes.push(selectionChange(id, !unselect));
            queueNodeChanges(changes);
            const edgeChanges = edges
                .filter((e) => e.selected)
                .map((e) => selectionChange(e.id, false));
            if (edgeChanges.length)
                queueEdgeChanges(edgeChanges);
        }
        if (nodeRef) {
            nodeRef.focus({ preventScroll: true });
        }
    }
    function handleEdgeSelection(id) {
        const target = edgeLookup.get(id);
        if (!target || target.selectable === false || !elementsSelectable)
            return;
        if (multiSelectionActive) {
            queueEdgeChanges([selectionChange(id, !target.selected)]);
        }
        else if (!target.selected) {
            const changes = edges
                .filter((e) => e.selected && e.id !== id)
                .map((e) => selectionChange(e.id, false));
            changes.push(selectionChange(id, true));
            queueEdgeChanges(changes);
            const nodeChanges = nodes
                .filter((n) => n.selected)
                .map((n) => selectionChange(n.id, false));
            if (nodeChanges.length)
                queueNodeChanges(nodeChanges);
        }
    }
    function moveSelectedNodes(direction, factor) {
        if (destroyed)
            return;
        const dx = direction.x * factor;
        const dy = direction.y * factor;
        const changes = engine.moveSelectedNodes(dx, dy);
        if (changes?.length) {
            queueNodeChanges(changes);
        }
    }
    async function panBy(delta) {
        if (destroyed)
            return false;
        if (panZoom) {
            return panZoom.panBy(delta.x, delta.y);
        }
        const res = engine.panBy(delta.x, delta.y);
        if (res.changed) {
            applyViewportResult(res.viewport);
        }
        return res.changed;
    }
    async function zoomIn(opts) {
        if (destroyed)
            return false;
        if (panZoom) {
            return panZoom.zoomBy(1.2, opts);
        }
        const next = engine.zoomAt(viewport.zoom * 1.2, width / 2, height / 2);
        applyViewportResult(next);
        return true;
    }
    async function zoomOut(opts) {
        if (destroyed)
            return false;
        if (panZoom) {
            return panZoom.zoomBy(1 / 1.2, opts);
        }
        const next = engine.zoomAt(viewport.zoom / 1.2, width / 2, height / 2);
        applyViewportResult(next);
        return true;
    }
    async function setZoom(zoomLevel, opts) {
        if (destroyed)
            return false;
        if (panZoom) {
            return panZoom.zoomTo(zoomLevel, opts);
        }
        const next = engine.zoomAt(zoomLevel, width / 2, height / 2);
        applyViewportResult(next);
        return true;
    }
    async function setCenter(x, y, opts) {
        if (destroyed)
            return false;
        const target = engine.computeSetCenter(x, y, opts?.zoom ?? null);
        if (!target)
            return false;
        return setViewport(target, opts);
    }
    async function fitView(opts) {
        if (destroyed)
            return false;
        const target = engine.computeFitView(opts
            ? {
                padding: opts.padding,
                includeHiddenNodes: Boolean(opts.includeHiddenNodes),
                minZoom: opts.minZoom,
                maxZoom: opts.maxZoom,
                nodeIds: opts.nodes?.map((n) => n.id),
            }
            : undefined);
        if (!target)
            return false;
        return setViewport(target, opts);
    }
    async function fitBounds(bounds, opts) {
        if (destroyed)
            return false;
        const target = engine.computeFitBounds(bounds, opts?.padding) ??
            getViewportForBounds(bounds, width || 1, height || 1, minZoom, maxZoom, opts?.padding ?? '5%');
        return setViewport(target, opts);
    }
    function updateConnection(next) {
        connection = next;
    }
    function cancelConnection() {
        if (!destroyed) {
            engine.cancelConnection();
        }
        connection = idleConnection;
        clickStartHandle = null;
    }
    function getNodeConnections(params) {
        if (destroyed)
            return [];
        return engine.getNodeConnections(params.nodeId, params.type ?? null, params.handleId ?? null);
    }
    function reset() {
        selectionRect = null;
        userSelectionActive = false;
        nodesSelectionActive = false;
        cancelConnection();
        viewport = { x: 0, y: 0, zoom: 1 };
        if (!destroyed) {
            engine.setViewport(viewport);
            refreshVisibility();
        }
    }
    function destroy() {
        if (destroyed)
            return;
        destroyed = true;
        panZoom?.destroy();
        panZoom = null;
        engine.free();
    }
    const store = {
        get engine() {
            return engine;
        },
        get flowId() {
            return flowId;
        },
        get nodes() {
            return nodes;
        },
        set nodes(v) {
            setNodes(v);
        },
        get edges() {
            return edges;
        },
        set edges(v) {
            setEdges(v);
        },
        get internalNodes() {
            return internalNodes;
        },
        set internalNodes(v) {
            internalNodes = v;
        },
        get nodeLookup() {
            return nodeLookup;
        },
        set nodeLookup(v) {
            nodeLookup = v;
        },
        get edgeLookup() {
            return edgeLookup;
        },
        set edgeLookup(v) {
            edgeLookup = v;
        },
        get visibleNodeIds() {
            return visibleNodeIds;
        },
        set visibleNodeIds(v) {
            visibleNodeIds = v;
        },
        get visibleEdgeIds() {
            return visibleEdgeIds;
        },
        set visibleEdgeIds(v) {
            visibleEdgeIds = v;
        },
        get edgeGeometries() {
            return edgeGeometries;
        },
        set edgeGeometries(v) {
            edgeGeometries = v;
        },
        get viewport() {
            return viewport;
        },
        set viewport(v) {
            if (!destroyed) {
                const constrained = engine.setViewport(v);
                applyViewportResult(constrained);
            }
            else {
                viewport = v;
            }
        },
        get width() {
            return width;
        },
        set width(v) {
            width = v;
            if (!destroyed) {
                engine.setViewportSize(width, height);
                refreshVisibility();
            }
        },
        get height() {
            return height;
        },
        set height(v) {
            height = v;
            if (!destroyed) {
                engine.setViewportSize(width, height);
                refreshVisibility();
            }
        },
        get domNode() {
            return domNode;
        },
        set domNode(v) {
            domNode = v;
        },
        get paneNode() {
            return paneNode;
        },
        set paneNode(v) {
            paneNode = v;
        },
        get panZoom() {
            return panZoom;
        },
        set panZoom(v) {
            panZoom = v;
        },
        get nodeTypes() {
            return nodeTypes;
        },
        set nodeTypes(v) {
            nodeTypes = v;
        },
        get edgeTypes() {
            return edgeTypes;
        },
        set edgeTypes(v) {
            edgeTypes = v;
        },
        get defaultEdgeOptions() {
            return defaultEdgeOptions;
        },
        set defaultEdgeOptions(v) {
            defaultEdgeOptions = v;
        },
        get defaultMarkerColor() {
            return defaultMarkerColor;
        },
        set defaultMarkerColor(v) {
            defaultMarkerColor = v;
        },
        get minZoom() {
            return minZoom;
        },
        set minZoom(v) {
            minZoom = v;
            syncEngineOptions();
        },
        get maxZoom() {
            return maxZoom;
        },
        set maxZoom(v) {
            maxZoom = v;
            syncEngineOptions();
        },
        get translateExtent() {
            return translateExtent;
        },
        set translateExtent(v) {
            translateExtent = v;
            syncEngineOptions();
        },
        get nodeExtent() {
            return nodeExtent;
        },
        set nodeExtent(v) {
            nodeExtent = v;
            syncEngineOptions();
        },
        get nodeOrigin() {
            return nodeOrigin;
        },
        set nodeOrigin(v) {
            nodeOrigin = v;
            syncEngineOptions();
        },
        get snapGrid() {
            return snapGrid;
        },
        set snapGrid(v) {
            snapGrid = v;
            syncEngineOptions();
        },
        get nodesDraggable() {
            return nodesDraggable;
        },
        set nodesDraggable(v) {
            nodesDraggable = v;
            syncEngineOptions();
        },
        get nodesConnectable() {
            return nodesConnectable;
        },
        set nodesConnectable(v) {
            nodesConnectable = v;
        },
        get nodesFocusable() {
            return nodesFocusable;
        },
        set nodesFocusable(v) {
            nodesFocusable = v;
        },
        get edgesFocusable() {
            return edgesFocusable;
        },
        set edgesFocusable(v) {
            edgesFocusable = v;
        },
        get elementsSelectable() {
            return elementsSelectable;
        },
        set elementsSelectable(v) {
            elementsSelectable = v;
        },
        get selectNodesOnDrag() {
            return selectNodesOnDrag;
        },
        set selectNodesOnDrag(v) {
            selectNodesOnDrag = v;
        },
        get elevateNodesOnSelect() {
            return elevateNodesOnSelect;
        },
        set elevateNodesOnSelect(v) {
            elevateNodesOnSelect = v;
            syncEngineOptions();
        },
        get elevateEdgesOnSelect() {
            return elevateEdgesOnSelect;
        },
        set elevateEdgesOnSelect(v) {
            elevateEdgesOnSelect = v;
            syncEngineOptions();
        },
        get zIndexMode() {
            return zIndexMode;
        },
        set zIndexMode(v) {
            zIndexMode = v;
            syncEngineOptions();
        },
        get onlyRenderVisibleElements() {
            return onlyRenderVisibleElements;
        },
        set onlyRenderVisibleElements(v) {
            onlyRenderVisibleElements = v;
            syncEngineOptions();
            refreshVisibility();
        },
        get autoPanOnConnect() {
            return autoPanOnConnect;
        },
        set autoPanOnConnect(v) {
            autoPanOnConnect = v;
            syncEngineOptions();
        },
        get autoPanOnNodeDrag() {
            return autoPanOnNodeDrag;
        },
        set autoPanOnNodeDrag(v) {
            autoPanOnNodeDrag = v;
            syncEngineOptions();
        },
        get autoPanOnSelection() {
            return autoPanOnSelection;
        },
        set autoPanOnSelection(v) {
            autoPanOnSelection = v;
        },
        get autoPanSpeed() {
            return autoPanSpeed;
        },
        set autoPanSpeed(v) {
            autoPanSpeed = v;
            syncEngineOptions();
        },
        get autoPanOnNodeFocus() {
            return autoPanOnNodeFocus;
        },
        set autoPanOnNodeFocus(v) {
            autoPanOnNodeFocus = v;
        },
        get nodeDragThreshold() {
            return nodeDragThreshold;
        },
        set nodeDragThreshold(v) {
            nodeDragThreshold = v;
            syncEngineOptions();
        },
        get paneDragThreshold() {
            return paneDragThreshold;
        },
        set paneDragThreshold(v) {
            paneDragThreshold = v;
        },
        get connectionDragThreshold() {
            return connectionDragThreshold;
        },
        set connectionDragThreshold(v) {
            connectionDragThreshold = v;
        },
        get connectionRadius() {
            return connectionRadius;
        },
        set connectionRadius(v) {
            connectionRadius = v;
            syncEngineOptions();
        },
        get connectionMode() {
            return connectionMode;
        },
        set connectionMode(v) {
            connectionMode = v;
            syncEngineOptions();
        },
        get connectionLineType() {
            return connectionLineType;
        },
        set connectionLineType(v) {
            connectionLineType = v;
        },
        get connectionLineComponent() {
            return connectionLineComponent;
        },
        set connectionLineComponent(v) {
            connectionLineComponent = v;
        },
        get connectionLineStyle() {
            return connectionLineStyle;
        },
        set connectionLineStyle(v) {
            connectionLineStyle = v;
        },
        get connectionLineContainerStyle() {
            return connectionLineContainerStyle;
        },
        set connectionLineContainerStyle(v) {
            connectionLineContainerStyle = v;
        },
        get clickConnect() {
            return clickConnect;
        },
        set clickConnect(v) {
            clickConnect = v;
        },
        get disableKeyboardA11y() {
            return disableKeyboardA11y;
        },
        set disableKeyboardA11y(v) {
            disableKeyboardA11y = v;
        },
        get noDragClass() {
            return noDragClass;
        },
        set noDragClass(v) {
            noDragClass = v;
        },
        get noWheelClass() {
            return noWheelClass;
        },
        set noWheelClass(v) {
            noWheelClass = v;
        },
        get noPanClass() {
            return noPanClass;
        },
        set noPanClass(v) {
            noPanClass = v;
        },
        get selectionMode() {
            return selectionMode;
        },
        set selectionMode(v) {
            selectionMode = v;
        },
        get selectionOnDrag() {
            return selectionOnDrag;
        },
        set selectionOnDrag(v) {
            selectionOnDrag = v;
        },
        get panOnDrag() {
            return panOnDrag;
        },
        set panOnDrag(v) {
            panOnDrag = v;
        },
        get panOnScroll() {
            return panOnScroll;
        },
        set panOnScroll(v) {
            panOnScroll = v;
        },
        get panOnScrollMode() {
            return panOnScrollMode;
        },
        set panOnScrollMode(v) {
            panOnScrollMode = v;
        },
        get panOnScrollSpeed() {
            return panOnScrollSpeed;
        },
        set panOnScrollSpeed(v) {
            panOnScrollSpeed = v;
        },
        get preventScrolling() {
            return preventScrolling;
        },
        set preventScrolling(v) {
            preventScrolling = v;
        },
        get zoomOnScroll() {
            return zoomOnScroll;
        },
        set zoomOnScroll(v) {
            zoomOnScroll = v;
        },
        get zoomOnPinch() {
            return zoomOnPinch;
        },
        set zoomOnPinch(v) {
            zoomOnPinch = v;
        },
        get zoomOnDoubleClick() {
            return zoomOnDoubleClick;
        },
        set zoomOnDoubleClick(v) {
            zoomOnDoubleClick = v;
        },
        get ariaLabelConfig() {
            return ariaLabelConfig;
        },
        set ariaLabelConfig(v) {
            ariaLabelConfig = v;
        },
        get ariaLiveMessage() {
            return ariaLiveMessage;
        },
        set ariaLiveMessage(v) {
            ariaLiveMessage = v;
        },
        get proOptions() {
            return proOptions;
        },
        set proOptions(v) {
            proOptions = v;
        },
        get connection() {
            return connection;
        },
        set connection(v) {
            connection = v;
        },
        get clickStartHandle() {
            return clickStartHandle;
        },
        set clickStartHandle(v) {
            clickStartHandle = v;
        },
        get selectionRect() {
            return selectionRect;
        },
        set selectionRect(v) {
            selectionRect = v;
        },
        get selectionRectMode() {
            return selectionRectMode;
        },
        set selectionRectMode(v) {
            selectionRectMode = v;
        },
        get userSelectionActive() {
            return userSelectionActive;
        },
        set userSelectionActive(v) {
            userSelectionActive = v;
        },
        get nodesSelectionActive() {
            return nodesSelectionActive;
        },
        set nodesSelectionActive(v) {
            nodesSelectionActive = v;
        },
        get multiSelectionActive() {
            return multiSelectionActive;
        },
        set multiSelectionActive(v) {
            multiSelectionActive = v;
        },
        get panActivationKeyPressed() {
            return panActivationKeyPressed;
        },
        set panActivationKeyPressed(v) {
            panActivationKeyPressed = v;
        },
        get zoomActivationKeyPressed() {
            return zoomActivationKeyPressed;
        },
        set zoomActivationKeyPressed(v) {
            zoomActivationKeyPressed = v;
        },
        get selectionKeyPressed() {
            return selectionKeyPressed;
        },
        set selectionKeyPressed(v) {
            selectionKeyPressed = v;
        },
        get dragging() {
            return dragging;
        },
        set dragging(v) {
            dragging = v;
        },
        get nodesInitialized() {
            return nodesInitialized;
        },
        set nodesInitialized(v) {
            nodesInitialized = v;
        },
        get viewportInitialized() {
            return viewportInitialized;
        },
        set viewportInitialized(v) {
            viewportInitialized = v;
        },
        selectionChangeHandlers,
        setNodeTypes(v) {
            nodeTypes = v;
        },
        setEdgeTypes(v) {
            edgeTypes = v;
        },
        setNodes,
        setEdges,
        setViewport,
        syncEngineOptions,
        queueNodeChanges,
        queueEdgeChanges,
        addEdge,
        zoomIn,
        zoomOut,
        setZoom,
        setMinZoom(v) {
            minZoom = v;
            syncEngineOptions();
        },
        setMaxZoom(v) {
            maxZoom = v;
            syncEngineOptions();
        },
        setTranslateExtent(v) {
            translateExtent = v;
            syncEngineOptions();
        },
        fitView,
        fitBounds,
        setCenter,
        updateNodePositions,
        updateNodeMeasurements,
        updateNodeInternals,
        refreshVisibility,
        refreshEdgeGeometries,
        unselectNodesAndEdges,
        addSelectedNodes,
        addSelectedEdges,
        handleNodeSelection,
        handleEdgeSelection,
        moveSelectedNodes,
        panBy,
        updateConnection,
        cancelConnection,
        getNodeConnections,
        reset,
        destroy,
    };
    // Expose addNodes helper convenience on init if initial data passed
    if (options.initialViewport) {
        engine.setViewport(options.initialViewport);
        viewport = { ...options.initialViewport };
    }
    if (options.initialNodes) {
        setNodes(options.initialNodes);
    }
    if (options.initialEdges) {
        setEdges(options.initialEdges);
    }
    // Silence unused import warning if addChange is re-used by hooks
    void addChange;
    return store;
}

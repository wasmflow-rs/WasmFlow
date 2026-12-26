/* @ts-self-types="./wasmflow_wasm.d.ts" */

/**
 * Unified Rust/WASM flow engine owning graph state, spatial index, and interaction controllers.
 */
export class WasmFlowEngine {
    __destroy_into_raw() {
        const ptr = this.__wbg_ptr;
        this.__wbg_ptr = 0;
        WasmFlowEngineFinalization.unregister(this);
        return ptr;
    }
    free() {
        const ptr = this.__destroy_into_raw();
        wasm.__wbg_wasmflowengine_free(ptr, 0);
    }
    /**
     * Cancels the active connection gesture.
     */
    cancelConnection() {
        wasm.wasmflowengine_cancelConnection(this.__wbg_ptr);
    }
    /**
     * Cancels any active viewport transition.
     */
    cancelViewportTransition() {
        wasm.wasmflowengine_cancelViewportTransition(this.__wbg_ptr);
    }
    /**
     * Computes reparented relative position for `node_id`.
     * @param {string} node_id
     * @param {string | null} [parent_id]
     * @returns {any}
     */
    changeParent(node_id, parent_id) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(parent_id) ? 0 : passStringToWasm0(parent_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmflowengine_changeParent(this.__wbg_ptr, ptr0, len0, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes a viewport enclosing `bounds`.
     * @param {any} bounds
     * @param {any} padding
     * @returns {any}
     */
    computeFitBounds(bounds, padding) {
        const ret = wasm.wasmflowengine_computeFitBounds(this.__wbg_ptr, bounds, padding);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes a viewport fitting current nodes.
     * @param {any} options
     * @returns {any}
     */
    computeFitView(options) {
        const ret = wasm.wasmflowengine_computeFitView(this.__wbg_ptr, options);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes MiniMap layout (viewBox, cutout mask path, visible node rects).
     * @param {number} minimap_width
     * @param {number} minimap_height
     * @param {number | null} [offset_scale]
     * @returns {any}
     */
    computeMiniMapLayout(minimap_width, minimap_height, offset_scale) {
        const ret = wasm.wasmflowengine_computeMiniMapLayout(this.__wbg_ptr, minimap_width, minimap_height, !isLikeNone(offset_scale), isLikeNone(offset_scale) ? 0 : offset_scale);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Pans the viewport from a MiniMap pointer drag delta.
     * @param {number} delta_x
     * @param {number} delta_y
     * @param {number} view_scale
     * @param {boolean} inverse_pan
     * @returns {any}
     */
    computeMiniMapPan(delta_x, delta_y, view_scale, inverse_pan) {
        const ret = wasm.wasmflowengine_computeMiniMapPan(this.__wbg_ptr, delta_x, delta_y, view_scale, inverse_pan);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes only the MiniMap SVG viewport, scale, and cutout mask path in O(1).
     * @param {number} minimap_width
     * @param {number} minimap_height
     * @param {number | null} [offset_scale]
     * @returns {any}
     */
    computeMiniMapViewport(minimap_width, minimap_height, offset_scale) {
        const ret = wasm.wasmflowengine_computeMiniMapViewport(this.__wbg_ptr, minimap_width, minimap_height, !isLikeNone(offset_scale), isLikeNone(offset_scale) ? 0 : offset_scale);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes target zoom from a MiniMap wheel event.
     * @param {number} delta_y
     * @param {number} delta_mode
     * @param {boolean} ctrl_key
     * @param {boolean} is_mac
     * @param {number} zoom_step
     * @returns {any}
     */
    computeMiniMapZoom(delta_y, delta_mode, ctrl_key, is_mac, zoom_step) {
        const ret = wasm.wasmflowengine_computeMiniMapZoom(this.__wbg_ptr, delta_y, delta_mode, ctrl_key, is_mac, zoom_step);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes a viewport centered on `(x, y)` at optional `zoom`.
     * @param {number} x
     * @param {number} y
     * @param {number | null} [zoom]
     * @returns {any}
     */
    computeSetCenter(x, y, zoom) {
        const ret = wasm.wasmflowengine_computeSetCenter(this.__wbg_ptr, x, y, !isLikeNone(zoom), isLikeNone(zoom) ? 0 : zoom);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Constrains auto-pan delta while dragging extent-limited nodes.
     * @param {number} dx
     * @param {number} dy
     * @returns {any}
     */
    constrainAutoPan(dx, dy) {
        const ret = wasm.wasmflowengine_constrainAutoPan(this.__wbg_ptr, dx, dy);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Computes cascading deletable nodes and edges from the store.
     * @param {any} node_ids
     * @param {any} edge_ids
     * @returns {any}
     */
    deleteElements(node_ids, edge_ids) {
        const ret = wasm.wasmflowengine_deleteElements(this.__wbg_ptr, node_ids, edge_ids);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Finalizes the active connection gesture.
     * @returns {any}
     */
    endConnection() {
        const ret = wasm.wasmflowengine_endConnection(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Ends the active node drag gesture.
     * @returns {any}
     */
    endDrag() {
        const ret = wasm.wasmflowengine_endDrag(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Ends the active resize gesture.
     * @returns {any}
     */
    endResize() {
        const ret = wasm.wasmflowengine_endResize(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Snaps the active viewport transition to its constrained target and clears it.
     * @returns {any}
     */
    finishViewportTransition() {
        const ret = wasm.wasmflowengine_finishViewportTransition(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Projects flow-space coordinates into pane-relative screen coordinates.
     * @param {number} x
     * @param {number} y
     * @returns {any}
     */
    flowToScreenPosition(x, y) {
        const ret = wasm.wasmflowengine_flowToScreenPosition(this.__wbg_ptr, x, y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Finds the closest handle to a flow coordinate within `connectionRadius`.
     * @param {number} flow_x
     * @param {number} flow_y
     * @param {string} from_node_id
     * @param {any} from_type
     * @param {string | null} [from_handle_id]
     * @param {number | null} [radius]
     * @returns {any}
     */
    getClosestHandle(flow_x, flow_y, from_node_id, from_type, from_handle_id, radius) {
        const val3 = +flow_x;
        const val4 = +flow_y;
        const val5 = +(isLikeNone(radius) ? 0 : radius);
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(from_node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(from_handle_id) ? 0 : passStringToWasm0(from_handle_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmflowengine_getClosestHandle(this.__wbg_ptr, val3, val4, ptr0, len0, from_type, ptr1, len1, !isLikeNone(radius), val5);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Batch-computes handle positions, SVG paths, and z-indices for all visible edges.
     * @param {boolean | null} [only_render_visible]
     * @returns {any}
     */
    getEdgeGeometries(only_render_visible) {
        const ret = wasm.wasmflowengine_getEdgeGeometries(this.__wbg_ptr, isLikeNone(only_render_visible) ? 0xFFFFFF : only_render_visible ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns a single internal node by ID or `undefined`.
     * @param {string} id
     * @returns {any}
     */
    getInternalNode(id) {
        const ptr0 = passStringToWasm0(id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmflowengine_getInternalNode(this.__wbg_ptr, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns all adopted internal nodes as a plain JS array.
     * @returns {any}
     */
    getInternalNodes() {
        const ret = wasm.wasmflowengine_getInternalNodes(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns IDs of nodes intersecting `area`.
     * @param {any} area
     * @param {boolean} partially
     * @param {string | null} [exclude_id]
     * @returns {any}
     */
    getIntersectingNodeIds(area, partially, exclude_id) {
        const val2 = +partially;
        var ptr0 = isLikeNone(exclude_id) ? 0 : passStringToWasm0(exclude_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmflowengine_getIntersectingNodeIds(this.__wbg_ptr, area, val2, ptr0, len0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns telemetry metrics for the DevTools / Stress benchmark HUD.
     * @returns {any}
     */
    getMetrics() {
        const ret = wasm.wasmflowengine_getMetrics(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Packs visible MiniMap node rects into a flat `Float64Array` (`[x, y, w, h, selected, ...]`).
     * @returns {Float64Array}
     */
    getMiniMapNodeRects() {
        const ret = wasm.wasmflowengine_getMiniMapNodeRects(this.__wbg_ptr);
        return ret;
    }
    /**
     * Returns visible node rectangles for the MiniMap SVG (cache across pan/zoom frames).
     * @returns {any}
     */
    getMiniMapNodes() {
        const ret = wasm.wasmflowengine_getMiniMapNodes(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns connections attached to a node (optionally filtered by handle type and ID).
     * @param {string} node_id
     * @param {any} handle_type
     * @param {string | null} [handle_id]
     * @returns {any}
     */
    getNodeConnections(node_id, handle_type, handle_id) {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(handle_id) ? 0 : passStringToWasm0(handle_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmflowengine_getNodeConnections(this.__wbg_ptr, ptr0, len0, handle_type, ptr1, len1);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns node IDs inside a pane-space selection rectangle.
     * @param {any} rect
     * @param {boolean} partially
     * @param {boolean} exclude_non_selectable
     * @returns {any}
     */
    getNodesInside(rect, partially, exclude_non_selectable) {
        const ret = wasm.wasmflowengine_getNodesInside(this.__wbg_ptr, rect, partially, exclude_non_selectable);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns the current camera viewport.
     * @returns {any}
     */
    getViewport() {
        const ret = wasm.wasmflowengine_getViewport(this.__wbg_ptr);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns visible edge IDs.
     * @param {boolean | null} [only_render_visible]
     * @returns {any}
     */
    getVisibleEdgeIds(only_render_visible) {
        const ret = wasm.wasmflowengine_getVisibleEdgeIds(this.__wbg_ptr, isLikeNone(only_render_visible) ? 0xFFFFFF : only_render_visible ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Returns visible node IDs using the spatial grid when culling is enabled.
     * @param {boolean | null} [only_render_visible]
     * @returns {any}
     */
    getVisibleNodeIds(only_render_visible) {
        const ret = wasm.wasmflowengine_getVisibleNodeIds(this.__wbg_ptr, isLikeNone(only_render_visible) ? 0xFFFFFF : only_render_visible ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Checks whether `rect` intersects `area`.
     * @param {any} rect
     * @param {any} area
     * @param {boolean} partially
     * @returns {boolean}
     */
    isRectIntersecting(rect, area, partially) {
        const ret = wasm.wasmflowengine_isRectIntersecting(this.__wbg_ptr, rect, area, partially);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Computes nudge position changes for all selected draggable nodes.
     * @param {number} dx
     * @param {number} dy
     * @returns {any}
     */
    moveSelectedNodes(dx, dy) {
        const ret = wasm.wasmflowengine_moveSelectedNodes(this.__wbg_ptr, dx, dy);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Constructs a new engine instance with optional initial options JSON.
     * @param {any} options
     */
    constructor(options) {
        const ret = wasm.wasmflowengine_new(options);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        this.__wbg_ptr = ret[0];
        WasmFlowEngineFinalization.register(this, this.__wbg_ptr, this);
        return this;
    }
    /**
     * Pans the viewport by `(dx, dy)` screen pixels.
     * @param {number} dx
     * @param {number} dy
     * @returns {any}
     */
    panBy(dx, dy) {
        const ret = wasm.wasmflowengine_panBy(this.__wbg_ptr, dx, dy);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Starts a pane pointer drag gesture.
     * @param {number} x
     * @param {number} y
     */
    panPointerDown(x, y) {
        wasm.wasmflowengine_panPointerDown(this.__wbg_ptr, x, y);
    }
    /**
     * Updates a pane pointer drag gesture.
     * @param {number} x
     * @param {number} y
     * @param {number} threshold
     * @returns {any}
     */
    panPointerMove(x, y, threshold) {
        const ret = wasm.wasmflowengine_panPointerMove(this.__wbg_ptr, x, y, threshold);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Ends a pane pointer drag gesture.
     * @returns {boolean}
     */
    panPointerUp() {
        const ret = wasm.wasmflowengine_panPointerUp(this.__wbg_ptr);
        return ret !== 0;
    }
    /**
     * Ends a pinch gesture.
     */
    pinchEnd() {
        wasm.wasmflowengine_pinchEnd(this.__wbg_ptr);
    }
    /**
     * Updates a pinch gesture.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     * @returns {any}
     */
    pinchMove(x1, y1, x2, y2) {
        const ret = wasm.wasmflowengine_pinchMove(this.__wbg_ptr, x1, y1, x2, y2);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Begins a pinch gesture.
     * @param {number} x1
     * @param {number} y1
     * @param {number} x2
     * @param {number} y2
     */
    pinchStart(x1, y1, x2, y2) {
        wasm.wasmflowengine_pinchStart(this.__wbg_ptr, x1, y1, x2, y2);
    }
    /**
     * Samples the active viewport transition at an already-eased interpolation factor `t`.
     * @param {number} t
     * @returns {any}
     */
    sampleTransitionAt(t) {
        const ret = wasm.wasmflowengine_sampleTransitionAt(this.__wbg_ptr, t);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Projects pane-relative screen coordinates into flow space.
     * @param {number} x
     * @param {number} y
     * @param {boolean | null} [snap_to_grid]
     * @returns {any}
     */
    screenToFlowPosition(x, y, snap_to_grid) {
        const ret = wasm.wasmflowengine_screenToFlowPosition(this.__wbg_ptr, x, y, isLikeNone(snap_to_grid) ? 0xFFFFFF : snap_to_grid ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Adopts a new edge list and refreshes the multi-key connection index.
     * @param {any} edges
     */
    setEdges(edges) {
        const ret = wasm.wasmflowengine_setEdges(this.__wbg_ptr, edges);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Adopts a new user node list, resolves subflows, and rebuilds the spatial grid.
     * @param {any} nodes
     * @returns {any}
     */
    setNodes(nodes) {
        const ret = wasm.wasmflowengine_setNodes(this.__wbg_ptr, nodes);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Sets the camera viewport using scalar coordinates (avoids JS object deserialization).
     * @param {number} x
     * @param {number} y
     * @param {number} zoom
     * @returns {any}
     */
    setViewportCoords(x, y, zoom) {
        const ret = wasm.wasmflowengine_setViewportCoords(this.__wbg_ptr, x, y, zoom);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Updates container width/height used for culling and constraints.
     * @param {number} width
     * @param {number} height
     */
    setViewportSize(width, height) {
        wasm.wasmflowengine_setViewportSize(this.__wbg_ptr, width, height);
    }
    /**
     * Sets the camera viewport immediately (constrained).
     * @param {any} viewport
     * @returns {any}
     */
    setViewport(viewport) {
        const ret = wasm.wasmflowengine_setViewport(this.__wbg_ptr, viewport);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Begins a handle connection gesture.
     * @param {string} node_id
     * @param {any} handle_type
     * @param {string | null | undefined} handle_id
     * @param {number} pointer_x
     * @param {number} pointer_y
     * @returns {any}
     */
    startConnection(node_id, handle_type, handle_id, pointer_x, pointer_y) {
        const val3 = +pointer_x;
        const val4 = +pointer_y;
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(handle_id) ? 0 : passStringToWasm0(handle_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.wasmflowengine_startConnection(this.__wbg_ptr, ptr0, len0, handle_type, ptr1, len1, val3, val4);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Starts a node or multi-selection drag gesture.
     * @param {number} screen_x
     * @param {number} screen_y
     * @param {number} flow_x
     * @param {number} flow_y
     * @param {string | null | undefined} node_id
     * @param {boolean} multi_selection_active
     * @returns {any}
     */
    startDrag(screen_x, screen_y, flow_x, flow_y, node_id, multi_selection_active) {
        const val2 = +screen_x;
        const val3 = +screen_y;
        const val4 = +flow_x;
        const val5 = +flow_y;
        const val6 = +multi_selection_active;
        var ptr0 = isLikeNone(node_id) ? 0 : passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmflowengine_startDrag(this.__wbg_ptr, val2, val3, val4, val5, ptr0, len0, val6);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Begins resizing `node_id`.
     * @param {string} node_id
     * @param {any} control_position
     * @param {number} flow_x
     * @param {number} flow_y
     * @param {any} boundaries
     * @param {boolean} keep_aspect_ratio
     * @param {any} resize_direction
     * @returns {any}
     */
    startResize(node_id, control_position, flow_x, flow_y, boundaries, keep_aspect_ratio, resize_direction) {
        const val2 = +flow_x;
        const val3 = +flow_y;
        const val4 = +keep_aspect_ratio;
        const ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        const len0 = WASM_VECTOR_LEN;
        const ret = wasm.wasmflowengine_startResize(this.__wbg_ptr, ptr0, len0, control_position, val2, val3, boundaries, val4, resize_direction);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Starts an animated viewport transition.
     * @param {any} target
     * @param {number} duration_ms
     * @param {any} interpolate
     * @param {number} now_ms
     * @returns {any}
     */
    startViewportTransition(target, duration_ms, interpolate, now_ms) {
        const ret = wasm.wasmflowengine_startViewportTransition(this.__wbg_ptr, target, duration_ms, interpolate, now_ms);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Silently syncs the camera viewport from controlled props without emitting move callbacks.
     * @param {any} viewport
     * @returns {boolean}
     */
    syncViewport(viewport) {
        const ret = wasm.wasmflowengine_syncViewport(this.__wbg_ptr, viewport);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return ret[0] !== 0;
    }
    /**
     * Advances the active viewport transition.
     * @param {number} now_ms
     * @returns {any}
     */
    tickViewportTransition(now_ms) {
        const ret = wasm.wasmflowengine_tickViewportTransition(this.__wbg_ptr, now_ms);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Updates an active handle connection gesture.
     * @param {number} pointer_x
     * @param {number} pointer_y
     * @param {any} candidate_handle
     * @param {boolean} is_connectable
     * @param {boolean | null} [custom_valid]
     * @returns {any}
     */
    updateConnection(pointer_x, pointer_y, candidate_handle, is_connectable, custom_valid) {
        const ret = wasm.wasmflowengine_updateConnection(this.__wbg_ptr, pointer_x, pointer_y, candidate_handle, is_connectable, isLikeNone(custom_valid) ? 0xFFFFFF : custom_valid ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Updates an active node drag gesture.
     * @param {number} screen_x
     * @param {number} screen_y
     * @param {number} flow_x
     * @param {number} flow_y
     * @param {boolean} multi_selection_active
     * @returns {any}
     */
    updateDrag(screen_x, screen_y, flow_x, flow_y, multi_selection_active) {
        const ret = wasm.wasmflowengine_updateDrag(this.__wbg_ptr, screen_x, screen_y, flow_x, flow_y, multi_selection_active);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Applies a batch of measured DOM node dimensions and handle bounds.
     * @param {any} updates
     * @returns {any}
     */
    updateNodeMeasurements(updates) {
        const ret = wasm.wasmflowengine_updateNodeMeasurements(this.__wbg_ptr, updates);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Updates engine options and syncs zoom/translation extents.
     * @param {any} options
     */
    updateOptions(options) {
        const ret = wasm.wasmflowengine_updateOptions(this.__wbg_ptr, options);
        if (ret[1]) {
            throw takeFromExternrefTable0(ret[0]);
        }
    }
    /**
     * Updates an active resize gesture.
     * @param {number} flow_x
     * @param {number} flow_y
     * @returns {any}
     */
    updateResize(flow_x, flow_y) {
        const ret = wasm.wasmflowengine_updateResize(this.__wbg_ptr, flow_x, flow_y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Updates viewport and returns visible node/edge IDs plus O(1) MiniMap viewport in one call.
     * @param {number} x
     * @param {number} y
     * @param {number} zoom
     * @param {number} minimap_width
     * @param {number} minimap_height
     * @param {number | null} [offset_scale]
     * @param {boolean | null} [only_render_visible]
     * @returns {any}
     */
    updateViewportFrame(x, y, zoom, minimap_width, minimap_height, offset_scale, only_render_visible) {
        const ret = wasm.wasmflowengine_updateViewportFrame(this.__wbg_ptr, x, y, zoom, minimap_width, minimap_height, !isLikeNone(offset_scale), isLikeNone(offset_scale) ? 0 : offset_scale, isLikeNone(only_render_visible) ? 0xFFFFFF : only_render_visible ? 1 : 0);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Applies wheel pan (`panOnScroll`).
     * @param {number} delta_x
     * @param {number} delta_y
     * @param {number} delta_mode
     * @param {boolean} shift_key
     * @param {boolean} is_mac
     * @param {any} mode
     * @param {number} speed
     * @returns {any}
     */
    wheelPan(delta_x, delta_y, delta_mode, shift_key, is_mac, mode, speed) {
        const ret = wasm.wasmflowengine_wheelPan(this.__wbg_ptr, delta_x, delta_y, delta_mode, shift_key, is_mac, mode, speed);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Applies wheel zoom.
     * @param {number} delta_y
     * @param {number} delta_mode
     * @param {boolean} ctrl_key
     * @param {boolean} is_mac
     * @param {number} focal_x
     * @param {number} focal_y
     * @returns {any}
     */
    wheelZoom(delta_y, delta_mode, ctrl_key, is_mac, focal_x, focal_y) {
        const ret = wasm.wasmflowengine_wheelZoom(this.__wbg_ptr, delta_y, delta_mode, ctrl_key, is_mac, focal_x, focal_y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
    /**
     * Zooms to `target_zoom` anchored at pane-relative `focal_point`.
     * @param {number} target_zoom
     * @param {number} focal_x
     * @param {number} focal_y
     * @returns {any}
     */
    zoomAt(target_zoom, focal_x, focal_y) {
        const ret = wasm.wasmflowengine_zoomAt(this.__wbg_ptr, target_zoom, focal_x, focal_y);
        if (ret[2]) {
            throw takeFromExternrefTable0(ret[1]);
        }
        return takeFromExternrefTable0(ret[0]);
    }
}
if (Symbol.dispose) WasmFlowEngine.prototype[Symbol.dispose] = WasmFlowEngine.prototype.free;

/**
 * Adds an edge or connection to an edge list with deduplication.
 * @param {any} edge_or_connection
 * @param {any} edges
 * @returns {any}
 */
export function addEdge(edge_or_connection, edges) {
    const ret = wasm.addEdge(edge_or_connection, edges);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Applies a batch of edge changes.
 * @param {any} changes
 * @param {any} edges
 * @returns {any}
 */
export function applyEdgeChanges(changes, edges) {
    const ret = wasm.applyEdgeChanges(changes, edges);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Applies a batch of node changes.
 * @param {any} changes
 * @param {any} nodes
 * @returns {any}
 */
export function applyNodeChanges(changes, nodes) {
    const ret = wasm.applyNodeChanges(changes, nodes);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Converts a `Box2D` into a `Rect`.
 * @param {any} b
 * @returns {any}
 */
export function boxToRect(b) {
    const ret = wasm.boxToRect(b);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes auto-pan delta `[dx, dy]`.
 * @param {any} pos
 * @param {any} bounds
 * @param {number | null} [speed]
 * @param {number | null} [distance]
 * @returns {any}
 */
export function calcAutoPan(pos, bounds, speed, distance) {
    const ret = wasm.calcAutoPan(pos, bounds, !isLikeNone(speed), isLikeNone(speed) ? 0 : speed, !isLikeNone(distance), isLikeNone(distance) ? 0 : distance);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Clamps a position inside `extent`, accounting for optional `dimensions`.
 * @param {any} position
 * @param {any} extent
 * @param {any} dimensions
 * @returns {any}
 */
export function clampPosition(position, extent, dimensions) {
    const ret = wasm.clampPosition(position, extent, dimensions);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Clamps a child node's absolute position inside its parent node's bounds.
 * @param {any} child_position
 * @param {any} child_dimensions
 * @param {any} parent
 * @returns {any}
 */
export function clampPositionToParent(child_position, child_dimensions, parent) {
    const ret = wasm.clampPositionToParent(child_position, child_dimensions, parent);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Recomputes absolute positions, z-indices, and parent flags using [`update_absolute_positions`].
 * @param {any} nodes
 * @param {any} options
 * @returns {any}
 */
export function computeAbsolutePositions(nodes, options) {
    const ret = wasm.computeAbsolutePositions(nodes, options);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Adopts user nodes using [`adopt_user_nodes`] and returns computed internals and parent-child topology.
 * @param {any} nodes
 * @param {any} options
 * @returns {any}
 */
export function computeAdoptedInternals(nodes, options) {
    const ret = wasm.computeAdoptedInternals(nodes, options);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Creates deduplicated sorted marker definitions for an edge list.
 * @param {any} edges
 * @param {string | null | undefined} flow_id
 * @param {string | null | undefined} default_color
 * @param {any} default_marker_start
 * @param {any} default_marker_end
 * @returns {any}
 */
export function createMarkerIds(edges, flow_id, default_color, default_marker_start, default_marker_end) {
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = isLikeNone(flow_id) ? 0 : passStringToWasm0(flow_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(default_color) ? 0 : passStringToWasm0(default_color, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.createMarkerIds(edges, ptr0, len0, ptr1, len1, default_marker_start, default_marker_end);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Evaluates a child node's absolute position relative to its parent in `node_lookup`.
 * @param {any} position
 * @param {any} dimensions
 * @param {string} parent_id
 * @param {any} node_lookup
 * @param {any} node_origin
 * @returns {any}
 */
export function evaluateAbsolutePosition(position, dimensions, parent_id, node_lookup, node_origin) {
    const ptr0 = passStringToWasm0(parent_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.evaluateAbsolutePosition(position, dimensions, ptr0, len0, node_lookup, node_origin);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes the midpoint of a cubic bezier edge.
 * @param {number} source_x
 * @param {number} source_y
 * @param {number} target_x
 * @param {number} target_y
 * @param {number} source_control_x
 * @param {number} source_control_y
 * @param {number} target_control_x
 * @param {number} target_control_y
 * @returns {any}
 */
export function getBezierEdgeCenter(source_x, source_y, target_x, target_y, source_control_x, source_control_y, target_control_x, target_control_y) {
    const ret = wasm.getBezierEdgeCenter(source_x, source_y, target_x, target_y, source_control_x, source_control_y, target_control_x, target_control_y);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes a cubic bezier SVG path and label center.
 * @param {number} source_x
 * @param {number} source_y
 * @param {any} source_position
 * @param {number} target_x
 * @param {number} target_y
 * @param {any} target_position
 * @param {number | null} [curvature]
 * @returns {any}
 */
export function getBezierPath(source_x, source_y, source_position, target_x, target_y, target_position, curvature) {
    const ret = wasm.getBezierPath(source_x, source_y, source_position, target_x, target_y, target_position, !isLikeNone(curvature), isLikeNone(curvature) ? 0 : curvature);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Batch-computes cubic bezier SVG paths and label metadata from packed typed arrays.
 *
 * `coords` contains `4 * N` floats `[sx, sy, tx, ty, ...]` and `positions` contains `2 * N`
 * bytes `[sourcePos, targetPos, ...]` encoded as `0 = left, 1 = top, 2 = right, 3 = bottom`.
 * @param {Float64Array | number[]} coords
 * @param {Uint8Array | number[]} positions
 * @param {number | null} [curvature]
 * @returns {any}
 */
export function getBezierPathsBatch(coords, positions, curvature) {
    const val3 = +(isLikeNone(curvature) ? 0 : curvature);
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArrayF64ToWasm0(coords, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray8ToWasm0(positions, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
        throw e;
    }
    const ret = wasm.getBezierPathsBatch(ptr0, len0, ptr1, len1, !isLikeNone(curvature), val3);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns the bounding box enclosing both boxes.
 * @param {any} box1
 * @param {any} box2
 * @returns {any}
 */
export function getBoundsOfBoxes(box1, box2) {
    const ret = wasm.getBoundsOfBoxes(box1, box2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns the union rectangle enclosing both rectangles.
 * @param {any} rect1
 * @param {any} rect2
 * @returns {any}
 */
export function getBoundsOfRects(rect1, rect2) {
    const ret = wasm.getBoundsOfRects(rect1, rect2);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns edges connected to any node ID in `node_ids`.
 * @param {any} node_ids
 * @param {any} edges
 * @returns {any}
 */
export function getConnectedEdges(node_ids, edges) {
    const ret = wasm.getConnectedEdges(node_ids, edges);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns the lookup key under which connections for a node/handle are stored.
 * @param {string} node_id
 * @param {any} handle_type
 * @param {string | null} [handle_id]
 * @returns {string}
 */
export function getConnectionLookupKey(node_id, handle_type, handle_id) {
    let deferred4_0;
    let deferred4_1;
    try {
        let ptr0, len0, ptr1, len1;
        try {
            ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(handle_id) ? 0 : passStringToWasm0(handle_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.getConnectionLookupKey(ptr0, len0, handle_type, ptr1, len1);
        var ptr3 = ret[0];
        var len3 = ret[1];
        if (ret[3]) {
            ptr3 = 0; len3 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred4_0 = ptr3;
        deferred4_1 = len3;
        return getStringFromWasm0(ptr3, len3);
    } finally {
        wasm.__wbindgen_free(deferred4_0, deferred4_1, 1);
    }
}

/**
 * Returns `"valid"`, `"invalid"`, or `null` for an optional connection validity flag.
 * @param {boolean | null} [is_valid]
 * @returns {any}
 */
export function getConnectionStatus(is_valid) {
    const ret = wasm.getConnectionStatus(isLikeNone(is_valid) ? 0xFFFFFF : is_valid ? 1 : 0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes resized node geometry respecting bounds, extents, and aspect ratio.
 * @param {any} start_values
 * @param {any} control_position
 * @param {any} pointer_position
 * @param {any} boundaries
 * @param {boolean} keep_aspect_ratio
 * @param {any} node_origin
 * @param {any} extent
 * @param {any} child_extent
 * @returns {any}
 */
export function getDimensionsAfterResize(start_values, control_position, pointer_position, boundaries, keep_aspect_ratio, node_origin, extent, child_extent) {
    const ret = wasm.getDimensionsAfterResize(start_values, control_position, pointer_position, boundaries, keep_aspect_ratio, node_origin, extent, child_extent);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns `[centerX, centerY, offsetX, offsetY]` for straight edge endpoints.
 * @param {number} source_x
 * @param {number} source_y
 * @param {number} target_x
 * @param {number} target_y
 * @returns {any}
 */
export function getEdgeCenter(source_x, source_y, target_x, target_y) {
    const ret = wasm.getEdgeCenter(source_x, source_y, target_x, target_y);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Generates the default edge ID.
 * @param {string} source
 * @param {string | null | undefined} source_handle
 * @param {string} target
 * @param {string | null} [target_handle]
 * @returns {string}
 */
export function getEdgeId(source, source_handle, target, target_handle) {
    let deferred5_0;
    let deferred5_1;
    try {
        let ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3;
        try {
            ptr0 = passStringToWasm0(source, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len0 = WASM_VECTOR_LEN;
            ptr1 = isLikeNone(source_handle) ? 0 : passStringToWasm0(source_handle, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len1 = WASM_VECTOR_LEN;
            ptr2 = passStringToWasm0(target, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len2 = WASM_VECTOR_LEN;
            ptr3 = isLikeNone(target_handle) ? 0 : passStringToWasm0(target_handle, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            len3 = WASM_VECTOR_LEN;
        } catch (e) {
            if (ptr3) { wasm.__wbindgen_free(ptr3, len3 * 1, 1); }
            if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
            if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
            if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
            throw e;
        }
        const ret = wasm.getEdgeId(ptr0, len0, ptr1, len1, ptr2, len2, ptr3, len3);
        deferred5_0 = ret[0];
        deferred5_1 = ret[1];
        return getStringFromWasm0(ret[0], ret[1]);
    } finally {
        wasm.__wbindgen_free(deferred5_0, deferred5_1, 1);
    }
}

/**
 * Resolves edge endpoint coordinates between two internal nodes, with optional diagnostic.
 * @param {string} edge_id
 * @param {any} source_node
 * @param {string | null | undefined} source_handle_id
 * @param {any} target_node
 * @param {string | null | undefined} target_handle_id
 * @param {any} connection_mode
 * @returns {any}
 */
export function getEdgePosition(edge_id, source_node, source_handle_id, target_node, target_handle_id, connection_mode) {
    let ptr0, len0, ptr1, len1, ptr2, len2;
    try {
        ptr0 = passStringToWasm0(edge_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = isLikeNone(source_handle_id) ? 0 : passStringToWasm0(source_handle_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len1 = WASM_VECTOR_LEN;
        ptr2 = isLikeNone(target_handle_id) ? 0 : passStringToWasm0(target_handle_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        len2 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr2) { wasm.__wbindgen_free(ptr2, len2 * 1, 1); }
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
        throw e;
    }
    const ret = wasm.getEdgePosition(ptr0, len0, source_node, ptr1, len1, target_node, ptr2, len2, connection_mode);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes CSS transform string for an `EdgeToolbar`.
 * @param {number} x
 * @param {number} y
 * @param {number} zoom
 * @param {any} align_x
 * @param {any} align_y
 * @returns {string}
 */
export function getEdgeToolbarTransform(x, y, zoom, align_x, align_y) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.getEdgeToolbarTransform(x, y, zoom, align_x, align_y);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Computes deletable nodes and edges including cascading subflow children and attached edges.
 * @param {any} node_ids
 * @param {any} edge_ids
 * @param {any} nodes
 * @param {any} edges
 * @returns {any}
 */
export function getElementsToRemove(node_ids, edge_ids, nodes, edges) {
    const ret = wasm.getElementsToRemove(node_ids, edge_ids, nodes, edges);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes elevated z-index for an edge.
 * @param {any} source_node
 * @param {any} target_node
 * @param {boolean} selected
 * @param {number} z_index
 * @param {boolean} elevate_on_select
 * @param {any} z_index_mode
 * @returns {number}
 */
export function getElevatedEdgeZIndex(source_node, target_node, selected, z_index, elevate_on_select, z_index_mode) {
    const ret = wasm.getElevatedEdgeZIndex(source_node, target_node, selected, z_index, elevate_on_select, z_index_mode);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0];
}

/**
 * Computes the flow-space attachment point (or center) of a handle on an internal node.
 * @param {any} node
 * @param {any} handle
 * @param {any} fallback_position
 * @param {boolean | null} [center]
 * @returns {any}
 */
export function getHandlePosition(node, handle, fallback_position, center) {
    const ret = wasm.getHandlePosition(node, handle, fallback_position, isLikeNone(center) ? 0xFFFFFF : center ? 1 : 0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns incomer nodes for `node_id`.
 * @param {string} node_id
 * @param {any} nodes
 * @param {any} edges
 * @returns {any}
 */
export function getIncomers(node_id, nodes, edges) {
    const ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.getIncomers(ptr0, len0, nodes, edges);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Generates a deterministic SVG marker ID.
 * @param {any} marker
 * @param {string | null} [flow_id]
 * @returns {string}
 */
export function getMarkerId(marker, flow_id) {
    let deferred3_0;
    let deferred3_1;
    try {
        var ptr0 = isLikeNone(flow_id) ? 0 : passStringToWasm0(flow_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
        var len0 = WASM_VECTOR_LEN;
        const ret = wasm.getMarkerId(marker, ptr0, len0);
        var ptr2 = ret[0];
        var len2 = ret[1];
        if (ret[3]) {
            ptr2 = 0; len2 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred3_0 = ptr2;
        deferred3_1 = len2;
        return getStringFromWasm0(ptr2, len2);
    } finally {
        wasm.__wbindgen_free(deferred3_0, deferred3_1, 1);
    }
}

/**
 * Returns the resolved dimensions of a node.
 * @param {any} node
 * @returns {any}
 */
export function getNodeDimensions(node) {
    const ret = wasm.getNodeDimensions(node);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns a node's top-left position adjusted for its anchor origin.
 * @param {any} node
 * @param {any} node_origin
 * @returns {any}
 */
export function getNodePositionWithOrigin(node, node_origin) {
    const ret = wasm.getNodePositionWithOrigin(node, node_origin);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes CSS transform string for a `NodeToolbar`.
 * @param {any} node_rect
 * @param {any} viewport
 * @param {any} position
 * @param {number} offset
 * @param {any} align
 * @returns {string}
 */
export function getNodeToolbarTransform(node_rect, viewport, position, offset, align) {
    let deferred2_0;
    let deferred2_1;
    try {
        const ret = wasm.getNodeToolbarTransform(node_rect, viewport, position, offset, align);
        var ptr1 = ret[0];
        var len1 = ret[1];
        if (ret[3]) {
            ptr1 = 0; len1 = 0;
            throw takeFromExternrefTable0(ret[2]);
        }
        deferred2_0 = ptr1;
        deferred2_1 = len1;
        return getStringFromWasm0(ptr1, len1);
    } finally {
        wasm.__wbindgen_free(deferred2_0, deferred2_1, 1);
    }
}

/**
 * Computes the bounding rectangle enclosing `nodes`.
 * @param {any} nodes
 * @param {any} node_origin
 * @returns {any}
 */
export function getNodesBounds(nodes, node_origin) {
    const ret = wasm.getNodesBounds(nodes, node_origin);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Returns outgoer nodes for `node_id`.
 * @param {string} node_id
 * @param {any} nodes
 * @param {any} edges
 * @returns {any}
 */
export function getOutgoers(node_id, nodes, edges) {
    const ptr0 = passStringToWasm0(node_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    const len0 = WASM_VECTOR_LEN;
    const ret = wasm.getOutgoers(ptr0, len0, nodes, edges);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes the ceiled overlapping area between two `Rect`s.
 * @param {any} rect_a
 * @param {any} rect_b
 * @returns {number}
 */
export function getOverlappingArea(rect_a, rect_b) {
    const ret = wasm.getOverlappingArea(rect_a, rect_b);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0];
}

/**
 * Computes the ceiled overlapping area between two axis-aligned rectangles.
 * @param {number} a_x
 * @param {number} a_y
 * @param {number} a_w
 * @param {number} a_h
 * @param {number} b_x
 * @param {number} b_y
 * @param {number} b_w
 * @param {number} b_h
 * @returns {number}
 */
export function getRectsOverlappingArea(a_x, a_y, a_w, a_h, b_x, b_y, b_w, b_h) {
    const ret = wasm.getRectsOverlappingArea(a_x, a_y, a_w, a_h, b_x, b_y, b_w, b_h);
    return ret;
}

/**
 * Computes a simplified cubic bezier SVG path.
 * @param {number} source_x
 * @param {number} source_y
 * @param {any} source_position
 * @param {number} target_x
 * @param {number} target_y
 * @param {any} target_position
 * @returns {any}
 */
export function getSimpleBezierPath(source_x, source_y, source_position, target_x, target_y, target_position) {
    const ret = wasm.getSimpleBezierPath(source_x, source_y, source_position, target_x, target_y, target_position);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes a rounded orthogonal smooth-step SVG path.
 * @param {number} source_x
 * @param {number} source_y
 * @param {any} source_position
 * @param {number} target_x
 * @param {number} target_y
 * @param {any} target_position
 * @param {number | null} [border_radius]
 * @param {number | null} [center_x]
 * @param {number | null} [center_y]
 * @param {number | null} [offset]
 * @param {number | null} [step_position]
 * @returns {any}
 */
export function getSmoothStepPath(source_x, source_y, source_position, target_x, target_y, target_position, border_radius, center_x, center_y, offset, step_position) {
    const ret = wasm.getSmoothStepPath(source_x, source_y, source_position, target_x, target_y, target_position, !isLikeNone(border_radius), isLikeNone(border_radius) ? 0 : border_radius, !isLikeNone(center_x), isLikeNone(center_x) ? 0 : center_x, !isLikeNone(center_y), isLikeNone(center_y) ? 0 : center_y, !isLikeNone(offset), isLikeNone(offset) ? 0 : offset, !isLikeNone(step_position), isLikeNone(step_position) ? 0 : step_position);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Batch-computes smooth-step SVG paths and label metadata from packed typed arrays.
 *
 * `coords` contains `4 * N` floats `[sx, sy, tx, ty, ...]` and `positions` contains `2 * N`
 * bytes `[sourcePos, targetPos, ...]` encoded as `0 = left, 1 = top, 2 = right, 3 = bottom`.
 * @param {Float64Array | number[]} coords
 * @param {Uint8Array | number[]} positions
 * @param {number | null} [border_radius]
 * @param {number | null} [offset]
 * @param {number | null} [step_position]
 * @returns {any}
 */
export function getSmoothStepPathsBatch(coords, positions, border_radius, offset, step_position) {
    const val3 = +(isLikeNone(border_radius) ? 0 : border_radius);
    const val4 = +(isLikeNone(offset) ? 0 : offset);
    const val5 = +(isLikeNone(step_position) ? 0 : step_position);
    let ptr0, len0, ptr1, len1;
    try {
        ptr0 = passArrayF64ToWasm0(coords, wasm.__wbindgen_malloc);
        len0 = WASM_VECTOR_LEN;
        ptr1 = passArray8ToWasm0(positions, wasm.__wbindgen_malloc);
        len1 = WASM_VECTOR_LEN;
    } catch (e) {
        if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
        if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 8, 8); }
        throw e;
    }
    const ret = wasm.getSmoothStepPathsBatch(ptr0, len0, ptr1, len1, !isLikeNone(border_radius), val3, !isLikeNone(offset), val4, !isLikeNone(step_position), val5);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes a sharp right-angle step SVG path.
 * @param {number} source_x
 * @param {number} source_y
 * @param {any} source_position
 * @param {number} target_x
 * @param {number} target_y
 * @param {any} target_position
 * @param {number | null} [offset]
 * @returns {any}
 */
export function getStepPath(source_x, source_y, source_position, target_x, target_y, target_position, offset) {
    const ret = wasm.getStepPath(source_x, source_y, source_position, target_x, target_y, target_position, !isLikeNone(offset), isLikeNone(offset) ? 0 : offset);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes a straight line SVG path.
 * @param {number} source_x
 * @param {number} source_y
 * @param {number} target_x
 * @param {number} target_y
 * @returns {any}
 */
export function getStraightPath(source_x, source_y, target_x, target_y) {
    const ret = wasm.getStraightPath(source_x, source_y, target_x, target_y);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes a viewport fitting `bounds` inside `(width, height)`.
 * @param {any} bounds
 * @param {number} width
 * @param {number} height
 * @param {number} min_zoom
 * @param {number} max_zoom
 * @param {any} padding
 * @returns {any}
 */
export function getViewportForBounds(bounds, width, height, min_zoom, max_zoom, padding) {
    const ret = wasm.getViewportForBounds(bounds, width, height, min_zoom, max_zoom, padding);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Computes parent expansion position/dimension changes and compensating child shifts.
 * @param {any} children
 * @param {any} nodes
 * @param {any} parents
 * @param {any} node_origin
 * @returns {any}
 */
export function handleExpandParent(children, nodes, parents, node_origin) {
    const ret = wasm.handleExpandParent(children, nodes, parents, node_origin);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Installs a readable panic hook in the browser console when built with the `debug` feature.
 */
export function init_panic_hook() {
    wasm.init_panic_hook();
}

/**
 * Returns `true` when the bounding box spanning `source_node` and `target_node` overlaps the viewport.
 * @param {any} source_node
 * @param {any} target_node
 * @param {number} width
 * @param {number} height
 * @param {any} transform
 * @returns {boolean}
 */
export function isEdgeVisible(source_node, target_node, width, height, transform) {
    const ret = wasm.isEdgeVisible(source_node, target_node, width, height, transform);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}

/**
 * Returns `true` when `overlapping_area` covers the full non-zero area of `rect`.
 * @param {number} overlapping_area
 * @param {any} rect
 * @returns {boolean}
 */
export function isRectFullyOverlapped(overlapping_area, rect) {
    const ret = wasm.isRectFullyOverlapped(overlapping_area, rect);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}

/**
 * Returns `true` if a node has both width and height defined.
 * @param {any} node
 * @returns {boolean}
 */
export function nodeHasDimensions(node) {
    const ret = wasm.nodeHasDimensions(node);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return ret[0] !== 0;
}

/**
 * Converts a `Node` into a `Box2D`.
 * @param {any} node
 * @param {any} node_origin
 * @returns {any}
 */
export function nodeToBox(node, node_origin) {
    const ret = wasm.nodeToBox(node, node_origin);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Converts a `Node` into a `Rect`.
 * @param {any} node
 * @param {any} node_origin
 * @returns {any}
 */
export function nodeToRect(node, node_origin) {
    const ret = wasm.nodeToRect(node, node_origin);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Converts screen coordinates to flow coordinates.
 * @param {any} point
 * @param {any} transform
 * @param {boolean | null | undefined} snap_to_grid
 * @param {any} snap_grid
 * @returns {any}
 */
export function pointToRendererPoint(point, transform, snap_to_grid, snap_grid) {
    const ret = wasm.pointToRendererPoint(point, transform, isLikeNone(snap_to_grid) ? 0xFFFFFF : snap_to_grid ? 1 : 0, snap_grid);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Reconnects an existing edge to a new connection, with optional custom ID override.
 * @param {any} old_edge
 * @param {any} new_connection
 * @param {any} edges
 * @param {boolean | null} [should_replace_id]
 * @param {string | null} [custom_edge_id]
 * @returns {any}
 */
export function reconnectEdge(old_edge, new_connection, edges, should_replace_id, custom_edge_id) {
    var ptr0 = isLikeNone(custom_edge_id) ? 0 : passStringToWasm0(custom_edge_id, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
    var len0 = WASM_VECTOR_LEN;
    const ret = wasm.reconnectEdge(old_edge, new_connection, edges, isLikeNone(should_replace_id) ? 0xFFFFFF : should_replace_id ? 1 : 0, ptr0, len0);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Converts a `Rect` into a `Box2D`.
 * @param {any} rect
 * @returns {any}
 */
export function rectToBox(rect) {
    const ret = wasm.rectToBox(rect);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Converts flow coordinates to screen coordinates.
 * @param {any} point
 * @param {any} transform
 * @returns {any}
 */
export function rendererPointToPoint(point, transform) {
    const ret = wasm.rendererPointToPoint(point, transform);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}

/**
 * Snaps a position to `snapGrid`.
 * @param {any} pos
 * @param {any} snap_grid
 * @returns {any}
 */
export function snapPosition(pos, snap_grid) {
    const ret = wasm.snapPosition(pos, snap_grid);
    if (ret[2]) {
        throw takeFromExternrefTable0(ret[1]);
    }
    return takeFromExternrefTable0(ret[0]);
}
function __wbg_get_imports() {
    const import0 = {
        __proto__: null,
        __wbg_Error_208446807d0d1e30: function(arg0, arg1) {
            const ret = Error(getStringFromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_Number_ff192a72a0dcdf6d: function(arg0) {
            const ret = Number(arg0);
            return ret;
        },
        __wbg_String_8564e559799eccda: function(arg0, arg1) {
            const ret = String(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_bigint_get_as_i64_11da4b52cd0aedef: function(arg0, arg1) {
            const v = arg1;
            const ret = typeof(v) === 'bigint' ? v : undefined;
            getDataViewMemory0().setBigInt64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? BigInt(0) : ret, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_boolean_get_4f1baf9a00be3c74: function(arg0) {
            const v = arg0;
            const ret = typeof(v) === 'boolean' ? v : undefined;
            return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
        },
        __wbg___wbindgen_debug_string_f249a2a76caa9a55: function(arg0, arg1) {
            const ret = debugString(arg1);
            const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_in_3f58a9d3b3a7eed2: function(arg0, arg1) {
            const ret = arg0 in arg1;
            return ret;
        },
        __wbg___wbindgen_is_bigint_5fa10641e039d3ef: function(arg0) {
            const ret = typeof(arg0) === 'bigint';
            return ret;
        },
        __wbg___wbindgen_is_function_741ff2bb612836f5: function(arg0) {
            const ret = typeof(arg0) === 'function';
            return ret;
        },
        __wbg___wbindgen_is_null_c22311b1cc228e3a: function(arg0) {
            const ret = arg0 === null;
            return ret;
        },
        __wbg___wbindgen_is_object_8b968c3ab8e96595: function(arg0) {
            const val = arg0;
            const ret = typeof(val) === 'object' && val !== null;
            return ret;
        },
        __wbg___wbindgen_is_string_fc456fee5d3317de: function(arg0) {
            const ret = typeof(arg0) === 'string';
            return ret;
        },
        __wbg___wbindgen_is_undefined_be5b34249ff1fc15: function(arg0) {
            const ret = arg0 === undefined;
            return ret;
        },
        __wbg___wbindgen_jsval_eq_38d7bfbe4cc84039: function(arg0, arg1) {
            const ret = arg0 === arg1;
            return ret;
        },
        __wbg___wbindgen_jsval_loose_eq_b2f214e2e4b30e36: function(arg0, arg1) {
            const ret = arg0 == arg1;
            return ret;
        },
        __wbg___wbindgen_number_get_934b640d0889af78: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'number' ? obj : undefined;
            getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
        },
        __wbg___wbindgen_string_get_7ce8eee7fd327545: function(arg0, arg1) {
            const obj = arg1;
            const ret = typeof(obj) === 'string' ? obj : undefined;
            var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            var len1 = WASM_VECTOR_LEN;
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
            getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
        },
        __wbg___wbindgen_throw_4c88d8bf264fd984: function(arg0, arg1) {
            throw new Error(getStringFromWasm0(arg0, arg1));
        },
        __wbg_call_40b008ba32f73991: function() { return handleError(function (arg0, arg1) {
            const ret = arg0.call(arg1);
            return ret;
        }, arguments); },
        __wbg_done_57e08d0be6e30c02: function(arg0) {
            const ret = arg0.done;
            return ret;
        },
        __wbg_entries_7bb1459bd9b5c2b9: function(arg0) {
            const ret = Object.entries(arg0);
            return ret;
        },
        __wbg_get_635eea311fa1a291: function() { return handleError(function (arg0, arg1) {
            const ret = Reflect.get(arg0, arg1);
            return ret;
        }, arguments); },
        __wbg_get_d7176cfb76d71114: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_unchecked_e6325ad374eff861: function(arg0, arg1) {
            const ret = arg0[arg1 >>> 0];
            return ret;
        },
        __wbg_get_with_ref_key_fc601247060b7204: function(arg0, arg1) {
            const ret = arg0[arg1];
            return ret;
        },
        __wbg_instanceof_ArrayBuffer_12cdaa4161423e6b: function(arg0) {
            let result;
            try {
                result = arg0 instanceof ArrayBuffer;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Map_0b4fc8b62e73f163: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Map;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_instanceof_Uint8Array_d7aeb0dcb3108fea: function(arg0) {
            let result;
            try {
                result = arg0 instanceof Uint8Array;
            } catch (_) {
                result = false;
            }
            const ret = result;
            return ret;
        },
        __wbg_isArray_bcf1376d0d732d08: function(arg0) {
            const ret = Array.isArray(arg0);
            return ret;
        },
        __wbg_isSafeInteger_1a35ba4d31e71d38: function(arg0) {
            const ret = Number.isSafeInteger(arg0);
            return ret;
        },
        __wbg_iterator_e4c5e8f68ada7b58: function() {
            const ret = Symbol.iterator;
            return ret;
        },
        __wbg_length_186163212ffe79c3: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_length_b03a0fabb109b1e9: function(arg0) {
            const ret = arg0.length;
            return ret;
        },
        __wbg_new_13de428334042d26: function(arg0) {
            const ret = new Uint8Array(arg0);
            return ret;
        },
        __wbg_new_37eb45aaf5eeb820: function() {
            const ret = new Array();
            return ret;
        },
        __wbg_new_7075786089b89c5e: function() {
            const ret = new Map();
            return ret;
        },
        __wbg_new_cd4348290afae586: function() {
            const ret = new Object();
            return ret;
        },
        __wbg_new_from_slice_aaf85a9746711968: function(arg0, arg1) {
            const ret = new Float64Array(getArrayF64FromWasm0(arg0, arg1));
            return ret;
        },
        __wbg_new_with_length_a3dc62dea6e2e158: function(arg0) {
            const ret = new Array(arg0 >>> 0);
            return ret;
        },
        __wbg_next_178c1651c11432b3: function(arg0) {
            const ret = arg0.next;
            return ret;
        },
        __wbg_next_af5ac6a08bb0a717: function() { return handleError(function (arg0) {
            const ret = arg0.next();
            return ret;
        }, arguments); },
        __wbg_now_463ac581d2fc7ea3: function() {
            const ret = Date.now();
            return ret;
        },
        __wbg_prototypesetcall_13162965d1fe7aa3: function(arg0, arg1, arg2) {
            Uint8Array.prototype.set.call(getArrayU8FromWasm0(arg0, arg1), arg2);
        },
        __wbg_set_2793479888329cb6: function() { return handleError(function (arg0, arg1, arg2) {
            const ret = Reflect.set(arg0, arg1, arg2);
            return ret;
        }, arguments); },
        __wbg_set_8282f7e0d2d01336: function(arg0, arg1, arg2) {
            const ret = arg0.set(arg1, arg2);
            return ret;
        },
        __wbg_set_d2d33b52458e984a: function(arg0, arg1, arg2) {
            arg0[arg1 >>> 0] = arg2;
        },
        __wbg_set_e4b9a833d288759a: function(arg0, arg1, arg2) {
            arg0[arg1] = arg2;
        },
        __wbg_value_e0f328965e184931: function(arg0) {
            const ret = arg0.value;
            return ret;
        },
        __wbindgen_generic_0000000000000001: function(arg0) {
            // Cast intrinsic for `F64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000002: function(arg0) {
            // Cast intrinsic for `I64 -> Externref`.
            const ret = arg0;
            return ret;
        },
        __wbindgen_generic_0000000000000003: function(arg0, arg1) {
            // Cast intrinsic for `Ref(String) -> Externref`.
            const ret = getStringFromWasm0(arg0, arg1);
            return ret;
        },
        __wbindgen_generic_0000000000000004: function(arg0) {
            // Cast intrinsic for `U64 -> Externref`.
            const ret = BigInt.asUintN(64, arg0);
            return ret;
        },
        __wbindgen_init_externref_table: function() {
            const table = wasm.__wbindgen_externrefs;
            table.set(0, undefined);
            table.set(1024, undefined);
            table.set(1025, null);
            table.set(1026, true);
            table.set(1027, false);
        },
    };
    return {
        __proto__: null,
        "./wasmflow_wasm_bg.js": import0,
    };
}

const WasmFlowEngineFinalization = (typeof FinalizationRegistry === 'undefined')
    ? { register: () => {}, unregister: () => {} }
    : new FinalizationRegistry(ptr => wasm.__wbg_wasmflowengine_free(ptr, 1));

function addToExternrefTable0(obj) {
    const idx = wasm.__externref_table_alloc();
    wasm.__wbindgen_externrefs.set(idx, obj);
    return idx;
}

function debugString(val) {
    switch (typeof val) {
        // primitive types
        case 'number':
        case 'boolean':
        case 'undefined':
        return `${val}`;
        case 'string':
        return JSON.stringify(val);
        case 'bigint':
        return `${val}n`;
        case 'symbol':
        return val.description !== undefined
            ? `Symbol(${val.description})`
            : 'Symbol';
        case 'function':
        return typeof val.name === 'string' && val.name !== ''
            ? `Function(${val.name})`
            : 'Function';
        case 'object': {
            if (val === null) {
                return 'null';
            }
            // objects
            if (Array.isArray(val)) {
                return '[' + Array.from(val, debugString).join(', ') + ']';
            }
            // errors
            if (val instanceof Error) {
                return `${val.name}: ${val.message}\n${val.stack}`;
            }

            const toStringOutput = toString.call(val);
            // Test for built-in
            const className = /\[object ([^\]]+)\]/.exec(toStringOutput)?.[1];

            // Failed to match the standard '[object ClassName]'
            if (className === undefined) {
                return toStringOutput;
            }
            if (className === 'Object') {
                // we're a user defined class or Object
                // JSON.stringify avoids problems with cycles, and is generally much
                // easier than looping through ownProperties of `val`.
                try {
                    return 'Object(' + JSON.stringify(val) + ')';
                } catch (_) {
                    return 'Object';
                }
            }
            // TODO we could test for more things here, like `Set`s and `Map`s.
            return className;
        }
        // Per MDN: 'This list of values is exhaustive.'
        // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#description
    }
}

function getArrayF64FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getFloat64ArrayMemory0().subarray(ptr / 8, ptr / 8 + len);
}

function getArrayU8FromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
}

let cachedDataViewMemory0 = null;
function getDataViewMemory0() {
    if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
        cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
    }
    return cachedDataViewMemory0;
}

let cachedFloat64ArrayMemory0 = null;
function getFloat64ArrayMemory0() {
    if (cachedFloat64ArrayMemory0 === null || cachedFloat64ArrayMemory0.byteLength === 0) {
        cachedFloat64ArrayMemory0 = new Float64Array(wasm.memory.buffer);
    }
    return cachedFloat64ArrayMemory0;
}

function getStringFromWasm0(ptr, len) {
    ptr = ptr >>> 0;
    return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
}

let cachedUint8ArrayMemory0 = null;
function getUint8ArrayMemory0() {
    if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
        cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
    }
    return cachedUint8ArrayMemory0;
}

function handleError(f, args) {
    try {
        return f.apply(this, args);
    } catch (e) {
        const idx = addToExternrefTable0(e);
        wasm.__wbindgen_exn_store(idx);
    }
}

function isLikeNone(x) {
    return x === undefined || x === null;
}

function passArray8ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 1, 1) >>> 0;
    getUint8ArrayMemory0().set(arg, ptr / 1);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passArrayF64ToWasm0(arg, malloc) {
    const ptr = malloc(arg.length * 8, 8) >>> 0;
    getFloat64ArrayMemory0().set(arg, ptr / 8);
    WASM_VECTOR_LEN = arg.length;
    return ptr;
}

function passStringToWasm0(arg, malloc, realloc) {
    if (realloc === undefined) {
        const buf = cachedTextEncoder.encode(arg);
        const ptr = malloc(buf.length, 1) >>> 0;
        getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
        WASM_VECTOR_LEN = buf.length;
        return ptr;
    }

    let len = arg.length;
    let ptr = malloc(len, 1) >>> 0;

    const mem = getUint8ArrayMemory0();

    let offset = 0;

    for (; offset < len; offset++) {
        const code = arg.charCodeAt(offset);
        if (code > 0x7F) break;
        mem[ptr + offset] = code;
    }
    if (offset !== len) {
        if (offset !== 0) {
            arg = arg.slice(offset);
        }
        ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
        const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
        const ret = cachedTextEncoder.encodeInto(arg, view);

        offset += ret.written;
        ptr = realloc(ptr, len, offset, 1) >>> 0;
    }

    WASM_VECTOR_LEN = offset;
    return ptr;
}

function takeFromExternrefTable0(idx) {
    const value = wasm.__wbindgen_externrefs.get(idx);
    wasm.__externref_table_dealloc(idx);
    return value;
}

let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
cachedTextDecoder.decode();
const MAX_SAFARI_DECODE_BYTES = 2146435072;
let numBytesDecoded = 0;
function decodeText(bytes) {
    numBytesDecoded += bytes.length;
    if (numBytesDecoded >= MAX_SAFARI_DECODE_BYTES) {
        cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
        cachedTextDecoder.decode();
        numBytesDecoded = bytes.length;
    }
    return cachedTextDecoder.decode(bytes);
}

const cachedTextEncoder = new TextEncoder();

if (!('encodeInto' in cachedTextEncoder)) {
    cachedTextEncoder.encodeInto = function (arg, view) {
        const buf = cachedTextEncoder.encode(arg);
        view.set(buf);
        return {
            read: arg.length,
            written: buf.length
        };
    };
}

let WASM_VECTOR_LEN = 0;

let wasmModule, wasmInstance, wasm;
function __wbg_finalize_init(instance, module) {
    wasmInstance = instance;
    wasm = instance.exports;
    wasmModule = module;
    cachedDataViewMemory0 = null;
    cachedFloat64ArrayMemory0 = null;
    cachedUint8ArrayMemory0 = null;
    wasm.__wbindgen_start();
    return wasm;
}

async function __wbg_load(module, imports) {
    if (typeof Response === 'function' && module instanceof Response) {
        if (!module.ok) {
            throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
        }

        if (typeof WebAssembly.instantiateStreaming === 'function') {
            try {
                return await WebAssembly.instantiateStreaming(module, imports);
            } catch (e) {
                const validResponse = expectedResponseType(module.type);

                if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                    console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                } else { throw e; }
            }
        }

        const bytes = await module.arrayBuffer();
        return await WebAssembly.instantiate(bytes, imports);
    } else {
        const instance = await WebAssembly.instantiate(module, imports);

        if (instance instanceof WebAssembly.Instance) {
            return { instance, module };
        } else {
            return instance;
        }
    }

    function expectedResponseType(type) {
        switch (type) {
            case 'basic': case 'cors': case 'default': return true;
        }
        return false;
    }
}

function initSync(module) {
    if (wasm !== undefined) return wasm;


    if (module !== undefined) {
        if (Object.getPrototypeOf(module) === Object.prototype) {
            ({module} = module)
        } else {
            console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
        }
    }

    const imports = __wbg_get_imports();
    if (!(module instanceof WebAssembly.Module)) {
        module = new WebAssembly.Module(module);
    }
    const instance = new WebAssembly.Instance(module, imports);
    return __wbg_finalize_init(instance, module);
}

let __wbg_init_promise;
async function __wbg_init(module_or_path) {
    if (wasm !== undefined) return wasm;
    if (__wbg_init_promise === undefined) {
        __wbg_init_promise = __wbg_init_once(module_or_path);
        __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
    }
    return __wbg_init_promise;
}

async function __wbg_init_once(module_or_path) {

    if (module_or_path !== undefined) {
        if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
            ({module_or_path} = module_or_path)
        } else {
            console.warn('using deprecated parameters for the initialization function; pass a single object instead')
        }
    }

    if (module_or_path === undefined) {
        module_or_path = new URL('wasmflow_wasm_bg.wasm', import.meta.url);
    }
    const imports = __wbg_get_imports();

    if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
        module_or_path = fetch(module_or_path);
    }

    const { instance, module } = await __wbg_load(await module_or_path, imports);

    return __wbg_finalize_init(instance, module);
}

export { initSync, __wbg_init as default };

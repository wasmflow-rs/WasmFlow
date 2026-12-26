/* tslint:disable */
/* eslint-disable */

/**
 * Unified Rust/WASM flow engine owning graph state, spatial index, and interaction controllers.
 */
export class WasmFlowEngine {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Cancels the active connection gesture.
     */
    cancelConnection(): void;
    /**
     * Cancels any active viewport transition.
     */
    cancelViewportTransition(): void;
    /**
     * Computes reparented relative position for `node_id`.
     */
    changeParent(node_id: string, parent_id?: string | null): any;
    /**
     * Computes a viewport enclosing `bounds`.
     */
    computeFitBounds(bounds: any, padding: any): any;
    /**
     * Computes a viewport fitting current nodes.
     */
    computeFitView(options: any): any;
    /**
     * Computes MiniMap layout (viewBox, cutout mask path, visible node rects).
     */
    computeMiniMapLayout(minimap_width: number, minimap_height: number, offset_scale?: number | null): any;
    /**
     * Pans the viewport from a MiniMap pointer drag delta.
     */
    computeMiniMapPan(delta_x: number, delta_y: number, view_scale: number, inverse_pan: boolean): any;
    /**
     * Computes only the MiniMap SVG viewport, scale, and cutout mask path in O(1).
     */
    computeMiniMapViewport(minimap_width: number, minimap_height: number, offset_scale?: number | null): any;
    /**
     * Computes target zoom from a MiniMap wheel event.
     */
    computeMiniMapZoom(delta_y: number, delta_mode: number, ctrl_key: boolean, is_mac: boolean, zoom_step: number): any;
    /**
     * Computes a viewport centered on `(x, y)` at optional `zoom`.
     */
    computeSetCenter(x: number, y: number, zoom?: number | null): any;
    /**
     * Constrains auto-pan delta while dragging extent-limited nodes.
     */
    constrainAutoPan(dx: number, dy: number): any;
    /**
     * Computes cascading deletable nodes and edges from the store.
     */
    deleteElements(node_ids: any, edge_ids: any): any;
    /**
     * Finalizes the active connection gesture.
     */
    endConnection(): any;
    /**
     * Ends the active node drag gesture.
     */
    endDrag(): any;
    /**
     * Ends the active resize gesture.
     */
    endResize(): any;
    /**
     * Snaps the active viewport transition to its constrained target and clears it.
     */
    finishViewportTransition(): any;
    /**
     * Projects flow-space coordinates into pane-relative screen coordinates.
     */
    flowToScreenPosition(x: number, y: number): any;
    /**
     * Finds the closest handle to a flow coordinate within `connectionRadius`.
     */
    getClosestHandle(flow_x: number, flow_y: number, from_node_id: string, from_type: any, from_handle_id?: string | null, radius?: number | null): any;
    /**
     * Batch-computes handle positions, SVG paths, and z-indices for all visible edges.
     */
    getEdgeGeometries(only_render_visible?: boolean | null): any;
    /**
     * Returns a single internal node by ID or `undefined`.
     */
    getInternalNode(id: string): any;
    /**
     * Returns all adopted internal nodes as a plain JS array.
     */
    getInternalNodes(): any;
    /**
     * Returns IDs of nodes intersecting `area`.
     */
    getIntersectingNodeIds(area: any, partially: boolean, exclude_id?: string | null): any;
    /**
     * Returns telemetry metrics for the DevTools / Stress benchmark HUD.
     */
    getMetrics(): any;
    /**
     * Packs visible MiniMap node rects into a flat `Float64Array` (`[x, y, w, h, selected, ...]`).
     */
    getMiniMapNodeRects(): Float64Array;
    /**
     * Returns visible node rectangles for the MiniMap SVG (cache across pan/zoom frames).
     */
    getMiniMapNodes(): any;
    /**
     * Returns connections attached to a node (optionally filtered by handle type and ID).
     */
    getNodeConnections(node_id: string, handle_type: any, handle_id?: string | null): any;
    /**
     * Returns node IDs inside a pane-space selection rectangle.
     */
    getNodesInside(rect: any, partially: boolean, exclude_non_selectable: boolean): any;
    /**
     * Returns the current camera viewport.
     */
    getViewport(): any;
    /**
     * Returns visible edge IDs.
     */
    getVisibleEdgeIds(only_render_visible?: boolean | null): any;
    /**
     * Returns visible node IDs using the spatial grid when culling is enabled.
     */
    getVisibleNodeIds(only_render_visible?: boolean | null): any;
    /**
     * Checks whether `rect` intersects `area`.
     */
    isRectIntersecting(rect: any, area: any, partially: boolean): boolean;
    /**
     * Computes nudge position changes for all selected draggable nodes.
     */
    moveSelectedNodes(dx: number, dy: number): any;
    /**
     * Constructs a new engine instance with optional initial options JSON.
     */
    constructor(options: any);
    /**
     * Pans the viewport by `(dx, dy)` screen pixels.
     */
    panBy(dx: number, dy: number): any;
    /**
     * Starts a pane pointer drag gesture.
     */
    panPointerDown(x: number, y: number): void;
    /**
     * Updates a pane pointer drag gesture.
     */
    panPointerMove(x: number, y: number, threshold: number): any;
    /**
     * Ends a pane pointer drag gesture.
     */
    panPointerUp(): boolean;
    /**
     * Ends a pinch gesture.
     */
    pinchEnd(): void;
    /**
     * Updates a pinch gesture.
     */
    pinchMove(x1: number, y1: number, x2: number, y2: number): any;
    /**
     * Begins a pinch gesture.
     */
    pinchStart(x1: number, y1: number, x2: number, y2: number): void;
    /**
     * Samples the active viewport transition at an already-eased interpolation factor `t`.
     */
    sampleTransitionAt(t: number): any;
    /**
     * Projects pane-relative screen coordinates into flow space.
     */
    screenToFlowPosition(x: number, y: number, snap_to_grid?: boolean | null): any;
    /**
     * Adopts a new edge list and refreshes the multi-key connection index.
     */
    setEdges(edges: any): void;
    /**
     * Adopts a new user node list, resolves subflows, and rebuilds the spatial grid.
     */
    setNodes(nodes: any): any;
    /**
     * Sets the camera viewport using scalar coordinates (avoids JS object deserialization).
     */
    setViewportCoords(x: number, y: number, zoom: number): any;
    /**
     * Updates container width/height used for culling and constraints.
     */
    setViewportSize(width: number, height: number): void;
    /**
     * Sets the camera viewport immediately (constrained).
     */
    setViewport(viewport: any): any;
    /**
     * Begins a handle connection gesture.
     */
    startConnection(node_id: string, handle_type: any, handle_id: string | null | undefined, pointer_x: number, pointer_y: number): any;
    /**
     * Starts a node or multi-selection drag gesture.
     */
    startDrag(screen_x: number, screen_y: number, flow_x: number, flow_y: number, node_id: string | null | undefined, multi_selection_active: boolean): any;
    /**
     * Begins resizing `node_id`.
     */
    startResize(node_id: string, control_position: any, flow_x: number, flow_y: number, boundaries: any, keep_aspect_ratio: boolean, resize_direction: any): any;
    /**
     * Starts an animated viewport transition.
     */
    startViewportTransition(target: any, duration_ms: number, interpolate: any, now_ms: number): any;
    /**
     * Silently syncs the camera viewport from controlled props without emitting move callbacks.
     */
    syncViewport(viewport: any): boolean;
    /**
     * Advances the active viewport transition.
     */
    tickViewportTransition(now_ms: number): any;
    /**
     * Updates an active handle connection gesture.
     */
    updateConnection(pointer_x: number, pointer_y: number, candidate_handle: any, is_connectable: boolean, custom_valid?: boolean | null): any;
    /**
     * Updates an active node drag gesture.
     */
    updateDrag(screen_x: number, screen_y: number, flow_x: number, flow_y: number, multi_selection_active: boolean): any;
    /**
     * Applies a batch of measured DOM node dimensions and handle bounds.
     */
    updateNodeMeasurements(updates: any): any;
    /**
     * Updates engine options and syncs zoom/translation extents.
     */
    updateOptions(options: any): void;
    /**
     * Updates an active resize gesture.
     */
    updateResize(flow_x: number, flow_y: number): any;
    /**
     * Updates viewport and returns visible node/edge IDs plus O(1) MiniMap viewport in one call.
     */
    updateViewportFrame(x: number, y: number, zoom: number, minimap_width: number, minimap_height: number, offset_scale?: number | null, only_render_visible?: boolean | null): any;
    /**
     * Applies wheel pan (`panOnScroll`).
     */
    wheelPan(delta_x: number, delta_y: number, delta_mode: number, shift_key: boolean, is_mac: boolean, mode: any, speed: number): any;
    /**
     * Applies wheel zoom.
     */
    wheelZoom(delta_y: number, delta_mode: number, ctrl_key: boolean, is_mac: boolean, focal_x: number, focal_y: number): any;
    /**
     * Zooms to `target_zoom` anchored at pane-relative `focal_point`.
     */
    zoomAt(target_zoom: number, focal_x: number, focal_y: number): any;
}

/**
 * Adds an edge or connection to an edge list with deduplication.
 */
export function addEdge(edge_or_connection: any, edges: any): any;

/**
 * Applies a batch of edge changes.
 */
export function applyEdgeChanges(changes: any, edges: any): any;

/**
 * Applies a batch of node changes.
 */
export function applyNodeChanges(changes: any, nodes: any): any;

/**
 * Converts a `Box2D` into a `Rect`.
 */
export function boxToRect(b: any): any;

/**
 * Computes auto-pan delta `[dx, dy]`.
 */
export function calcAutoPan(pos: any, bounds: any, speed?: number | null, distance?: number | null): any;

/**
 * Clamps a position inside `extent`, accounting for optional `dimensions`.
 */
export function clampPosition(position: any, extent: any, dimensions: any): any;

/**
 * Clamps a child node's absolute position inside its parent node's bounds.
 */
export function clampPositionToParent(child_position: any, child_dimensions: any, parent: any): any;

/**
 * Recomputes absolute positions, z-indices, and parent flags using [`update_absolute_positions`].
 */
export function computeAbsolutePositions(nodes: any, options: any): any;

/**
 * Adopts user nodes using [`adopt_user_nodes`] and returns computed internals and parent-child topology.
 */
export function computeAdoptedInternals(nodes: any, options: any): any;

/**
 * Creates deduplicated sorted marker definitions for an edge list.
 */
export function createMarkerIds(edges: any, flow_id: string | null | undefined, default_color: string | null | undefined, default_marker_start: any, default_marker_end: any): any;

/**
 * Evaluates a child node's absolute position relative to its parent in `node_lookup`.
 */
export function evaluateAbsolutePosition(position: any, dimensions: any, parent_id: string, node_lookup: any, node_origin: any): any;

/**
 * Computes the midpoint of a cubic bezier edge.
 */
export function getBezierEdgeCenter(source_x: number, source_y: number, target_x: number, target_y: number, source_control_x: number, source_control_y: number, target_control_x: number, target_control_y: number): any;

/**
 * Computes a cubic bezier SVG path and label center.
 */
export function getBezierPath(source_x: number, source_y: number, source_position: any, target_x: number, target_y: number, target_position: any, curvature?: number | null): any;

/**
 * Batch-computes cubic bezier SVG paths and label metadata from packed typed arrays.
 *
 * `coords` contains `4 * N` floats `[sx, sy, tx, ty, ...]` and `positions` contains `2 * N`
 * bytes `[sourcePos, targetPos, ...]` encoded as `0 = left, 1 = top, 2 = right, 3 = bottom`.
 */
export function getBezierPathsBatch(coords: Float64Array | number[], positions: Uint8Array | number[], curvature?: number | null): any;

/**
 * Returns the bounding box enclosing both boxes.
 */
export function getBoundsOfBoxes(box1: any, box2: any): any;

/**
 * Returns the union rectangle enclosing both rectangles.
 */
export function getBoundsOfRects(rect1: any, rect2: any): any;

/**
 * Returns edges connected to any node ID in `node_ids`.
 */
export function getConnectedEdges(node_ids: any, edges: any): any;

/**
 * Returns the lookup key under which connections for a node/handle are stored.
 */
export function getConnectionLookupKey(node_id: string, handle_type: any, handle_id?: string | null): string;

/**
 * Returns `"valid"`, `"invalid"`, or `null` for an optional connection validity flag.
 */
export function getConnectionStatus(is_valid?: boolean | null): any;

/**
 * Computes resized node geometry respecting bounds, extents, and aspect ratio.
 */
export function getDimensionsAfterResize(start_values: any, control_position: any, pointer_position: any, boundaries: any, keep_aspect_ratio: boolean, node_origin: any, extent: any, child_extent: any): any;

/**
 * Returns `[centerX, centerY, offsetX, offsetY]` for straight edge endpoints.
 */
export function getEdgeCenter(source_x: number, source_y: number, target_x: number, target_y: number): any;

/**
 * Generates the default edge ID.
 */
export function getEdgeId(source: string, source_handle: string | null | undefined, target: string, target_handle?: string | null): string;

/**
 * Resolves edge endpoint coordinates between two internal nodes, with optional diagnostic.
 */
export function getEdgePosition(edge_id: string, source_node: any, source_handle_id: string | null | undefined, target_node: any, target_handle_id: string | null | undefined, connection_mode: any): any;

/**
 * Computes CSS transform string for an `EdgeToolbar`.
 */
export function getEdgeToolbarTransform(x: number, y: number, zoom: number, align_x: any, align_y: any): string;

/**
 * Computes deletable nodes and edges including cascading subflow children and attached edges.
 */
export function getElementsToRemove(node_ids: any, edge_ids: any, nodes: any, edges: any): any;

/**
 * Computes elevated z-index for an edge.
 */
export function getElevatedEdgeZIndex(source_node: any, target_node: any, selected: boolean, z_index: number, elevate_on_select: boolean, z_index_mode: any): number;

/**
 * Computes the flow-space attachment point (or center) of a handle on an internal node.
 */
export function getHandlePosition(node: any, handle: any, fallback_position: any, center?: boolean | null): any;

/**
 * Returns incomer nodes for `node_id`.
 */
export function getIncomers(node_id: string, nodes: any, edges: any): any;

/**
 * Generates a deterministic SVG marker ID.
 */
export function getMarkerId(marker: any, flow_id?: string | null): string;

/**
 * Returns the resolved dimensions of a node.
 */
export function getNodeDimensions(node: any): any;

/**
 * Returns a node's top-left position adjusted for its anchor origin.
 */
export function getNodePositionWithOrigin(node: any, node_origin: any): any;

/**
 * Computes CSS transform string for a `NodeToolbar`.
 */
export function getNodeToolbarTransform(node_rect: any, viewport: any, position: any, offset: number, align: any): string;

/**
 * Computes the bounding rectangle enclosing `nodes`.
 */
export function getNodesBounds(nodes: any, node_origin: any): any;

/**
 * Returns outgoer nodes for `node_id`.
 */
export function getOutgoers(node_id: string, nodes: any, edges: any): any;

/**
 * Computes the ceiled overlapping area between two `Rect`s.
 */
export function getOverlappingArea(rect_a: any, rect_b: any): number;

/**
 * Computes the ceiled overlapping area between two axis-aligned rectangles.
 */
export function getRectsOverlappingArea(a_x: number, a_y: number, a_w: number, a_h: number, b_x: number, b_y: number, b_w: number, b_h: number): number;

/**
 * Computes a simplified cubic bezier SVG path.
 */
export function getSimpleBezierPath(source_x: number, source_y: number, source_position: any, target_x: number, target_y: number, target_position: any): any;

/**
 * Computes a rounded orthogonal smooth-step SVG path.
 */
export function getSmoothStepPath(source_x: number, source_y: number, source_position: any, target_x: number, target_y: number, target_position: any, border_radius?: number | null, center_x?: number | null, center_y?: number | null, offset?: number | null, step_position?: number | null): any;

/**
 * Batch-computes smooth-step SVG paths and label metadata from packed typed arrays.
 *
 * `coords` contains `4 * N` floats `[sx, sy, tx, ty, ...]` and `positions` contains `2 * N`
 * bytes `[sourcePos, targetPos, ...]` encoded as `0 = left, 1 = top, 2 = right, 3 = bottom`.
 */
export function getSmoothStepPathsBatch(coords: Float64Array | number[], positions: Uint8Array | number[], border_radius?: number | null, offset?: number | null, step_position?: number | null): any;

/**
 * Computes a sharp right-angle step SVG path.
 */
export function getStepPath(source_x: number, source_y: number, source_position: any, target_x: number, target_y: number, target_position: any, offset?: number | null): any;

/**
 * Computes a straight line SVG path.
 */
export function getStraightPath(source_x: number, source_y: number, target_x: number, target_y: number): any;

/**
 * Computes a viewport fitting `bounds` inside `(width, height)`.
 */
export function getViewportForBounds(bounds: any, width: number, height: number, min_zoom: number, max_zoom: number, padding: any): any;

/**
 * Computes parent expansion position/dimension changes and compensating child shifts.
 */
export function handleExpandParent(children: any, nodes: any, parents: any, node_origin: any): any;

/**
 * Installs a readable panic hook in the browser console when built with the `debug` feature.
 */
export function init_panic_hook(): void;

/**
 * Returns `true` when the bounding box spanning `source_node` and `target_node` overlaps the viewport.
 */
export function isEdgeVisible(source_node: any, target_node: any, width: number, height: number, transform: any): boolean;

/**
 * Returns `true` when `overlapping_area` covers the full non-zero area of `rect`.
 */
export function isRectFullyOverlapped(overlapping_area: number, rect: any): boolean;

/**
 * Returns `true` if a node has both width and height defined.
 */
export function nodeHasDimensions(node: any): boolean;

/**
 * Converts a `Node` into a `Box2D`.
 */
export function nodeToBox(node: any, node_origin: any): any;

/**
 * Converts a `Node` into a `Rect`.
 */
export function nodeToRect(node: any, node_origin: any): any;

/**
 * Converts screen coordinates to flow coordinates.
 */
export function pointToRendererPoint(point: any, transform: any, snap_to_grid: boolean | null | undefined, snap_grid: any): any;

/**
 * Reconnects an existing edge to a new connection, with optional custom ID override.
 */
export function reconnectEdge(old_edge: any, new_connection: any, edges: any, should_replace_id?: boolean | null, custom_edge_id?: string | null): any;

/**
 * Converts a `Rect` into a `Box2D`.
 */
export function rectToBox(rect: any): any;

/**
 * Converts flow coordinates to screen coordinates.
 */
export function rendererPointToPoint(point: any, transform: any): any;

/**
 * Snaps a position to `snapGrid`.
 */
export function snapPosition(pos: any, snap_grid: any): any;

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_wasmflowengine_free: (a: number, b: number) => void;
    readonly addEdge: (a: any, b: any) => [number, number, number];
    readonly applyEdgeChanges: (a: any, b: any) => [number, number, number];
    readonly applyNodeChanges: (a: any, b: any) => [number, number, number];
    readonly boxToRect: (a: any) => [number, number, number];
    readonly calcAutoPan: (a: any, b: any, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly clampPosition: (a: any, b: any, c: any) => [number, number, number];
    readonly clampPositionToParent: (a: any, b: any, c: any) => [number, number, number];
    readonly computeAbsolutePositions: (a: any, b: any) => [number, number, number];
    readonly computeAdoptedInternals: (a: any, b: any) => [number, number, number];
    readonly createMarkerIds: (a: any, b: number, c: number, d: number, e: number, f: any, g: any) => [number, number, number];
    readonly evaluateAbsolutePosition: (a: any, b: any, c: number, d: number, e: any, f: any) => [number, number, number];
    readonly getBezierEdgeCenter: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly getBezierPath: (a: number, b: number, c: any, d: number, e: number, f: any, g: number, h: number) => [number, number, number];
    readonly getBezierPathsBatch: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly getBoundsOfBoxes: (a: any, b: any) => [number, number, number];
    readonly getBoundsOfRects: (a: any, b: any) => [number, number, number];
    readonly getConnectedEdges: (a: any, b: any) => [number, number, number];
    readonly getConnectionLookupKey: (a: number, b: number, c: any, d: number, e: number) => [number, number, number, number];
    readonly getConnectionStatus: (a: number) => [number, number, number];
    readonly getDimensionsAfterResize: (a: any, b: any, c: any, d: any, e: number, f: any, g: any, h: any) => [number, number, number];
    readonly getEdgeCenter: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly getEdgeId: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number];
    readonly getEdgePosition: (a: number, b: number, c: any, d: number, e: number, f: any, g: number, h: number, i: any) => [number, number, number];
    readonly getEdgeToolbarTransform: (a: number, b: number, c: number, d: any, e: any) => [number, number, number, number];
    readonly getElementsToRemove: (a: any, b: any, c: any, d: any) => [number, number, number];
    readonly getElevatedEdgeZIndex: (a: any, b: any, c: number, d: number, e: number, f: any) => [number, number, number];
    readonly getHandlePosition: (a: any, b: any, c: any, d: number) => [number, number, number];
    readonly getIncomers: (a: number, b: number, c: any, d: any) => [number, number, number];
    readonly getMarkerId: (a: any, b: number, c: number) => [number, number, number, number];
    readonly getNodeDimensions: (a: any) => [number, number, number];
    readonly getNodePositionWithOrigin: (a: any, b: any) => [number, number, number];
    readonly getNodeToolbarTransform: (a: any, b: any, c: any, d: number, e: any) => [number, number, number, number];
    readonly getNodesBounds: (a: any, b: any) => [number, number, number];
    readonly getOutgoers: (a: number, b: number, c: any, d: any) => [number, number, number];
    readonly getOverlappingArea: (a: any, b: any) => [number, number, number];
    readonly getRectsOverlappingArea: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => number;
    readonly getSimpleBezierPath: (a: number, b: number, c: any, d: number, e: number, f: any) => [number, number, number];
    readonly getSmoothStepPath: (a: number, b: number, c: any, d: number, e: number, f: any, g: number, h: number, i: number, j: number, k: number, l: number, m: number, n: number, o: number, p: number) => [number, number, number];
    readonly getSmoothStepPathsBatch: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly getStepPath: (a: number, b: number, c: any, d: number, e: number, f: any, g: number, h: number) => [number, number, number];
    readonly getStraightPath: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly getViewportForBounds: (a: any, b: number, c: number, d: number, e: number, f: any) => [number, number, number];
    readonly handleExpandParent: (a: any, b: any, c: any, d: any) => [number, number, number];
    readonly init_panic_hook: () => void;
    readonly isEdgeVisible: (a: any, b: any, c: number, d: number, e: any) => [number, number, number];
    readonly isRectFullyOverlapped: (a: number, b: any) => [number, number, number];
    readonly nodeHasDimensions: (a: any) => [number, number, number];
    readonly nodeToBox: (a: any, b: any) => [number, number, number];
    readonly nodeToRect: (a: any, b: any) => [number, number, number];
    readonly pointToRendererPoint: (a: any, b: any, c: number, d: any) => [number, number, number];
    readonly reconnectEdge: (a: any, b: any, c: any, d: number, e: number, f: number) => [number, number, number];
    readonly rectToBox: (a: any) => [number, number, number];
    readonly rendererPointToPoint: (a: any, b: any) => [number, number, number];
    readonly snapPosition: (a: any, b: any) => [number, number, number];
    readonly wasmflowengine_cancelConnection: (a: number) => void;
    readonly wasmflowengine_cancelViewportTransition: (a: number) => void;
    readonly wasmflowengine_changeParent: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_computeFitBounds: (a: number, b: any, c: any) => [number, number, number];
    readonly wasmflowengine_computeFitView: (a: number, b: any) => [number, number, number];
    readonly wasmflowengine_computeMiniMapLayout: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_computeMiniMapPan: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_computeMiniMapViewport: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_computeMiniMapZoom: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmflowengine_computeSetCenter: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_constrainAutoPan: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmflowengine_deleteElements: (a: number, b: any, c: any) => [number, number, number];
    readonly wasmflowengine_endConnection: (a: number) => [number, number, number];
    readonly wasmflowengine_endDrag: (a: number) => [number, number, number];
    readonly wasmflowengine_endResize: (a: number) => [number, number, number];
    readonly wasmflowengine_finishViewportTransition: (a: number) => [number, number, number];
    readonly wasmflowengine_flowToScreenPosition: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmflowengine_getClosestHandle: (a: number, b: number, c: number, d: number, e: number, f: any, g: number, h: number, i: number, j: number) => [number, number, number];
    readonly wasmflowengine_getEdgeGeometries: (a: number, b: number) => [number, number, number];
    readonly wasmflowengine_getInternalNode: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmflowengine_getInternalNodes: (a: number) => [number, number, number];
    readonly wasmflowengine_getIntersectingNodeIds: (a: number, b: any, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_getMetrics: (a: number) => [number, number, number];
    readonly wasmflowengine_getMiniMapNodeRects: (a: number) => any;
    readonly wasmflowengine_getMiniMapNodes: (a: number) => [number, number, number];
    readonly wasmflowengine_getNodeConnections: (a: number, b: number, c: number, d: any, e: number, f: number) => [number, number, number];
    readonly wasmflowengine_getNodesInside: (a: number, b: any, c: number, d: number) => [number, number, number];
    readonly wasmflowengine_getViewport: (a: number) => [number, number, number];
    readonly wasmflowengine_getVisibleEdgeIds: (a: number, b: number) => [number, number, number];
    readonly wasmflowengine_getVisibleNodeIds: (a: number, b: number) => [number, number, number];
    readonly wasmflowengine_isRectIntersecting: (a: number, b: any, c: any, d: number) => [number, number, number];
    readonly wasmflowengine_moveSelectedNodes: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmflowengine_new: (a: any) => [number, number, number];
    readonly wasmflowengine_panBy: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmflowengine_panPointerDown: (a: number, b: number, c: number) => void;
    readonly wasmflowengine_panPointerMove: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmflowengine_panPointerUp: (a: number) => number;
    readonly wasmflowengine_pinchEnd: (a: number) => void;
    readonly wasmflowengine_pinchMove: (a: number, b: number, c: number, d: number, e: number) => [number, number, number];
    readonly wasmflowengine_pinchStart: (a: number, b: number, c: number, d: number, e: number) => void;
    readonly wasmflowengine_sampleTransitionAt: (a: number, b: number) => [number, number, number];
    readonly wasmflowengine_screenToFlowPosition: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmflowengine_setEdges: (a: number, b: any) => [number, number];
    readonly wasmflowengine_setNodes: (a: number, b: any) => [number, number, number];
    readonly wasmflowengine_setViewport: (a: number, b: any) => [number, number, number];
    readonly wasmflowengine_setViewportCoords: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly wasmflowengine_setViewportSize: (a: number, b: number, c: number) => void;
    readonly wasmflowengine_startConnection: (a: number, b: number, c: number, d: any, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmflowengine_startDrag: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number) => [number, number, number];
    readonly wasmflowengine_startResize: (a: number, b: number, c: number, d: any, e: number, f: number, g: any, h: number, i: any) => [number, number, number];
    readonly wasmflowengine_startViewportTransition: (a: number, b: any, c: number, d: any, e: number) => [number, number, number];
    readonly wasmflowengine_syncViewport: (a: number, b: any) => [number, number, number];
    readonly wasmflowengine_tickViewportTransition: (a: number, b: number) => [number, number, number];
    readonly wasmflowengine_updateConnection: (a: number, b: number, c: number, d: any, e: number, f: number) => [number, number, number];
    readonly wasmflowengine_updateDrag: (a: number, b: number, c: number, d: number, e: number, f: number) => [number, number, number];
    readonly wasmflowengine_updateNodeMeasurements: (a: number, b: any) => [number, number, number];
    readonly wasmflowengine_updateOptions: (a: number, b: any) => [number, number];
    readonly wasmflowengine_updateResize: (a: number, b: number, c: number) => [number, number, number];
    readonly wasmflowengine_updateViewportFrame: (a: number, b: number, c: number, d: number, e: number, f: number, g: number, h: number, i: number) => [number, number, number];
    readonly wasmflowengine_wheelPan: (a: number, b: number, c: number, d: number, e: number, f: number, g: any, h: number) => [number, number, number];
    readonly wasmflowengine_wheelZoom: (a: number, b: number, c: number, d: number, e: number, f: number, g: number) => [number, number, number];
    readonly wasmflowengine_zoomAt: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_realloc: (a: number, b: number, c: number, d: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __wbindgen_exn_store: (a: number) => void;
    readonly __externref_table_alloc: () => number;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;

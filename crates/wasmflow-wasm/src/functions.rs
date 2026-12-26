//! Stateless `wasm-bindgen` exports mirroring `@xyflow/system` utility functions.

use crate::{from_js, from_js_opt, to_js};
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use wasm_bindgen::prelude::*;
use wasmflow_core::{
    add_edge_checked, adopt_user_nodes, apply_edge_changes, apply_node_changes, box_to_rect,
    calc_auto_pan, clamp_position, clamp_position_to_parent, create_marker_ids,
    evaluate_absolute_position_in_slice, get_bezier_edge_center, get_bezier_path,
    get_bounds_of_boxes, get_bounds_of_rects, get_connected_edges, get_connection_lookup_key,
    get_connection_status, get_control_direction, get_dimensions_after_resize, get_edge_center,
    get_edge_id, get_edge_position, get_edge_toolbar_transform, get_elements_to_remove,
    get_elevated_edge_z_index, get_handle_position, get_incomers, get_marker_id,
    get_node_dimensions, get_node_position_with_origin, get_node_toolbar_transform,
    get_nodes_bounds, get_outgoers, get_overlapping_area, get_rects_overlapping_area,
    get_simple_bezier_path, get_smooth_step_path, get_step_path, get_straight_path,
    get_viewport_for_bounds, handle_expand_parent_from_slices, is_edge_visible,
    is_rect_fully_overlapped, node_has_dimensions, node_to_box, node_to_rect,
    point_to_renderer_point, reconnect_edge_checked, rect_to_box, renderer_point_to_point,
    snap_position, update_absolute_positions, AdoptOptions, Align, Box2D, Connection,
    ConnectionMode, ControlPosition, CoordinateExtent, Diagnostic, Dimensions, Edge, EdgeChange,
    EdgeMarkerType, EdgePosition, EdgeToolbarAlignX, EdgeToolbarAlignY, FlowStore, HandleBounds,
    HandleType, InternalNode, Node, NodeChange, NodeHandleBounds, NodeOrigin, Padding,
    ParentExpandChild, Position, Rect, ResizeBoundaries, ResizeStartValues, SmoothStepParams,
    SnapGrid, Transform, Viewport, XYPosition, ZIndexMode, INFINITE_EXTENT,
};

#[derive(Serialize)]
struct ListWithDiagnostic<T> {
    items: Vec<T>,
    diagnostic: Option<Diagnostic>,
    changed: bool,
}

#[derive(Serialize)]
struct RemovedElements {
    nodes: Vec<Node>,
    edges: Vec<Edge>,
}

#[derive(Serialize)]
struct EdgePositionWithDiagnostic {
    position: Option<EdgePosition>,
    diagnostic: Option<Diagnostic>,
}

/// Computes a cubic bezier SVG path and label center.
#[wasm_bindgen(js_name = getBezierPath)]
#[allow(clippy::too_many_arguments)]
pub fn js_get_bezier_path(
    source_x: f64,
    source_y: f64,
    source_position: JsValue,
    target_x: f64,
    target_y: f64,
    target_position: JsValue,
    curvature: Option<f64>,
) -> Result<JsValue, JsValue> {
    let sp: Position = from_js_opt(source_position)?.unwrap_or(Position::Bottom);
    let tp: Position = from_js_opt(target_position)?.unwrap_or(Position::Top);
    to_js(&get_bezier_path(
        source_x,
        source_y,
        sp,
        target_x,
        target_y,
        tp,
        curvature.unwrap_or(0.25),
    ))
}

/// Computes the midpoint of a cubic bezier edge.
#[wasm_bindgen(js_name = getBezierEdgeCenter)]
#[allow(clippy::too_many_arguments)]
pub fn js_get_bezier_edge_center(
    source_x: f64,
    source_y: f64,
    target_x: f64,
    target_y: f64,
    source_control_x: f64,
    source_control_y: f64,
    target_control_x: f64,
    target_control_y: f64,
) -> Result<JsValue, JsValue> {
    let (cx, cy, ox, oy) = get_bezier_edge_center(
        source_x,
        source_y,
        target_x,
        target_y,
        source_control_x,
        source_control_y,
        target_control_x,
        target_control_y,
    );
    to_js(&[cx, cy, ox, oy])
}

/// Computes a simplified cubic bezier SVG path.
#[wasm_bindgen(js_name = getSimpleBezierPath)]
pub fn js_get_simple_bezier_path(
    source_x: f64,
    source_y: f64,
    source_position: JsValue,
    target_x: f64,
    target_y: f64,
    target_position: JsValue,
) -> Result<JsValue, JsValue> {
    let sp: Position = from_js_opt(source_position)?.unwrap_or(Position::Bottom);
    let tp: Position = from_js_opt(target_position)?.unwrap_or(Position::Top);
    to_js(&get_simple_bezier_path(
        source_x, source_y, sp, target_x, target_y, tp,
    ))
}

/// Computes a straight line SVG path.
#[wasm_bindgen(js_name = getStraightPath)]
pub fn js_get_straight_path(
    source_x: f64,
    source_y: f64,
    target_x: f64,
    target_y: f64,
) -> Result<JsValue, JsValue> {
    to_js(&get_straight_path(source_x, source_y, target_x, target_y))
}

/// Computes a rounded orthogonal smooth-step SVG path.
#[wasm_bindgen(js_name = getSmoothStepPath)]
#[allow(clippy::too_many_arguments)]
pub fn js_get_smooth_step_path(
    source_x: f64,
    source_y: f64,
    source_position: JsValue,
    target_x: f64,
    target_y: f64,
    target_position: JsValue,
    border_radius: Option<f64>,
    center_x: Option<f64>,
    center_y: Option<f64>,
    offset: Option<f64>,
    step_position: Option<f64>,
) -> Result<JsValue, JsValue> {
    let sp: Position = from_js_opt(source_position)?.unwrap_or(Position::Bottom);
    let tp: Position = from_js_opt(target_position)?.unwrap_or(Position::Top);
    to_js(&get_smooth_step_path(SmoothStepParams {
        source_x,
        source_y,
        source_position: sp,
        target_x,
        target_y,
        target_position: tp,
        border_radius: border_radius.unwrap_or(5.0),
        center_x,
        center_y,
        offset: offset.unwrap_or(20.0),
        step_position: step_position.unwrap_or(0.5),
    }))
}

/// Computes a sharp right-angle step SVG path.
#[wasm_bindgen(js_name = getStepPath)]
pub fn js_get_step_path(
    source_x: f64,
    source_y: f64,
    source_position: JsValue,
    target_x: f64,
    target_y: f64,
    target_position: JsValue,
    offset: Option<f64>,
) -> Result<JsValue, JsValue> {
    let sp: Position = from_js_opt(source_position)?.unwrap_or(Position::Bottom);
    let tp: Position = from_js_opt(target_position)?.unwrap_or(Position::Top);
    to_js(&get_step_path(
        source_x,
        source_y,
        sp,
        target_x,
        target_y,
        tp,
        offset.unwrap_or(20.0),
    ))
}

/// Returns `[centerX, centerY, offsetX, offsetY]` for straight edge endpoints.
#[wasm_bindgen(js_name = getEdgeCenter)]
pub fn js_get_edge_center(
    source_x: f64,
    source_y: f64,
    target_x: f64,
    target_y: f64,
) -> Result<JsValue, JsValue> {
    let (cx, cy, ox, oy) = get_edge_center(source_x, source_y, target_x, target_y);
    to_js(&[cx, cy, ox, oy])
}

/// Computes elevated z-index for an edge.
#[wasm_bindgen(js_name = getElevatedEdgeZIndex)]
pub fn js_get_elevated_edge_z_index(
    source_node: JsValue,
    target_node: JsValue,
    selected: bool,
    z_index: f64,
    elevate_on_select: bool,
    z_index_mode: JsValue,
) -> Result<f64, JsValue> {
    let src: InternalNode = from_js(source_node)?;
    let tgt: InternalNode = from_js(target_node)?;
    let mode: ZIndexMode = from_js_opt(z_index_mode)?.unwrap_or(ZIndexMode::Basic);
    Ok(get_elevated_edge_z_index(
        &src,
        &tgt,
        selected,
        z_index,
        elevate_on_select,
        mode,
    ))
}

/// Generates the default edge ID.
#[wasm_bindgen(js_name = getEdgeId)]
pub fn js_get_edge_id(
    source: &str,
    source_handle: Option<String>,
    target: &str,
    target_handle: Option<String>,
) -> String {
    get_edge_id(
        source,
        source_handle.as_deref(),
        target,
        target_handle.as_deref(),
    )
}

/// Generates a deterministic SVG marker ID.
#[wasm_bindgen(js_name = getMarkerId)]
pub fn js_get_marker_id(marker: JsValue, flow_id: Option<String>) -> Result<String, JsValue> {
    let m: Option<EdgeMarkerType> = from_js_opt(marker)?;
    Ok(get_marker_id(m.as_ref(), flow_id.as_deref()))
}

/// Creates deduplicated sorted marker definitions for an edge list.
#[wasm_bindgen(js_name = createMarkerIds)]
pub fn js_create_marker_ids(
    edges: JsValue,
    flow_id: Option<String>,
    default_color: Option<String>,
    default_marker_start: JsValue,
    default_marker_end: JsValue,
) -> Result<JsValue, JsValue> {
    let edges: Vec<Edge> = from_js(edges)?;
    let start: Option<EdgeMarkerType> = from_js_opt(default_marker_start)?;
    let end: Option<EdgeMarkerType> = from_js_opt(default_marker_end)?;
    to_js(&create_marker_ids(
        &edges,
        flow_id.as_deref(),
        default_color.as_deref(),
        start.as_ref(),
        end.as_ref(),
    ))
}

/// Computes a viewport fitting `bounds` inside `(width, height)`.
#[wasm_bindgen(js_name = getViewportForBounds)]
pub fn js_get_viewport_for_bounds(
    bounds: JsValue,
    width: f64,
    height: f64,
    min_zoom: f64,
    max_zoom: f64,
    padding: JsValue,
) -> Result<JsValue, JsValue> {
    let rect: Rect = from_js(bounds)?;
    let pad: Padding = from_js_opt(padding)?.unwrap_or_default();
    to_js(&get_viewport_for_bounds(
        rect, width, height, min_zoom, max_zoom, &pad,
    ))
}

/// Computes the bounding rectangle enclosing `nodes`.
#[wasm_bindgen(js_name = getNodesBounds)]
pub fn js_get_nodes_bounds(nodes: JsValue, node_origin: JsValue) -> Result<JsValue, JsValue> {
    let list: Vec<Node> = from_js(nodes)?;
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    to_js(&get_nodes_bounds(&list, origin, None))
}

/// Computes CSS transform string for a `NodeToolbar`.
#[wasm_bindgen(js_name = getNodeToolbarTransform)]
pub fn js_get_node_toolbar_transform(
    node_rect: JsValue,
    viewport: JsValue,
    position: JsValue,
    offset: f64,
    align: JsValue,
) -> Result<String, JsValue> {
    let rect: Rect = from_js(node_rect)?;
    let vp: Viewport = from_js(viewport)?;
    let pos: Position = from_js_opt(position)?.unwrap_or(Position::Top);
    let al: Align = from_js_opt(align)?.unwrap_or(Align::Center);
    Ok(get_node_toolbar_transform(rect, vp, pos, offset, al))
}

/// Computes CSS transform string for an `EdgeToolbar`.
#[wasm_bindgen(js_name = getEdgeToolbarTransform)]
pub fn js_get_edge_toolbar_transform(
    x: f64,
    y: f64,
    zoom: f64,
    align_x: JsValue,
    align_y: JsValue,
) -> Result<String, JsValue> {
    let ax: EdgeToolbarAlignX = from_js_opt(align_x)?.unwrap_or(EdgeToolbarAlignX::Center);
    let ay: EdgeToolbarAlignY = from_js_opt(align_y)?.unwrap_or(EdgeToolbarAlignY::Center);
    Ok(get_edge_toolbar_transform(x, y, zoom, ax, ay))
}

/// Computes auto-pan delta `[dx, dy]`.
#[wasm_bindgen(js_name = calcAutoPan)]
pub fn js_calc_auto_pan(
    pos: JsValue,
    bounds: JsValue,
    speed: Option<f64>,
    distance: Option<f64>,
) -> Result<JsValue, JsValue> {
    let p: XYPosition = from_js(pos)?;
    let b: Dimensions = from_js(bounds)?;
    let (dx, dy) = calc_auto_pan(p, b, speed.unwrap_or(15.0), distance.unwrap_or(40.0));
    to_js(&[dx, dy])
}

/// Snaps a position to `snapGrid`.
#[wasm_bindgen(js_name = snapPosition)]
pub fn js_snap_position(pos: JsValue, snap_grid: JsValue) -> Result<JsValue, JsValue> {
    let p: XYPosition = from_js(pos)?;
    let grid: SnapGrid = from_js_opt(snap_grid)?.unwrap_or([1.0, 1.0]);
    to_js(&snap_position(p, grid))
}

/// Converts screen coordinates to flow coordinates.
#[wasm_bindgen(js_name = pointToRendererPoint)]
pub fn js_point_to_renderer_point(
    point: JsValue,
    transform: JsValue,
    snap_to_grid: Option<bool>,
    snap_grid: JsValue,
) -> Result<JsValue, JsValue> {
    let p: XYPosition = from_js(point)?;
    let tr: Transform = from_js(transform)?;
    let grid: SnapGrid = from_js_opt(snap_grid)?.unwrap_or([1.0, 1.0]);
    to_js(&point_to_renderer_point(
        p,
        tr,
        snap_to_grid.unwrap_or(false),
        grid,
    ))
}

/// Converts flow coordinates to screen coordinates.
#[wasm_bindgen(js_name = rendererPointToPoint)]
pub fn js_renderer_point_to_point(point: JsValue, transform: JsValue) -> Result<JsValue, JsValue> {
    let p: XYPosition = from_js(point)?;
    let tr: Transform = from_js(transform)?;
    to_js(&renderer_point_to_point(p, tr))
}

/// Applies a batch of node changes.
#[wasm_bindgen(js_name = applyNodeChanges)]
pub fn js_apply_node_changes(changes: JsValue, nodes: JsValue) -> Result<JsValue, JsValue> {
    let ch: Vec<NodeChange> = from_js(changes)?;
    let list: Vec<Node> = from_js(nodes)?;
    to_js(&apply_node_changes(&list, &ch))
}

/// Applies a batch of edge changes.
#[wasm_bindgen(js_name = applyEdgeChanges)]
pub fn js_apply_edge_changes(changes: JsValue, edges: JsValue) -> Result<JsValue, JsValue> {
    let ch: Vec<EdgeChange> = from_js(changes)?;
    let list: Vec<Edge> = from_js(edges)?;
    to_js(&apply_edge_changes(&list, &ch))
}

/// Adds an edge or connection to an edge list with deduplication.
#[wasm_bindgen(js_name = addEdge)]
pub fn js_add_edge(edge_or_connection: JsValue, edges: JsValue) -> Result<JsValue, JsValue> {
    let mut val: Value = from_js(edge_or_connection)?;
    if let Value::Object(ref mut map) = val {
        if !map.contains_key("id") {
            map.insert("id".to_string(), Value::String(String::new()));
        }
    }
    let edge: Edge = serde_json::from_value(val).map_err(|e| JsValue::from_str(&e.to_string()))?;
    let list: Vec<Edge> = from_js(edges)?;
    let (items, diagnostic, changed) = add_edge_checked(edge, &list);
    to_js(&ListWithDiagnostic {
        items,
        diagnostic,
        changed,
    })
}

/// Reconnects an existing edge to a new connection, with optional custom ID override.
#[wasm_bindgen(js_name = reconnectEdge)]
pub fn js_reconnect_edge(
    old_edge: JsValue,
    new_connection: JsValue,
    edges: JsValue,
    should_replace_id: Option<bool>,
    custom_edge_id: Option<String>,
) -> Result<JsValue, JsValue> {
    let old: Edge = from_js(old_edge)?;
    let conn: Connection = from_js(new_connection)?;
    let list: Vec<Edge> = from_js(edges)?;
    let (items, diagnostic, changed) = reconnect_edge_checked(
        &old,
        &conn,
        &list,
        should_replace_id.unwrap_or(true),
        custom_edge_id.as_deref(),
    );
    to_js(&ListWithDiagnostic {
        items,
        diagnostic,
        changed,
    })
}

/// Returns incomer nodes for `node_id`.
#[wasm_bindgen(js_name = getIncomers)]
pub fn js_get_incomers(node_id: &str, nodes: JsValue, edges: JsValue) -> Result<JsValue, JsValue> {
    let n: Vec<Node> = from_js(nodes)?;
    let e: Vec<Edge> = from_js(edges)?;
    to_js(&get_incomers(node_id, &n, &e))
}

/// Returns outgoer nodes for `node_id`.
#[wasm_bindgen(js_name = getOutgoers)]
pub fn js_get_outgoers(node_id: &str, nodes: JsValue, edges: JsValue) -> Result<JsValue, JsValue> {
    let n: Vec<Node> = from_js(nodes)?;
    let e: Vec<Edge> = from_js(edges)?;
    to_js(&get_outgoers(node_id, &n, &e))
}

/// Returns edges connected to any node ID in `node_ids`.
#[wasm_bindgen(js_name = getConnectedEdges)]
pub fn js_get_connected_edges(node_ids: JsValue, edges: JsValue) -> Result<JsValue, JsValue> {
    let ids: Vec<String> = from_js(node_ids)?;
    let id_refs: Vec<&str> = ids.iter().map(String::as_str).collect();
    let e: Vec<Edge> = from_js(edges)?;
    to_js(&get_connected_edges(&id_refs, &e))
}

/// Computes deletable nodes and edges including cascading subflow children and attached edges.
#[wasm_bindgen(js_name = getElementsToRemove)]
pub fn js_get_elements_to_remove(
    node_ids: JsValue,
    edge_ids: JsValue,
    nodes: JsValue,
    edges: JsValue,
) -> Result<JsValue, JsValue> {
    let nids: Vec<String> = from_js(node_ids)?;
    let eids: Vec<String> = from_js(edge_ids)?;
    let n: Vec<Node> = from_js(nodes)?;
    let e: Vec<Edge> = from_js(edges)?;
    let (rem_n, rem_e) = get_elements_to_remove(&nids, &eids, &n, &e);
    to_js(&RemovedElements {
        nodes: rem_n,
        edges: rem_e,
    })
}

/// Computes resized node geometry respecting bounds, extents, and aspect ratio.
#[wasm_bindgen(js_name = getDimensionsAfterResize)]
#[allow(clippy::too_many_arguments)]
pub fn js_get_dimensions_after_resize(
    start_values: JsValue,
    control_position: JsValue,
    pointer_position: JsValue,
    boundaries: JsValue,
    keep_aspect_ratio: bool,
    node_origin: JsValue,
    extent: JsValue,
    child_extent: JsValue,
) -> Result<JsValue, JsValue> {
    let start: ResizeStartValues = from_js(start_values)?;
    let cp: ControlPosition = from_js(control_position)?;
    let ptr: XYPosition = from_js(pointer_position)?;
    let b: ResizeBoundaries = from_js_opt(boundaries)?.unwrap_or_default();
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    let ext: Option<CoordinateExtent> = from_js_opt(extent)?;
    let cext: Option<CoordinateExtent> = from_js_opt(child_extent)?;
    to_js(&get_dimensions_after_resize(
        start,
        get_control_direction(cp),
        ptr,
        b,
        keep_aspect_ratio,
        origin,
        ext,
        cext,
    ))
}

/// Clamps a position inside `extent`, accounting for optional `dimensions`.
#[wasm_bindgen(js_name = clampPosition)]
pub fn js_clamp_position(
    position: JsValue,
    extent: JsValue,
    dimensions: JsValue,
) -> Result<JsValue, JsValue> {
    let pos: XYPosition = from_js(position)?;
    let ext: CoordinateExtent = from_js(extent)?;
    let dims: Dimensions = from_js_opt(dimensions)?.unwrap_or_default();
    to_js(&clamp_position(pos, ext, dims))
}

/// Clamps a child node's absolute position inside its parent node's bounds.
#[wasm_bindgen(js_name = clampPositionToParent)]
pub fn js_clamp_position_to_parent(
    child_position: JsValue,
    child_dimensions: JsValue,
    parent: JsValue,
) -> Result<JsValue, JsValue> {
    let pos: XYPosition = from_js(child_position)?;
    let dims: Dimensions = from_js(child_dimensions)?;
    let p: InternalNode = from_js(parent)?;
    to_js(&clamp_position_to_parent(pos, dims, &p))
}

/// Returns the bounding box enclosing both boxes.
#[wasm_bindgen(js_name = getBoundsOfBoxes)]
pub fn js_get_bounds_of_boxes(box1: JsValue, box2: JsValue) -> Result<JsValue, JsValue> {
    let b1: Box2D = from_js(box1)?;
    let b2: Box2D = from_js(box2)?;
    to_js(&get_bounds_of_boxes(b1, b2))
}

/// Returns the union rectangle enclosing both rectangles.
#[wasm_bindgen(js_name = getBoundsOfRects)]
pub fn js_get_bounds_of_rects(rect1: JsValue, rect2: JsValue) -> Result<JsValue, JsValue> {
    let r1: Rect = from_js(rect1)?;
    let r2: Rect = from_js(rect2)?;
    to_js(&get_bounds_of_rects(r1, r2))
}

/// Converts a `Rect` into a `Box2D`.
#[wasm_bindgen(js_name = rectToBox)]
pub fn js_rect_to_box(rect: JsValue) -> Result<JsValue, JsValue> {
    let r: Rect = from_js(rect)?;
    to_js(&rect_to_box(r))
}

/// Converts a `Box2D` into a `Rect`.
#[wasm_bindgen(js_name = boxToRect)]
pub fn js_box_to_rect(b: JsValue) -> Result<JsValue, JsValue> {
    let bx: Box2D = from_js(b)?;
    to_js(&box_to_rect(bx))
}

/// Converts a `Node` into a `Rect`.
#[wasm_bindgen(js_name = nodeToRect)]
pub fn js_node_to_rect(node: JsValue, node_origin: JsValue) -> Result<JsValue, JsValue> {
    let n: Node = from_js(node)?;
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    to_js(&node_to_rect(&n, origin))
}

/// Converts a `Node` into a `Box2D`.
#[wasm_bindgen(js_name = nodeToBox)]
pub fn js_node_to_box(node: JsValue, node_origin: JsValue) -> Result<JsValue, JsValue> {
    let n: Node = from_js(node)?;
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    to_js(&node_to_box(&n, origin))
}

/// Computes the ceiled overlapping area between two axis-aligned rectangles.
#[wasm_bindgen(js_name = getRectsOverlappingArea)]
#[allow(clippy::too_many_arguments)]
pub fn js_get_rects_overlapping_area(
    a_x: f64,
    a_y: f64,
    a_w: f64,
    a_h: f64,
    b_x: f64,
    b_y: f64,
    b_w: f64,
    b_h: f64,
) -> f64 {
    get_rects_overlapping_area(a_x, a_y, a_w, a_h, b_x, b_y, b_w, b_h)
}

/// Computes the ceiled overlapping area between two `Rect`s.
#[wasm_bindgen(js_name = getOverlappingArea)]
pub fn js_get_overlapping_area(rect_a: JsValue, rect_b: JsValue) -> Result<f64, JsValue> {
    let a: Rect = from_js(rect_a)?;
    let b: Rect = from_js(rect_b)?;
    Ok(get_overlapping_area(a, b))
}

/// Returns `true` when `overlapping_area` covers the full non-zero area of `rect`.
#[wasm_bindgen(js_name = isRectFullyOverlapped)]
pub fn js_is_rect_fully_overlapped(overlapping_area: f64, rect: JsValue) -> Result<bool, JsValue> {
    let r: Rect = from_js(rect)?;
    Ok(is_rect_fully_overlapped(overlapping_area, r))
}

/// Returns the resolved dimensions of a node.
#[wasm_bindgen(js_name = getNodeDimensions)]
pub fn js_get_node_dimensions(node: JsValue) -> Result<JsValue, JsValue> {
    let n: Node = from_js(node)?;
    to_js(&get_node_dimensions(&n))
}

/// Returns `true` if a node has both width and height defined.
#[wasm_bindgen(js_name = nodeHasDimensions)]
pub fn js_node_has_dimensions(node: JsValue) -> Result<bool, JsValue> {
    let n: Node = from_js(node)?;
    Ok(node_has_dimensions(&n))
}

/// Returns a node's top-left position adjusted for its anchor origin.
#[wasm_bindgen(js_name = getNodePositionWithOrigin)]
pub fn js_get_node_position_with_origin(
    node: JsValue,
    node_origin: JsValue,
) -> Result<JsValue, JsValue> {
    let n: Node = from_js(node)?;
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    to_js(&get_node_position_with_origin(&n, origin))
}

/// Evaluates a child node's absolute position relative to its parent in `node_lookup`.
#[wasm_bindgen(js_name = evaluateAbsolutePosition)]
pub fn js_evaluate_absolute_position(
    position: JsValue,
    dimensions: JsValue,
    parent_id: &str,
    node_lookup: JsValue,
    node_origin: JsValue,
) -> Result<JsValue, JsValue> {
    let pos: XYPosition = from_js(position)?;
    let dims: Dimensions = from_js_opt(dimensions)?.unwrap_or_default();
    let entries: Vec<InternalNode> = from_js(node_lookup)?;
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    to_js(&evaluate_absolute_position_in_slice(
        pos, dims, parent_id, &entries, origin,
    ))
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct JsParentExpandChild {
    id: String,
    parent_id: String,
    rect: Rect,
}

#[derive(serde::Deserialize)]
#[serde(rename_all = "camelCase")]
struct JsParentEntry {
    parent_id: String,
    child_ids: Vec<String>,
}

/// Computes parent expansion position/dimension changes and compensating child shifts.
#[wasm_bindgen(js_name = handleExpandParent)]
pub fn js_handle_expand_parent(
    children: JsValue,
    nodes: JsValue,
    parents: JsValue,
    node_origin: JsValue,
) -> Result<JsValue, JsValue> {
    let ch: Vec<JsParentExpandChild> = from_js(children)?;
    let core_ch: Vec<ParentExpandChild> = ch
        .into_iter()
        .map(|c| ParentExpandChild {
            id: c.id,
            parent_id: c.parent_id,
            rect: c.rect,
        })
        .collect();
    let node_list: Vec<InternalNode> = from_js(nodes)?;
    let parent_list: Vec<JsParentEntry> = from_js(parents)?;
    let core_parents: Vec<(String, Vec<String>)> = parent_list
        .into_iter()
        .map(|p| (p.parent_id, p.child_ids))
        .collect();
    let origin: NodeOrigin = from_js_opt(node_origin)?.unwrap_or([0.0, 0.0]);
    to_js(&handle_expand_parent_from_slices(
        &core_ch,
        &node_list,
        &core_parents,
        origin,
    ))
}

/// Returns the lookup key under which connections for a node/handle are stored.
#[wasm_bindgen(js_name = getConnectionLookupKey)]
pub fn js_get_connection_lookup_key(
    node_id: &str,
    handle_type: JsValue,
    handle_id: Option<String>,
) -> Result<String, JsValue> {
    let ht: Option<HandleType> = from_js_opt(handle_type)?;
    Ok(get_connection_lookup_key(node_id, ht, handle_id.as_deref()))
}

/// Returns `"valid"`, `"invalid"`, or `null` for an optional connection validity flag.
#[wasm_bindgen(js_name = getConnectionStatus)]
pub fn js_get_connection_status(is_valid: Option<bool>) -> Result<JsValue, JsValue> {
    to_js(&get_connection_status(is_valid))
}

/// Computes the flow-space attachment point (or center) of a handle on an internal node.
#[wasm_bindgen(js_name = getHandlePosition)]
pub fn js_get_handle_position(
    node: JsValue,
    handle: JsValue,
    fallback_position: JsValue,
    center: Option<bool>,
) -> Result<JsValue, JsValue> {
    let n: InternalNode = from_js(node)?;
    let h: Option<HandleBounds> = from_js_opt(handle)?;
    let fallback: Position = from_js_opt(fallback_position)?.unwrap_or(Position::Left);
    to_js(&get_handle_position(
        &n,
        h.as_ref(),
        fallback,
        center.unwrap_or(false),
    ))
}

/// Resolves edge endpoint coordinates between two internal nodes, with optional diagnostic.
#[wasm_bindgen(js_name = getEdgePosition)]
pub fn js_get_edge_position(
    edge_id: &str,
    source_node: JsValue,
    source_handle_id: Option<String>,
    target_node: JsValue,
    target_handle_id: Option<String>,
    connection_mode: JsValue,
) -> Result<JsValue, JsValue> {
    let src: InternalNode = from_js(source_node)?;
    let tgt: InternalNode = from_js(target_node)?;
    let mode: ConnectionMode = from_js_opt(connection_mode)?.unwrap_or(ConnectionMode::Strict);
    let (position, diagnostic) = get_edge_position(
        edge_id,
        &src,
        source_handle_id.as_deref(),
        &tgt,
        target_handle_id.as_deref(),
        mode,
    );
    to_js(&EdgePositionWithDiagnostic {
        position,
        diagnostic,
    })
}

/// Returns `true` when the bounding box spanning `source_node` and `target_node` overlaps the viewport.
#[wasm_bindgen(js_name = isEdgeVisible)]
pub fn js_is_edge_visible(
    source_node: JsValue,
    target_node: JsValue,
    width: f64,
    height: f64,
    transform: JsValue,
) -> Result<bool, JsValue> {
    let src: InternalNode = from_js(source_node)?;
    let tgt: InternalNode = from_js(target_node)?;
    let tr: Transform = from_js(transform)?;
    Ok(is_edge_visible(&src, &tgt, width, height, tr))
}

#[derive(Deserialize, Default)]
#[serde(default, rename_all = "camelCase")]
struct JsAdoptOptions {
    node_origin: Option<NodeOrigin>,
    node_extent: Option<CoordinateExtent>,
    elevate_nodes_on_select: Option<bool>,
    z_index_mode: Option<ZIndexMode>,
}

fn to_adopt_options(opts: Option<JsAdoptOptions>) -> AdoptOptions {
    let opts = opts.unwrap_or_default();
    AdoptOptions {
        node_origin: opts.node_origin.unwrap_or([0.0, 0.0]),
        node_extent: opts.node_extent.unwrap_or(INFINITE_EXTENT),
        elevate_nodes_on_select: opts.elevate_nodes_on_select.unwrap_or(true),
        z_index_mode: opts.z_index_mode.unwrap_or_default(),
    }
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AdoptedInternalEntry {
    id: String,
    position_absolute: XYPosition,
    z: f64,
    is_parent: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    root_parent_index: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    handle_bounds: Option<NodeHandleBounds>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct AdoptedInternalsResult {
    nodes_initialized: bool,
    has_selected_nodes: bool,
    entries: Vec<AdoptedInternalEntry>,
    parent_children: HashMap<String, Vec<String>>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ComputedAbsolutePosition {
    x: f64,
    y: f64,
    z: f64,
    is_parent: bool,
    #[serde(skip_serializing_if = "Option::is_none")]
    root_parent_index: Option<i64>,
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
struct ComputedAbsolutePositionsResult {
    positions: HashMap<String, ComputedAbsolutePosition>,
    parent_children: HashMap<String, Vec<String>>,
}

/// Adopts user nodes using [`adopt_user_nodes`] and returns computed internals and parent-child topology.
#[wasm_bindgen(js_name = computeAdoptedInternals)]
pub fn js_compute_adopted_internals(nodes: JsValue, options: JsValue) -> Result<JsValue, JsValue> {
    let node_list: Vec<Node> = from_js(nodes)?;
    let opts: Option<JsAdoptOptions> = from_js_opt(options)?;
    let adopt_opts = to_adopt_options(opts);

    let mut store = FlowStore::new();
    let res = adopt_user_nodes(
        &node_list,
        &mut store.node_lookup,
        &mut store.parent_lookup,
        adopt_opts,
    );

    let entries = store
        .node_lookup
        .into_iter()
        .map(|(id, internal)| AdoptedInternalEntry {
            id,
            position_absolute: internal.internals.position_absolute,
            z: internal.internals.z,
            is_parent: internal.internals.is_parent,
            root_parent_index: internal.internals.root_parent_index,
            handle_bounds: internal.internals.handle_bounds,
        })
        .collect();

    let parent_children = store
        .parent_lookup
        .into_iter()
        .map(|(parent_id, children)| (parent_id, children.into_iter().collect()))
        .collect();

    to_js(&AdoptedInternalsResult {
        nodes_initialized: res.nodes_initialized,
        has_selected_nodes: res.has_selected_nodes,
        entries,
        parent_children,
    })
}

/// Recomputes absolute positions, z-indices, and parent flags using [`update_absolute_positions`].
#[wasm_bindgen(js_name = computeAbsolutePositions)]
pub fn js_compute_absolute_positions(nodes: JsValue, options: JsValue) -> Result<JsValue, JsValue> {
    let internal_nodes: Vec<InternalNode> = from_js(nodes)?;
    let opts: Option<JsAdoptOptions> = from_js_opt(options)?;
    let adopt_opts = to_adopt_options(opts);

    let mut store = FlowStore::new();
    for node in internal_nodes {
        store.node_lookup.insert(node.node.id.clone(), node);
    }

    update_absolute_positions(&mut store.node_lookup, &mut store.parent_lookup, adopt_opts);

    let positions = store
        .node_lookup
        .into_iter()
        .map(|(id, internal)| {
            (
                id,
                ComputedAbsolutePosition {
                    x: internal.internals.position_absolute.x,
                    y: internal.internals.position_absolute.y,
                    z: internal.internals.z,
                    is_parent: internal.internals.is_parent,
                    root_parent_index: internal.internals.root_parent_index,
                },
            )
        })
        .collect();

    let parent_children = store
        .parent_lookup
        .into_iter()
        .map(|(parent_id, children)| (parent_id, children.into_iter().collect()))
        .collect();

    to_js(&ComputedAbsolutePositionsResult {
        positions,
        parent_children,
    })
}

fn decode_position_code(code: u8) -> Position {
    match code {
        0 => Position::Left,
        1 => Position::Top,
        2 => Position::Right,
        _ => Position::Bottom,
    }
}

fn build_batch_path_result(paths: js_sys::Array, labels: &[f64]) -> Result<JsValue, JsValue> {
    let out = js_sys::Object::new();
    js_sys::Reflect::set(&out, &JsValue::from_str("paths"), &paths)?;
    js_sys::Reflect::set(
        &out,
        &JsValue::from_str("labels"),
        &js_sys::Float64Array::from(labels),
    )?;
    Ok(out.into())
}

/// Batch-computes cubic bezier SVG paths and label metadata from packed typed arrays.
///
/// `coords` contains `4 * N` floats `[sx, sy, tx, ty, ...]` and `positions` contains `2 * N`
/// bytes `[sourcePos, targetPos, ...]` encoded as `0 = left, 1 = top, 2 = right, 3 = bottom`.
#[wasm_bindgen(js_name = getBezierPathsBatch)]
pub fn js_get_bezier_paths_batch(
    coords: &[f64],
    positions: &[u8],
    curvature: Option<f64>,
) -> Result<JsValue, JsValue> {
    let count = (coords.len() / 4).min(positions.len() / 2);
    let curv = curvature.unwrap_or(0.25);
    let paths = js_sys::Array::new_with_length(count as u32);
    let mut labels = Vec::with_capacity(count * 4);

    for i in 0..count {
        let c = i * 4;
        let p = i * 2;
        let res = get_bezier_path(
            coords[c],
            coords[c + 1],
            decode_position_code(positions[p]),
            coords[c + 2],
            coords[c + 3],
            decode_position_code(positions[p + 1]),
            curv,
        );
        paths.set(i as u32, JsValue::from_str(&res.path));
        labels.push(res.label_x);
        labels.push(res.label_y);
        labels.push(res.offset_x);
        labels.push(res.offset_y);
    }

    build_batch_path_result(paths, &labels)
}

/// Batch-computes smooth-step SVG paths and label metadata from packed typed arrays.
///
/// `coords` contains `4 * N` floats `[sx, sy, tx, ty, ...]` and `positions` contains `2 * N`
/// bytes `[sourcePos, targetPos, ...]` encoded as `0 = left, 1 = top, 2 = right, 3 = bottom`.
#[wasm_bindgen(js_name = getSmoothStepPathsBatch)]
pub fn js_get_smooth_step_paths_batch(
    coords: &[f64],
    positions: &[u8],
    border_radius: Option<f64>,
    offset: Option<f64>,
    step_position: Option<f64>,
) -> Result<JsValue, JsValue> {
    let count = (coords.len() / 4).min(positions.len() / 2);
    let br = border_radius.unwrap_or(5.0);
    let off = offset.unwrap_or(20.0);
    let sp = step_position.unwrap_or(0.5);
    let paths = js_sys::Array::new_with_length(count as u32);
    let mut labels = Vec::with_capacity(count * 4);

    for i in 0..count {
        let c = i * 4;
        let p = i * 2;
        let res = get_smooth_step_path(SmoothStepParams {
            source_x: coords[c],
            source_y: coords[c + 1],
            source_position: decode_position_code(positions[p]),
            target_x: coords[c + 2],
            target_y: coords[c + 3],
            target_position: decode_position_code(positions[p + 1]),
            border_radius: br,
            offset: off,
            step_position: sp,
            center_x: None,
            center_y: None,
        });
        paths.set(i as u32, JsValue::from_str(&res.path));
        labels.push(res.label_x);
        labels.push(res.label_y);
        labels.push(res.offset_x);
        labels.push(res.offset_y);
    }

    build_batch_path_result(paths, &labels)
}

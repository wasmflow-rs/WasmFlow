//! Stateless `wasm-bindgen` exports mirroring `@xyflow/system` utility functions.

use crate::{from_js, from_js_opt, to_js};
use serde::Serialize;
use serde_json::Value;
use wasm_bindgen::prelude::*;
use wasmflow_core::{
    add_edge, apply_edge_changes, apply_node_changes, calc_auto_pan, create_marker_ids,
    get_bezier_edge_center, get_bezier_path, get_connected_edges, get_control_direction,
    get_dimensions_after_resize, get_edge_center, get_edge_id, get_edge_toolbar_transform,
    get_elements_to_remove, get_elevated_edge_z_index, get_incomers, get_marker_id,
    get_node_toolbar_transform, get_nodes_bounds, get_outgoers, get_simple_bezier_path,
    get_smooth_step_path, get_step_path, get_straight_path, get_viewport_for_bounds,
    point_to_renderer_point, reconnect_edge, renderer_point_to_point, snap_position, Align,
    Connection, ControlPosition, CoordinateExtent, Diagnostic, Dimensions, Edge, EdgeChange,
    EdgeMarkerType, EdgeToolbarAlignX, EdgeToolbarAlignY, InternalNode, Node, NodeChange,
    NodeOrigin, Padding, Position, Rect, ResizeBoundaries, ResizeStartValues, SmoothStepParams,
    SnapGrid, Transform, Viewport, XYPosition, ZIndexMode,
};

#[derive(Serialize)]
struct ListWithDiagnostic<T> {
    items: Vec<T>,
    diagnostic: Option<Diagnostic>,
}

#[derive(Serialize)]
struct RemovedElements {
    nodes: Vec<Node>,
    edges: Vec<Edge>,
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
    let (items, diagnostic) = add_edge(edge, &list);
    to_js(&ListWithDiagnostic { items, diagnostic })
}

/// Reconnects an existing edge to a new connection.
#[wasm_bindgen(js_name = reconnectEdge)]
pub fn js_reconnect_edge(
    old_edge: JsValue,
    new_connection: JsValue,
    edges: JsValue,
    should_replace_id: Option<bool>,
) -> Result<JsValue, JsValue> {
    let old: Edge = from_js(old_edge)?;
    let conn: Connection = from_js(new_connection)?;
    let list: Vec<Edge> = from_js(edges)?;
    let (items, diagnostic) = reconnect_edge(&old, &conn, &list, should_replace_id.unwrap_or(true));
    to_js(&ListWithDiagnostic { items, diagnostic })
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

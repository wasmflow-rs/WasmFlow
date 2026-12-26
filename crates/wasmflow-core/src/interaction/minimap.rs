//! Pure-Rust MiniMap layout, mask path, panning, and zoom calculations.

use crate::geometry::{format_num, get_bounds_of_rects};
use crate::graph::get_internal_nodes_bounds;
use crate::store::FlowStore;
use crate::types::{Dimensions, Rect, Transform, Viewport};
use serde::{Deserialize, Serialize};

/// Single rendered rectangle inside the MiniMap SVG.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MiniMapNodeRect {
    /// Node ID.
    pub id: String,
    /// Absolute X coordinate.
    pub x: f64,
    /// Absolute Y coordinate.
    pub y: f64,
    /// Width in flow units.
    pub width: f64,
    /// Height in flow units.
    pub height: f64,
    /// Whether the node is selected.
    pub selected: bool,
    /// Optional node type string.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub node_type: Option<String>,
}

/// Viewport geometry and cutout mask for the MiniMap SVG (independent of node rects).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MiniMapViewport {
    /// SVG `viewBox` string `"x y width height"`.
    pub view_box: String,
    /// View box left X.
    pub x: f64,
    /// View box top Y.
    pub y: f64,
    /// View box width.
    pub width: f64,
    /// View box height.
    pub height: f64,
    /// Ratio of flow units per minimap SVG pixel.
    pub view_scale: f64,
    /// Current viewport bounding box in flow coordinates.
    pub view_bb: Rect,
    /// SVG mask cutout path `d` attribute (`fill-rule="evenodd"`).
    pub mask_path: String,
}

/// Complete computed MiniMap SVG layout returned to the renderer.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MiniMapLayout {
    /// SVG `viewBox` string `"x y width height"`.
    pub view_box: String,
    /// View box left X.
    pub x: f64,
    /// View box top Y.
    pub y: f64,
    /// View box width.
    pub width: f64,
    /// View box height.
    pub height: f64,
    /// Ratio of flow units per minimap SVG pixel.
    pub view_scale: f64,
    /// Current viewport bounding box in flow coordinates.
    pub view_bb: Rect,
    /// SVG mask cutout path `d` attribute (`fill-rule="evenodd"`).
    pub mask_path: String,
    /// Visible node rectangles to draw.
    pub nodes: Vec<MiniMapNodeRect>,
}

/// Computes only the MiniMap SVG viewport, scale, and mask path using cached bounds (O(1) on pan/zoom).
#[must_use]
pub fn compute_minimap_viewport(
    store: &FlowStore,
    transform: Transform,
    flow_size: Dimensions,
    minimap_size: Dimensions,
    offset_scale: f64,
) -> MiniMapViewport {
    let view_bb = Rect::new(
        -transform[0] / transform[2],
        -transform[1] / transform[2],
        flow_size.width / transform[2],
        flow_size.height / transform[2],
    );

    let nodes_bounds = store.visible_nodes_bounds().or_else(|| {
        if store.node_lookup.values().any(|n| !n.is_hidden()) {
            Some(get_internal_nodes_bounds(&store.node_lookup, |n| {
                !n.is_hidden()
            }))
        } else {
            None
        }
    });
    let bounding_rect = match nodes_bounds {
        Some(bounds) => get_bounds_of_rects(bounds, view_bb),
        None => view_bb,
    };

    let elem_w = minimap_size.width.max(1.0);
    let elem_h = minimap_size.height.max(1.0);
    let view_scale = (bounding_rect.width / elem_w)
        .max(bounding_rect.height / elem_h)
        .max(0.001);
    let view_w = view_scale * elem_w;
    let view_h = view_scale * elem_h;
    let offset = offset_scale * view_scale;

    let x = bounding_rect.x - (view_w - bounding_rect.width) / 2.0 - offset;
    let y = bounding_rect.y - (view_h - bounding_rect.height) / 2.0 - offset;
    let width = view_w + offset * 2.0;
    let height = view_h + offset * 2.0;

    let mask_path = format!(
        "M{},{}h{}v{}h{}z\nM{},{}h{}v{}h{}z",
        format_num(x - offset),
        format_num(y - offset),
        format_num(width + offset * 2.0),
        format_num(height + offset * 2.0),
        format_num(-width - offset * 2.0),
        format_num(view_bb.x),
        format_num(view_bb.y),
        format_num(view_bb.width),
        format_num(view_bb.height),
        format_num(-view_bb.width),
    );

    MiniMapViewport {
        view_box: format!(
            "{} {} {} {}",
            format_num(x),
            format_num(y),
            format_num(width),
            format_num(height)
        ),
        x,
        y,
        width,
        height,
        view_scale,
        view_bb,
        mask_path,
    }
}

/// Returns rectangles for all visible nodes to draw inside the MiniMap SVG.
#[must_use]
pub fn get_minimap_nodes(store: &FlowStore) -> Vec<MiniMapNodeRect> {
    store
        .node_lookup
        .values()
        .filter(|n| !n.is_hidden())
        .map(|n| {
            let dims = n.dimensions();
            MiniMapNodeRect {
                id: n.node.id.clone(),
                x: n.internals.position_absolute.x,
                y: n.internals.position_absolute.y,
                width: dims.width,
                height: dims.height,
                selected: n.is_selected(),
                node_type: n.node.node_type.clone(),
            }
        })
        .collect()
}

/// Computes the MiniMap SVG layout matching `@xyflow/react`'s `MiniMap.tsx`.
#[must_use]
pub fn compute_minimap_layout(
    store: &FlowStore,
    transform: Transform,
    flow_size: Dimensions,
    minimap_size: Dimensions,
    offset_scale: f64,
) -> MiniMapLayout {
    let vp = compute_minimap_viewport(store, transform, flow_size, minimap_size, offset_scale);
    let nodes = get_minimap_nodes(store);

    MiniMapLayout {
        view_box: vp.view_box,
        x: vp.x,
        y: vp.y,
        width: vp.width,
        height: vp.height,
        view_scale: vp.view_scale,
        view_bb: vp.view_bb,
        mask_path: vp.mask_path,
        nodes,
    }
}

/// Computes the target viewport after dragging on the MiniMap by `(delta_x, delta_y)` pixels.
#[must_use]
pub fn compute_minimap_pan_viewport(
    delta_x: f64,
    delta_y: f64,
    view_scale: f64,
    current: Viewport,
    inverse_pan: bool,
) -> Viewport {
    let sign = if inverse_pan { -1.0 } else { 1.0 };
    let move_scale = view_scale * current.zoom.max(current.zoom.ln()) * sign;
    Viewport {
        x: current.x - delta_x * move_scale,
        y: current.y - delta_y * move_scale,
        zoom: current.zoom,
    }
}

/// Computes the target zoom level after a wheel event on the MiniMap.
#[must_use]
pub fn compute_minimap_wheel_zoom(
    delta_y: f64,
    delta_mode: u32,
    ctrl_key: bool,
    is_mac: bool,
    zoom_step: f64,
    current_zoom: f64,
) -> f64 {
    let factor = if ctrl_key && is_mac { 10.0 } else { 1.0 };
    let scale = match delta_mode {
        1 => 0.05,
        0 => 0.002,
        _ => 1.0,
    };
    let pinch_delta = -delta_y * scale * zoom_step;
    current_zoom * 2.0_f64.powf(pinch_delta * factor)
}

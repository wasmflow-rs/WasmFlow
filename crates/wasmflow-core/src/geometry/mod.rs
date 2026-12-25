//! Geometry math, viewport fitting, coordinate transforms, and toolbar positioning.

use crate::types::{
    Align, Box2D, CoordinateExtent, Dimensions, EdgeToolbarAlignX, EdgeToolbarAlignY, InternalNode,
    Node, NodeOrigin, Padding, PaddingWithUnit, Position, Rect, ResolvedPadding, SnapGrid,
    Transform, Viewport, XYPosition,
};
use indexmap::IndexMap;

/// Clamps `val` into `[min, max]`.
#[must_use]
pub fn clamp(val: f64, min: f64, max: f64) -> f64 {
    val.max(min).min(max)
}

/// Clamps a position inside `extent`, accounting for optional `dimensions`.
#[must_use]
pub fn clamp_position(
    position: XYPosition,
    extent: CoordinateExtent,
    dimensions: Dimensions,
) -> XYPosition {
    XYPosition {
        x: clamp(position.x, extent[0][0], extent[1][0] - dimensions.width),
        y: clamp(position.y, extent[0][1], extent[1][1] - dimensions.height),
    }
}

/// Clamps an absolute child position inside its parent node's bounds.
#[must_use]
pub fn clamp_position_to_parent(
    child_position: XYPosition,
    child_dimensions: Dimensions,
    parent: &InternalNode,
) -> XYPosition {
    let parent_dims = parent.dimensions();
    let parent_pos = parent.internals.position_absolute;
    clamp_position(
        child_position,
        [
            [parent_pos.x, parent_pos.y],
            [
                parent_pos.x + parent_dims.width,
                parent_pos.y + parent_dims.height,
            ],
        ],
        child_dimensions,
    )
}

/// Snaps a position to the nearest `snap_grid` cell boundary.
#[must_use]
pub fn snap_position(position: XYPosition, snap_grid: SnapGrid) -> XYPosition {
    let gx = if snap_grid[0] == 0.0 {
        1.0
    } else {
        snap_grid[0]
    };
    let gy = if snap_grid[1] == 0.0 {
        1.0
    } else {
        snap_grid[1]
    };
    XYPosition {
        x: gx * (position.x / gx).round(),
        y: gy * (position.y / gy).round(),
    }
}

/// Converts a pane-relative screen point to flow coordinates.
#[must_use]
pub fn point_to_renderer_point(
    point: XYPosition,
    transform: Transform,
    snap_to_grid: bool,
    snap_grid: SnapGrid,
) -> XYPosition {
    let position = XYPosition {
        x: (point.x - transform[0]) / transform[2],
        y: (point.y - transform[1]) / transform[2],
    };
    if snap_to_grid {
        snap_position(position, snap_grid)
    } else {
        position
    }
}

/// Converts a flow-space point to pane-relative screen coordinates.
#[must_use]
pub fn renderer_point_to_point(point: XYPosition, transform: Transform) -> XYPosition {
    XYPosition {
        x: point.x * transform[2] + transform[0],
        y: point.y * transform[2] + transform[1],
    }
}

fn calc_auto_pan_velocity(value: f64, min: f64, max: f64) -> f64 {
    if min <= 0.0 {
        return 0.0;
    }
    if value < min {
        clamp((value - min).abs(), 1.0, min) / min
    } else if value > max {
        -clamp((value - max).abs(), 1.0, min) / min
    } else {
        0.0
    }
}

/// Computes auto-pan delta `(dx, dy)` when the pointer approaches the viewport edges.
#[must_use]
pub fn calc_auto_pan(pos: XYPosition, bounds: Dimensions, speed: f64, distance: f64) -> (f64, f64) {
    let x_movement = calc_auto_pan_velocity(pos.x, distance, bounds.width - distance) * speed;
    let y_movement = calc_auto_pan_velocity(pos.y, distance, bounds.height - distance) * speed;
    (x_movement, y_movement)
}

/// Returns the bounding box enclosing both `box1` and `box2`.
#[must_use]
pub fn get_bounds_of_boxes(box1: Box2D, box2: Box2D) -> Box2D {
    Box2D {
        x: box1.x.min(box2.x),
        y: box1.y.min(box2.y),
        x2: box1.x2.max(box2.x2),
        y2: box1.y2.max(box2.y2),
    }
}

/// Converts a [`Rect`] into a [`Box2D`].
#[must_use]
pub fn rect_to_box(rect: Rect) -> Box2D {
    Box2D {
        x: rect.x,
        y: rect.y,
        x2: rect.x + rect.width,
        y2: rect.y + rect.height,
    }
}

/// Converts a [`Box2D`] into a [`Rect`].
#[must_use]
pub fn box_to_rect(b: Box2D) -> Rect {
    Rect {
        x: b.x,
        y: b.y,
        width: b.x2 - b.x,
        height: b.y2 - b.y,
    }
}

/// Returns the union rectangle enclosing both `rect1` and `rect2`.
#[must_use]
pub fn get_bounds_of_rects(rect1: Rect, rect2: Rect) -> Rect {
    box_to_rect(get_bounds_of_boxes(rect_to_box(rect1), rect_to_box(rect2)))
}

/// Computes the ceiled overlapping area between two axis-aligned rectangles.
#[must_use]
#[allow(clippy::too_many_arguments)]
pub fn get_rects_overlapping_area(
    a_x: f64,
    a_y: f64,
    a_w: f64,
    a_h: f64,
    b_x: f64,
    b_y: f64,
    b_w: f64,
    b_h: f64,
) -> f64 {
    let x_overlap = ((a_x + a_w).min(b_x + b_w) - a_x.max(b_x)).max(0.0);
    let y_overlap = ((a_y + a_h).min(b_y + b_h) - a_y.max(b_y)).max(0.0);
    (x_overlap * y_overlap).ceil()
}

/// Computes the ceiled overlapping area between `rect_a` and `rect_b`.
#[must_use]
pub fn get_overlapping_area(rect_a: Rect, rect_b: Rect) -> f64 {
    get_rects_overlapping_area(
        rect_a.x,
        rect_a.y,
        rect_a.width,
        rect_a.height,
        rect_b.x,
        rect_b.y,
        rect_b.width,
        rect_b.height,
    )
}

/// Returns `true` when `overlapping_area` covers the full non-zero area of `rect`.
#[must_use]
pub fn is_rect_fully_overlapped(overlapping_area: f64, rect: Rect) -> bool {
    let area = rect.width * rect.height;
    area > 0.0 && overlapping_area >= area
}

/// Returns the resolved dimensions of a user [`Node`].
#[must_use]
pub fn get_node_dimensions(node: &Node) -> Dimensions {
    Dimensions {
        width: node
            .measured
            .and_then(|m| m.width)
            .or(node.width)
            .or(node.initial_width)
            .unwrap_or(0.0),
        height: node
            .measured
            .and_then(|m| m.height)
            .or(node.height)
            .or(node.initial_height)
            .unwrap_or(0.0),
    }
}

/// Returns `true` if a node has both width and height defined.
#[must_use]
pub fn node_has_dimensions(node: &Node) -> bool {
    let has_w = node
        .measured
        .and_then(|m| m.width)
        .or(node.width)
        .or(node.initial_width)
        .is_some();
    let has_h = node
        .measured
        .and_then(|m| m.height)
        .or(node.height)
        .or(node.initial_height)
        .is_some();
    has_w && has_h
}

/// Returns a node's top-left position adjusted for its anchor origin.
#[must_use]
pub fn get_node_position_with_origin(node: &Node, node_origin: NodeOrigin) -> XYPosition {
    let dims = get_node_dimensions(node);
    let origin = node.origin.unwrap_or(node_origin);
    XYPosition {
        x: node.position.x - dims.width * origin[0],
        y: node.position.y - dims.height * origin[1],
    }
}

/// Converts an [`InternalNode`] into a flow-space [`Rect`].
#[must_use]
pub fn internal_node_to_rect(node: &InternalNode) -> Rect {
    let dims = node.dimensions();
    let pos = node.internals.position_absolute;
    Rect {
        x: pos.x,
        y: pos.y,
        width: dims.width,
        height: dims.height,
    }
}

/// Converts an [`InternalNode`] into a flow-space [`Box2D`].
#[must_use]
pub fn internal_node_to_box(node: &InternalNode) -> Box2D {
    let dims = node.dimensions();
    let pos = node.internals.position_absolute;
    Box2D {
        x: pos.x,
        y: pos.y,
        x2: pos.x + dims.width,
        y2: pos.y + dims.height,
    }
}

/// Converts a user [`Node`] into a [`Rect`] using `node_origin`.
#[must_use]
pub fn node_to_rect(node: &Node, node_origin: NodeOrigin) -> Rect {
    let pos = get_node_position_with_origin(node, node_origin);
    let dims = get_node_dimensions(node);
    Rect {
        x: pos.x,
        y: pos.y,
        width: dims.width,
        height: dims.height,
    }
}

/// Converts a user [`Node`] into a [`Box2D`] using `node_origin`.
#[must_use]
pub fn node_to_box(node: &Node, node_origin: NodeOrigin) -> Box2D {
    let pos = get_node_position_with_origin(node, node_origin);
    let dims = get_node_dimensions(node);
    Box2D {
        x: pos.x,
        y: pos.y,
        x2: pos.x + dims.width,
        y2: pos.y + dims.height,
    }
}

/// Returns `true` when two string sets contain the exact same elements.
#[must_use]
pub fn are_sets_equal<S: std::hash::BuildHasher>(
    a: &std::collections::HashSet<String, S>,
    b: &std::collections::HashSet<String, S>,
) -> bool {
    a.len() == b.len() && a.iter().all(|item| b.contains(item))
}

/// Evaluates a child node's absolute position relative to its parent in `node_lookup`.
#[must_use]
pub fn evaluate_absolute_position(
    position: XYPosition,
    dimensions: Dimensions,
    parent_id: &str,
    node_lookup: &IndexMap<String, InternalNode>,
    node_origin: NodeOrigin,
) -> XYPosition {
    let mut abs = position;
    if let Some(parent) = node_lookup.get(parent_id) {
        let origin = parent.node.origin.unwrap_or(node_origin);
        abs.x += parent.internals.position_absolute.x - dimensions.width * origin[0];
        abs.y += parent.internals.position_absolute.y - dimensions.height * origin[1];
    }
    abs
}

/// Evaluates a child node's absolute position against a flat slice of [`InternalNode`]s.
#[must_use]
pub fn evaluate_absolute_position_in_slice(
    position: XYPosition,
    dimensions: Dimensions,
    parent_id: &str,
    nodes: &[InternalNode],
    node_origin: NodeOrigin,
) -> XYPosition {
    let mut abs = position;
    if let Some(parent) = nodes.iter().find(|n| n.node.id == parent_id) {
        let origin = parent.node.origin.unwrap_or(node_origin);
        abs.x += parent.internals.position_absolute.x - dimensions.width * origin[0];
        abs.y += parent.internals.position_absolute.y - dimensions.height * origin[1];
    }
    abs
}

/// Parses a single [`PaddingWithUnit`] relative to a viewport axis length.
#[must_use]
pub fn parse_padding(padding: &PaddingWithUnit, viewport: f64) -> f64 {
    match padding {
        PaddingWithUnit::Number(n) => n.floor(),
        PaddingWithUnit::Unit(s) => {
            if let Some(stripped) = s.strip_suffix("px") {
                if let Ok(v) = stripped.trim().parse::<f64>() {
                    if !v.is_nan() {
                        return v.floor();
                    }
                }
            } else if let Some(stripped) = s.strip_suffix('%') {
                if let Ok(v) = stripped.trim().parse::<f64>() {
                    if !v.is_nan() {
                        return (viewport * v * 0.01).floor();
                    }
                }
            }
            0.0
        }
    }
}

/// Parses a [`Padding`] specification into concrete pixel values.
#[must_use]
pub fn parse_paddings(padding: &Padding, width: f64, height: f64) -> ResolvedPadding {
    match padding {
        Padding::Uniform(val) => {
            let py = parse_padding(val, height);
            let px = parse_padding(val, width);
            ResolvedPadding {
                top: py,
                right: px,
                bottom: py,
                left: px,
                x: px * 2.0,
                y: py * 2.0,
            }
        }
        Padding::Sides {
            top,
            right,
            bottom,
            left,
            x,
            y,
        } => {
            let top_px = top
                .as_ref()
                .or(y.as_ref())
                .map_or(0.0, |v| parse_padding(v, height));
            let bottom_px = bottom
                .as_ref()
                .or(y.as_ref())
                .map_or(0.0, |v| parse_padding(v, height));
            let left_px = left
                .as_ref()
                .or(x.as_ref())
                .map_or(0.0, |v| parse_padding(v, width));
            let right_px = right
                .as_ref()
                .or(x.as_ref())
                .map_or(0.0, |v| parse_padding(v, width));
            ResolvedPadding {
                top: top_px,
                right: right_px,
                bottom: bottom_px,
                left: left_px,
                x: left_px + right_px,
                y: top_px + bottom_px,
            }
        }
    }
}

fn calculate_applied_paddings(
    bounds: Rect,
    x: f64,
    y: f64,
    zoom: f64,
    width: f64,
    height: f64,
) -> (f64, f64, f64, f64) {
    let top_left = renderer_point_to_point(XYPosition::new(bounds.x, bounds.y), [x, y, zoom]);
    let bottom_right = renderer_point_to_point(
        XYPosition::new(bounds.x + bounds.width, bounds.y + bounds.height),
        [x, y, zoom],
    );
    (
        top_left.x.floor(),
        top_left.y.floor(),
        (width - bottom_right.x).floor(),
        (height - bottom_right.y).floor(),
    )
}

/// Computes a [`Viewport`] that encloses `bounds` inside a `(width, height)` container
/// respecting zoom limits and symmetric or asymmetric `padding`.
#[must_use]
pub fn get_viewport_for_bounds(
    bounds: Rect,
    width: f64,
    height: f64,
    min_zoom: f64,
    max_zoom: f64,
    padding: &Padding,
) -> Viewport {
    let p = parse_paddings(padding, width, height);
    let x_zoom = (width - p.x) / bounds.width;
    let y_zoom = (height - p.y) / bounds.height;

    let zoom = x_zoom.min(y_zoom);
    let clamped_zoom = clamp(zoom, min_zoom, max_zoom);

    let bounds_center_x = bounds.x + bounds.width / 2.0;
    let bounds_center_y = bounds.y + bounds.height / 2.0;
    let x = width / 2.0 - bounds_center_x * clamped_zoom;
    let y = height / 2.0 - bounds_center_y * clamped_zoom;

    let (applied_left, applied_top, applied_right, applied_bottom) =
        calculate_applied_paddings(bounds, x, y, clamped_zoom, width, height);

    let offset_left = (applied_left - p.left).min(0.0);
    let offset_top = (applied_top - p.top).min(0.0);
    let offset_right = (applied_right - p.right).min(0.0);
    let offset_bottom = (applied_bottom - p.bottom).min(0.0);

    Viewport {
        x: x - offset_left + offset_right,
        y: y - offset_top + offset_bottom,
        zoom: clamped_zoom,
    }
}

/// Formats a JS-compatible number (strips `-0.0` sign bit).
pub(crate) fn format_num(v: f64) -> String {
    if v == 0.0 {
        "0".to_string()
    } else {
        format!("{v}")
    }
}

/// Computes the CSS `transform` string for a `NodeToolbar` anchored to `node_rect`.
#[must_use]
pub fn get_node_toolbar_transform(
    node_rect: Rect,
    viewport: Viewport,
    position: Position,
    offset: f64,
    align: Align,
) -> String {
    let align_offset = match align {
        Align::Start => 0.0,
        Align::Center => 0.5,
        Align::End => 1.0,
    };

    let (px, py, sx, sy) = match position {
        Position::Top => (
            (node_rect.x + node_rect.width * align_offset) * viewport.zoom + viewport.x,
            node_rect.y * viewport.zoom + viewport.y - offset,
            -100.0 * align_offset,
            -100.0,
        ),
        Position::Right => (
            (node_rect.x + node_rect.width) * viewport.zoom + viewport.x + offset,
            (node_rect.y + node_rect.height * align_offset) * viewport.zoom + viewport.y,
            0.0,
            -100.0 * align_offset,
        ),
        Position::Bottom => (
            (node_rect.x + node_rect.width * align_offset) * viewport.zoom + viewport.x,
            (node_rect.y + node_rect.height) * viewport.zoom + viewport.y + offset,
            -100.0 * align_offset,
            0.0,
        ),
        Position::Left => (
            node_rect.x * viewport.zoom + viewport.x - offset,
            (node_rect.y + node_rect.height * align_offset) * viewport.zoom + viewport.y,
            -100.0,
            -100.0 * align_offset,
        ),
    };

    format!(
        "translate({}px, {}px) translate({}%, {}%)",
        format_num(px),
        format_num(py),
        format_num(sx),
        format_num(sy)
    )
}

/// Computes the CSS `transform` string for an `EdgeToolbar` at flow coordinates `(x, y)`.
#[must_use]
pub fn get_edge_toolbar_transform(
    x: f64,
    y: f64,
    zoom: f64,
    align_x: EdgeToolbarAlignX,
    align_y: EdgeToolbarAlignY,
) -> String {
    let pct_x = match align_x {
        EdgeToolbarAlignX::Left => 0.0,
        EdgeToolbarAlignX::Center => 50.0,
        EdgeToolbarAlignX::Right => 100.0,
    };
    let pct_y = match align_y {
        EdgeToolbarAlignY::Top => 0.0,
        EdgeToolbarAlignY::Center => 50.0,
        EdgeToolbarAlignY::Bottom => 100.0,
    };
    let inv_zoom = if zoom == 0.0 { 1.0 } else { 1.0 / zoom };

    format!(
        "translate({}px, {}px) scale({}) translate({}%, {}%)",
        format_num(x),
        format_num(y),
        format_num(inv_zoom),
        format_num(-pct_x),
        format_num(-pct_y)
    )
}

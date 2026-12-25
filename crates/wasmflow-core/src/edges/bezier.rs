//! Cubic bezier and simple bezier edge path calculations.

use crate::geometry::format_num;
use crate::types::{EdgePathResult, Position};

/// Returns `(center_x, center_y, offset_x, offset_y)` at `t = 0.5` along a cubic bezier curve.
#[must_use]
#[allow(clippy::too_many_arguments)]
pub fn get_bezier_edge_center(
    source_x: f64,
    source_y: f64,
    target_x: f64,
    target_y: f64,
    source_control_x: f64,
    source_control_y: f64,
    target_control_x: f64,
    target_control_y: f64,
) -> (f64, f64, f64, f64) {
    let center_x =
        source_x * 0.125 + source_control_x * 0.375 + target_control_x * 0.375 + target_x * 0.125;
    let center_y =
        source_y * 0.125 + source_control_y * 0.375 + target_control_y * 0.375 + target_y * 0.125;
    let offset_x = (center_x - source_x).abs();
    let offset_y = (center_y - source_y).abs();
    (center_x, center_y, offset_x, offset_y)
}

fn calculate_control_offset(distance: f64, curvature: f64) -> f64 {
    if distance >= 0.0 {
        0.5 * distance
    } else {
        curvature * 25.0 * (-distance).sqrt()
    }
}

fn get_control_with_curvature(
    pos: Position,
    x1: f64,
    y1: f64,
    x2: f64,
    y2: f64,
    curvature: f64,
) -> (f64, f64) {
    match pos {
        Position::Left => (x1 - calculate_control_offset(x1 - x2, curvature), y1),
        Position::Right => (x1 + calculate_control_offset(x2 - x1, curvature), y1),
        Position::Top => (x1, y1 - calculate_control_offset(y1 - y2, curvature)),
        Position::Bottom => (x1, y1 + calculate_control_offset(y2 - y1, curvature)),
    }
}

/// Computes the SVG path and label coordinates for a cubic bezier edge.
#[must_use]
pub fn get_bezier_path(
    source_x: f64,
    source_y: f64,
    source_position: Position,
    target_x: f64,
    target_y: f64,
    target_position: Position,
    curvature: f64,
) -> EdgePathResult {
    let (scx, scy) = get_control_with_curvature(
        source_position,
        source_x,
        source_y,
        target_x,
        target_y,
        curvature,
    );
    let (tcx, tcy) = get_control_with_curvature(
        target_position,
        target_x,
        target_y,
        source_x,
        source_y,
        curvature,
    );
    let (label_x, label_y, offset_x, offset_y) =
        get_bezier_edge_center(source_x, source_y, target_x, target_y, scx, scy, tcx, tcy);

    EdgePathResult {
        path: format!(
            "M{},{} C{},{} {},{} {},{}",
            format_num(source_x),
            format_num(source_y),
            format_num(scx),
            format_num(scy),
            format_num(tcx),
            format_num(tcy),
            format_num(target_x),
            format_num(target_y)
        ),
        label_x,
        label_y,
        offset_x,
        offset_y,
    }
}

fn get_simple_control(pos: Position, x1: f64, y1: f64, x2: f64, y2: f64) -> (f64, f64) {
    match pos {
        Position::Left | Position::Right => (0.5 * (x1 + x2), y1),
        Position::Top | Position::Bottom => (x1, 0.5 * (y1 + y2)),
    }
}

/// Computes the SVG path and label coordinates for a simplified cubic bezier edge.
#[must_use]
pub fn get_simple_bezier_path(
    source_x: f64,
    source_y: f64,
    source_position: Position,
    target_x: f64,
    target_y: f64,
    target_position: Position,
) -> EdgePathResult {
    let (scx, scy) = get_simple_control(source_position, source_x, source_y, target_x, target_y);
    let (tcx, tcy) = get_simple_control(target_position, target_x, target_y, source_x, source_y);
    let (label_x, label_y, offset_x, offset_y) =
        get_bezier_edge_center(source_x, source_y, target_x, target_y, scx, scy, tcx, tcy);

    EdgePathResult {
        path: format!(
            "M{},{} C{},{} {},{} {},{}",
            format_num(source_x),
            format_num(source_y),
            format_num(scx),
            format_num(scy),
            format_num(tcx),
            format_num(tcy),
            format_num(target_x),
            format_num(target_y)
        ),
        label_x,
        label_y,
        offset_x,
        offset_y,
    }
}

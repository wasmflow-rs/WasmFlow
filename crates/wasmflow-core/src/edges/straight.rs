//! Straight edge path calculation.

use crate::edges::get_edge_center;
use crate::geometry::format_num;
use crate::types::EdgePathResult;

/// Computes the SVG path and label center for a straight edge.
#[must_use]
pub fn get_straight_path(
    source_x: f64,
    source_y: f64,
    target_x: f64,
    target_y: f64,
) -> EdgePathResult {
    let (label_x, label_y, offset_x, offset_y) =
        get_edge_center(source_x, source_y, target_x, target_y);

    EdgePathResult {
        path: format!(
            "M {},{}L {},{}",
            format_num(source_x),
            format_num(source_y),
            format_num(target_x),
            format_num(target_y)
        ),
        label_x,
        label_y,
        offset_x,
        offset_y,
    }
}

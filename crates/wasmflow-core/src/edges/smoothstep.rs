//! Orthogonal smooth-step and step edge path calculations.

use crate::edges::get_edge_center;
use crate::geometry::format_num;
use crate::types::{EdgePathResult, Position, XYPosition};

fn get_direction(source: XYPosition, source_position: Position, target: XYPosition) -> XYPosition {
    if matches!(source_position, Position::Left | Position::Right) {
        if source.x < target.x {
            XYPosition::new(1.0, 0.0)
        } else {
            XYPosition::new(-1.0, 0.0)
        }
    } else if source.y < target.y {
        XYPosition::new(0.0, 1.0)
    } else {
        XYPosition::new(0.0, -1.0)
    }
}

fn distance(a: XYPosition, b: XYPosition) -> f64 {
    ((b.x - a.x).powi(2) + (b.y - a.y).powi(2)).sqrt()
}

fn is_between(a: XYPosition, b: XYPosition, c: XYPosition) -> bool {
    (a.x == b.x && b.x == c.x && (b.y - a.y) * (c.y - b.y) >= 0.0)
        || (a.y == b.y && b.y == c.y && (b.x - a.x) * (c.x - b.x) >= 0.0)
}

#[allow(clippy::too_many_arguments)]
fn get_points(
    source: XYPosition,
    source_position: Position,
    target: XYPosition,
    target_position: Position,
    center_x_override: Option<f64>,
    center_y_override: Option<f64>,
    offset: f64,
    step_position: f64,
) -> (Vec<XYPosition>, f64, f64, f64, f64) {
    let source_dir = source_position.direction();
    let target_dir = target_position.direction();
    let source_gapped = XYPosition::new(
        source.x + source_dir.0 * offset,
        source.y + source_dir.1 * offset,
    );
    let target_gapped = XYPosition::new(
        target.x + target_dir.0 * offset,
        target.y + target_dir.1 * offset,
    );
    let dir = get_direction(source_gapped, source_position, target_gapped);
    let is_horizontal = dir.x != 0.0;
    let curr_dir = if is_horizontal { dir.x } else { dir.y };
    let source_dir_axis = if is_horizontal {
        source_dir.0
    } else {
        source_dir.1
    };
    let target_dir_axis = if is_horizontal {
        target_dir.0
    } else {
        target_dir.1
    };

    let mut source_gap_offset = XYPosition::new(0.0, 0.0);
    let mut target_gap_offset = XYPosition::new(0.0, 0.0);

    let (_, _, default_offset_x, default_offset_y) =
        get_edge_center(source.x, source.y, target.x, target.y);

    let center_x: f64;
    let center_y: f64;

    let points: Vec<XYPosition> = if source_dir_axis * target_dir_axis == -1.0 {
        if is_horizontal {
            center_x = center_x_override
                .unwrap_or(source_gapped.x + (target_gapped.x - source_gapped.x) * step_position);
            center_y = center_y_override.unwrap_or((source_gapped.y + target_gapped.y) / 2.0);
        } else {
            center_x = center_x_override.unwrap_or((source_gapped.x + target_gapped.x) / 2.0);
            center_y = center_y_override
                .unwrap_or(source_gapped.y + (target_gapped.y - source_gapped.y) * step_position);
        }

        let vertical_split = vec![
            XYPosition::new(center_x, source_gapped.y),
            XYPosition::new(center_x, target_gapped.y),
        ];
        let horizontal_split = vec![
            XYPosition::new(source_gapped.x, center_y),
            XYPosition::new(target_gapped.x, center_y),
        ];

        if source_dir_axis == curr_dir {
            if is_horizontal {
                vertical_split
            } else {
                horizontal_split
            }
        } else if is_horizontal {
            horizontal_split
        } else {
            vertical_split
        }
    } else {
        let source_target = XYPosition::new(source_gapped.x, target_gapped.y);
        let target_source = XYPosition::new(target_gapped.x, source_gapped.y);

        let mut mid = if is_horizontal {
            if source_dir.0 == curr_dir {
                target_source
            } else {
                source_target
            }
        } else if source_dir.1 == curr_dir {
            source_target
        } else {
            target_source
        };

        if source_position == target_position {
            let diff = if is_horizontal {
                (source.x - target.x).abs()
            } else {
                (source.y - target.y).abs()
            };

            if diff <= offset {
                let gap_offset = (offset - 1.0).min(offset - diff);
                if source_dir_axis == curr_dir {
                    if is_horizontal {
                        source_gap_offset.x = if source_gapped.x > source.x {
                            -1.0
                        } else {
                            1.0
                        } * gap_offset;
                    } else {
                        source_gap_offset.y = if source_gapped.y > source.y {
                            -1.0
                        } else {
                            1.0
                        } * gap_offset;
                    }
                } else if is_horizontal {
                    target_gap_offset.x = if target_gapped.x > target.x {
                        -1.0
                    } else {
                        1.0
                    } * gap_offset;
                } else {
                    target_gap_offset.y = if target_gapped.y > target.y {
                        -1.0
                    } else {
                        1.0
                    } * gap_offset;
                }
            }
        }

        if source_position != target_position {
            let target_dir_oppo = if is_horizontal {
                target_dir.1
            } else {
                target_dir.0
            };
            let is_same_dir = source_dir_axis == target_dir_oppo;
            let (src_oppo, tgt_oppo) = if is_horizontal {
                (source_gapped.y, target_gapped.y)
            } else {
                (source_gapped.x, target_gapped.x)
            };
            let source_gt_target_oppo = src_oppo > tgt_oppo;
            let source_lt_target_oppo = src_oppo < tgt_oppo;
            let flip_source_target = (source_dir_axis == 1.0
                && ((!is_same_dir && source_gt_target_oppo)
                    || (is_same_dir && source_lt_target_oppo)))
                || (source_dir_axis != 1.0
                    && ((!is_same_dir && source_lt_target_oppo)
                        || (is_same_dir && source_gt_target_oppo)));

            if flip_source_target {
                mid = if is_horizontal {
                    source_target
                } else {
                    target_source
                };
            }
        }

        let source_gap_point = XYPosition::new(
            source_gapped.x + source_gap_offset.x,
            source_gapped.y + source_gap_offset.y,
        );
        let target_gap_point = XYPosition::new(
            target_gapped.x + target_gap_offset.x,
            target_gapped.y + target_gap_offset.y,
        );
        let max_x_distance = (source_gap_point.x - mid.x)
            .abs()
            .max((target_gap_point.x - mid.x).abs());
        let max_y_distance = (source_gap_point.y - mid.y)
            .abs()
            .max((target_gap_point.y - mid.y).abs());

        if max_x_distance >= max_y_distance {
            center_x = (source_gap_point.x + target_gap_point.x) / 2.0;
            center_y = mid.y;
        } else {
            center_x = mid.x;
            center_y = (source_gap_point.y + target_gap_point.y) / 2.0;
        }

        vec![mid]
    };

    let gapped_source = XYPosition::new(
        source_gapped.x + source_gap_offset.x,
        source_gapped.y + source_gap_offset.y,
    );
    let gapped_target = XYPosition::new(
        target_gapped.x + target_gap_offset.x,
        target_gapped.y + target_gap_offset.y,
    );

    let mut path_points = Vec::with_capacity(points.len() + 4);
    let mut candidates = Vec::with_capacity(points.len() + 4);
    candidates.push(source);
    candidates.push(gapped_source);
    candidates.extend(points);
    candidates.push(gapped_target);
    candidates.push(target);

    for point in candidates {
        if path_points.len() >= 2 {
            let a = path_points[path_points.len() - 2];
            let b = path_points[path_points.len() - 1];
            if is_between(a, b, point) {
                path_points.pop();
            }
        }
        path_points.push(point);
    }

    (
        path_points,
        center_x,
        center_y,
        default_offset_x,
        default_offset_y,
    )
}

fn get_bend(a: XYPosition, b: XYPosition, c: XYPosition, size: f64) -> String {
    let bend_size = (distance(a, b) / 2.0).min(distance(b, c) / 2.0).min(size);
    let x = b.x;
    let y = b.y;

    if bend_size <= 0.0 || (a.x == x && x == c.x) || (a.y == y && y == c.y) {
        return format!("L{} {}", format_num(x), format_num(y));
    }

    if a.y == y {
        let x_dir = if a.x < c.x { -1.0 } else { 1.0 };
        let y_dir = if a.y < c.y { 1.0 } else { -1.0 };
        return format!(
            "L {},{}Q {},{} {},{}",
            format_num(x + bend_size * x_dir),
            format_num(y),
            format_num(x),
            format_num(y),
            format_num(x),
            format_num(y + bend_size * y_dir)
        );
    }

    let x_dir = if a.x < c.x { 1.0 } else { -1.0 };
    let y_dir = if a.y < c.y { -1.0 } else { 1.0 };
    format!(
        "L {},{}Q {},{} {},{}",
        format_num(x),
        format_num(y + bend_size * y_dir),
        format_num(x),
        format_num(y),
        format_num(x + bend_size * x_dir),
        format_num(y)
    )
}

/// Parameters controlling [`get_smooth_step_path`].
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct SmoothStepParams {
    /// Source handle X.
    pub source_x: f64,
    /// Source handle Y.
    pub source_y: f64,
    /// Source handle side.
    pub source_position: Position,
    /// Target handle X.
    pub target_x: f64,
    /// Target handle Y.
    pub target_y: f64,
    /// Target handle side.
    pub target_position: Position,
    /// Corner bend radius (default `5.0`).
    pub border_radius: f64,
    /// Optional explicit bend center X.
    pub center_x: Option<f64>,
    /// Optional explicit bend center Y.
    pub center_y: Option<f64>,
    /// Distance to extend outward before bending (default `20.0`).
    pub offset: f64,
    /// Normalized position of the bend along the primary axis (default `0.5`).
    pub step_position: f64,
}

impl Default for SmoothStepParams {
    fn default() -> Self {
        Self {
            source_x: 0.0,
            source_y: 0.0,
            source_position: Position::Bottom,
            target_x: 0.0,
            target_y: 0.0,
            target_position: Position::Top,
            border_radius: 5.0,
            center_x: None,
            center_y: None,
            offset: 20.0,
            step_position: 0.5,
        }
    }
}

/// Computes the SVG path and label coordinates for a smooth-step orthogonal edge.
#[must_use]
pub fn get_smooth_step_path(params: SmoothStepParams) -> EdgePathResult {
    let (points, label_x, label_y, offset_x, offset_y) = get_points(
        XYPosition::new(params.source_x, params.source_y),
        params.source_position,
        XYPosition::new(params.target_x, params.target_y),
        params.target_position,
        params.center_x,
        params.center_y,
        params.offset,
        params.step_position,
    );

    let first = points.first().copied().unwrap_or_default();
    let mut path = format!("M{} {}", format_num(first.x), format_num(first.y));

    if points.len() >= 2 {
        for i in 1..points.len() - 1 {
            path.push_str(&get_bend(
                points[i - 1],
                points[i],
                points[i + 1],
                params.border_radius,
            ));
        }
        let last = points[points.len() - 1];
        path.push_str(&format!("L{} {}", format_num(last.x), format_num(last.y)));
    }

    EdgePathResult {
        path,
        label_x,
        label_y,
        offset_x,
        offset_y,
    }
}

/// Computes the SVG path and label coordinates for a sharp right-angle step edge (`border_radius = 0`).
#[must_use]
pub fn get_step_path(
    source_x: f64,
    source_y: f64,
    source_position: Position,
    target_x: f64,
    target_y: f64,
    target_position: Position,
    offset: f64,
) -> EdgePathResult {
    get_smooth_step_path(SmoothStepParams {
        source_x,
        source_y,
        source_position,
        target_x,
        target_y,
        target_position,
        border_radius: 0.0,
        center_x: None,
        center_y: None,
        offset,
        step_position: 0.5,
    })
}

//! Pure-Rust node resizer state machine mirroring `@xyflow/system`'s `xyresizer/`.

use crate::geometry::evaluate_absolute_position;
use crate::store::{handle_expand_parent, FlowStore, ParentExpandChild};
use crate::types::{
    ControlPosition, CoordinateExtent, Dimensions, InternalNode, NodeChange, NodeExtent,
    NodeOrigin, ResizeBoundaries, ResizeControlDirection, ResizeParams, ResizeParamsWithDirection,
    SetAttributes, XYPosition,
};
use serde::{Deserialize, Serialize};

/// Parsed axes affected by dragging a particular resize control handle/line.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct ControlDirection {
    /// Whether dragging changes width.
    pub is_horizontal: bool,
    /// Whether dragging changes height.
    pub is_vertical: bool,
    /// Whether dragging shifts the node's left X position.
    pub affects_x: bool,
    /// Whether dragging shifts the node's top Y position.
    pub affects_y: bool,
}

/// Parses a [`ControlPosition`] into horizontal/vertical/origin flags.
#[must_use]
pub const fn get_control_direction(pos: ControlPosition) -> ControlDirection {
    let is_horizontal = matches!(
        pos,
        ControlPosition::Left
            | ControlPosition::Right
            | ControlPosition::TopLeft
            | ControlPosition::BottomLeft
            | ControlPosition::TopRight
            | ControlPosition::BottomRight
    );
    let is_vertical = matches!(
        pos,
        ControlPosition::Top
            | ControlPosition::Bottom
            | ControlPosition::TopLeft
            | ControlPosition::TopRight
            | ControlPosition::BottomLeft
            | ControlPosition::BottomRight
    );
    let affects_x = matches!(
        pos,
        ControlPosition::Left | ControlPosition::TopLeft | ControlPosition::BottomLeft
    );
    let affects_y = matches!(
        pos,
        ControlPosition::Top | ControlPosition::TopLeft | ControlPosition::TopRight
    );
    ControlDirection {
        is_horizontal,
        is_vertical,
        affects_x,
        affects_y,
    }
}

/// Computes the signed direction vector `[dx, dy]` for a resize delta.
#[must_use]
pub fn get_resize_direction(
    width: f64,
    prev_width: f64,
    height: f64,
    prev_height: f64,
    affects_x: bool,
    affects_y: bool,
) -> [i32; 2] {
    let dw = width - prev_width;
    let dh = height - prev_height;
    let mut dir = [
        if dw > 0.0 {
            1
        } else if dw < 0.0 {
            -1
        } else {
            0
        },
        if dh > 0.0 {
            1
        } else if dh < 0.0 {
            -1
        } else {
            0
        },
    ];
    if dw != 0.0 && affects_x {
        dir[0] = -dir[0];
    }
    if dh != 0.0 && affects_y {
        dir[1] = -dir[1];
    }
    dir
}

/// Starting snapshot captured at resize pointer-down.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeStartValues {
    /// Starting relative X.
    pub x: f64,
    /// Starting relative Y.
    pub y: f64,
    /// Starting width.
    pub width: f64,
    /// Starting height.
    pub height: f64,
    /// Starting pointer X (snapped).
    pub pointer_x: f64,
    /// Starting pointer Y (snapped).
    pub pointer_y: f64,
    /// Starting width/height aspect ratio.
    pub aspect_ratio: f64,
}

fn lower_extent_clamp(lower_extent: f64, lower_bound: f64) -> f64 {
    (lower_bound - lower_extent).max(0.0)
}

fn upper_extent_clamp(upper_extent: f64, upper_bound: f64) -> f64 {
    (upper_extent - upper_bound).max(0.0)
}

fn size_clamp(size: f64, min_size: f64, max_size: f64) -> f64 {
    (min_size - size).max(size - max_size).max(0.0)
}

/// Computes resized `(x, y, width, height)` respecting min/max sizes, extents, child extents,
/// `keep_aspect_ratio`, and `node_origin`.
#[must_use]
#[allow(clippy::too_many_arguments)]
pub fn get_dimensions_after_resize(
    start: ResizeStartValues,
    control: ControlDirection,
    pointer: XYPosition,
    boundaries: ResizeBoundaries,
    keep_aspect_ratio: bool,
    node_origin: NodeOrigin,
    extent: Option<CoordinateExtent>,
    child_extent: Option<CoordinateExtent>,
) -> ResizeParams {
    let mut affects_x = control.affects_x;
    let mut affects_y = control.affects_y;
    let is_h = control.is_horizontal;
    let is_v = control.is_vertical;
    let is_diag = is_h && is_v;
    let aspect = if start.aspect_ratio > 0.0 && start.aspect_ratio.is_finite() {
        start.aspect_ratio
    } else {
        1.0
    };

    let mut dist_x = if is_h {
        (pointer.x - start.pointer_x).floor()
    } else {
        0.0
    };
    let mut dist_y = if is_v {
        (pointer.y - start.pointer_y).floor()
    } else {
        0.0
    };

    let new_width = start.width + if affects_x { -dist_x } else { dist_x };
    let new_height = start.height + if affects_y { -dist_y } else { dist_y };

    let origin_off_x = -node_origin[0] * start.width;
    let origin_off_y = -node_origin[1] * start.height;

    let mut clamp_x = size_clamp(new_width, boundaries.min_width, boundaries.max_width);
    let mut clamp_y = size_clamp(new_height, boundaries.min_height, boundaries.max_height);

    if let Some(ext) = extent {
        let mut x_c = 0.0;
        let mut y_c = 0.0;
        if affects_x && dist_x < 0.0 {
            x_c = lower_extent_clamp(start.x + dist_x + origin_off_x, ext[0][0]);
        } else if !affects_x && dist_x > 0.0 {
            x_c = upper_extent_clamp(start.x + new_width + origin_off_x, ext[1][0]);
        }
        if affects_y && dist_y < 0.0 {
            y_c = lower_extent_clamp(start.y + dist_y + origin_off_y, ext[0][1]);
        } else if !affects_y && dist_y > 0.0 {
            y_c = upper_extent_clamp(start.y + new_height + origin_off_y, ext[1][1]);
        }
        clamp_x = clamp_x.max(x_c);
        clamp_y = clamp_y.max(y_c);
    }

    if let Some(ce) = child_extent {
        let mut x_c = 0.0;
        let mut y_c = 0.0;
        if affects_x && dist_x > 0.0 {
            x_c = upper_extent_clamp(start.x + dist_x, ce[0][0]);
        } else if !affects_x && dist_x < 0.0 {
            x_c = lower_extent_clamp(start.x + new_width, ce[1][0]);
        }
        if affects_y && dist_y > 0.0 {
            y_c = upper_extent_clamp(start.y + dist_y, ce[0][1]);
        } else if !affects_y && dist_y < 0.0 {
            y_c = lower_extent_clamp(start.y + new_height, ce[1][1]);
        }
        clamp_x = clamp_x.max(x_c);
        clamp_y = clamp_y.max(y_c);
    }

    if keep_aspect_ratio {
        if is_h {
            let ahc = size_clamp(
                new_width / aspect,
                boundaries.min_height,
                boundaries.max_height,
            ) * aspect;
            clamp_x = clamp_x.max(ahc);
            if let Some(ext) = extent {
                let aec = if (!affects_x && !affects_y) || (affects_x && !affects_y && is_diag) {
                    upper_extent_clamp(start.y + origin_off_y + new_width / aspect, ext[1][1])
                        * aspect
                } else {
                    lower_extent_clamp(
                        start.y + origin_off_y + if affects_x { dist_x } else { -dist_x } / aspect,
                        ext[0][1],
                    ) * aspect
                };
                clamp_x = clamp_x.max(aec);
            }
            if let Some(ce) = child_extent {
                let aec = if (!affects_x && !affects_y) || (affects_x && !affects_y && is_diag) {
                    lower_extent_clamp(start.y + new_width / aspect, ce[1][1]) * aspect
                } else {
                    upper_extent_clamp(
                        start.y + if affects_x { dist_x } else { -dist_x } / aspect,
                        ce[0][1],
                    ) * aspect
                };
                clamp_x = clamp_x.max(aec);
            }
        }
        if is_v {
            let awc = size_clamp(
                new_height * aspect,
                boundaries.min_width,
                boundaries.max_width,
            ) / aspect;
            clamp_y = clamp_y.max(awc);
            if let Some(ext) = extent {
                let aec = if (!affects_x && !affects_y) || (affects_y && !affects_x && is_diag) {
                    upper_extent_clamp(start.x + new_height * aspect + origin_off_x, ext[1][0])
                        / aspect
                } else {
                    lower_extent_clamp(
                        start.x + if affects_y { dist_y } else { -dist_y } * aspect + origin_off_x,
                        ext[0][0],
                    ) / aspect
                };
                clamp_y = clamp_y.max(aec);
            }
            if let Some(ce) = child_extent {
                let aec = if (!affects_x && !affects_y) || (affects_y && !affects_x && is_diag) {
                    lower_extent_clamp(start.x + new_height * aspect, ce[1][0]) / aspect
                } else {
                    upper_extent_clamp(
                        start.x + if affects_y { dist_y } else { -dist_y } * aspect,
                        ce[0][0],
                    ) / aspect
                };
                clamp_y = clamp_y.max(aec);
            }
        }
    }

    dist_y += if dist_y < 0.0 { clamp_y } else { -clamp_y };
    dist_x += if dist_x < 0.0 { clamp_x } else { -clamp_x };

    if keep_aspect_ratio {
        if is_diag {
            let sign = if affects_x ^ affects_y { -1.0 } else { 1.0 };
            if new_width > new_height * aspect {
                dist_y = sign * dist_x / aspect;
            } else {
                dist_x = sign * dist_y * aspect;
            }
        } else if is_h {
            dist_y = dist_x / aspect;
            affects_y = affects_x;
        } else {
            dist_x = dist_y * aspect;
            affects_x = affects_y;
        }
    }

    let x = if affects_x { start.x + dist_x } else { start.x };
    let y = if affects_y { start.y + dist_y } else { start.y };

    ResizeParams {
        width: start.width + if affects_x { -dist_x } else { dist_x },
        height: start.height + if affects_y { -dist_y } else { dist_y },
        x: node_origin[0] * dist_x * if !affects_x { 1.0 } else { -1.0 } + x,
        y: node_origin[1] * dist_y * if !affects_y { 1.0 } else { -1.0 } + y,
    }
}

/// Result returned when updating an active resize gesture.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeUpdateResult {
    /// Whether any dimension or position changed.
    pub changed: bool,
    /// Updated resize parameters with direction signs.
    pub params: ResizeParamsWithDirection,
    /// Incremental node changes (including child shifts and parent expansion).
    pub changes: Vec<NodeChange>,
}

#[derive(Debug, Clone)]
struct ChildSnapshot {
    id: String,
    position: XYPosition,
}

#[derive(Debug, Clone)]
struct ActiveResize {
    node_id: String,
    control: ControlDirection,
    boundaries: ResizeBoundaries,
    keep_aspect_ratio: bool,
    resize_direction: Option<ResizeControlDirection>,
    prev_values: ResizeParams,
    start_values: ResizeStartValues,
    node_origin: NodeOrigin,
    extent: Option<CoordinateExtent>,
    child_extent: Option<CoordinateExtent>,
    children: Vec<ChildSnapshot>,
    expand_parent: bool,
    parent_id: Option<String>,
}

/// Stateful node resizer engine.
#[derive(Debug, Default, Clone)]
pub struct ResizeEngine {
    active: Option<ActiveResize>,
}

impl ResizeEngine {
    /// Creates an idle resize engine.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Starts resizing `node_id` from `control_position`.
    #[allow(clippy::too_many_arguments)]
    pub fn start(
        &mut self,
        node_id: &str,
        control_position: ControlPosition,
        pointer_flow: XYPosition,
        boundaries: ResizeBoundaries,
        keep_aspect_ratio: bool,
        resize_direction: Option<ResizeControlDirection>,
        store: &FlowStore,
    ) -> Option<ResizeParams> {
        let node = store.node_lookup.get(node_id)?;
        let width = node.measured.width.or(node.node.width).unwrap_or(0.0);
        let height = node.measured.height.or(node.node.height).unwrap_or(0.0);
        let origin = node.node.origin.unwrap_or(store.options.node_origin);
        let parent_pos = node
            .node
            .parent_id
            .as_deref()
            .and_then(|pid| store.node_lookup.get(pid))
            .map_or(XYPosition::new(0.0, 0.0), |p| p.internals.position_absolute);

        let prev_values = ResizeParams {
            width,
            height,
            x: node.internals.position_absolute.x - parent_pos.x + origin[0] * width,
            y: node.internals.position_absolute.y - parent_pos.y + origin[1] * height,
        };
        let aspect_ratio = if height > 0.0 { width / height } else { 1.0 };

        let mut extent = match node.node.extent {
            Some(NodeExtent::Coordinate(ext)) => Some(ext),
            _ => None,
        };
        if node.node.extent == Some(NodeExtent::Parent) {
            if let Some(pid) = node.node.parent_id.as_deref() {
                if let Some(parent) = store.node_lookup.get(pid) {
                    let pd = parent.dimensions();
                    extent = Some([[0.0, 0.0], [pd.width, pd.height]]);
                }
            }
        }

        let mut children = Vec::new();
        let mut child_extent: Option<CoordinateExtent> = None;
        for (cid, child) in &store.node_lookup {
            if child.node.parent_id.as_deref() == Some(node_id) {
                children.push(ChildSnapshot {
                    id: cid.clone(),
                    position: child.node.position,
                });
                if child.node.extent == Some(NodeExtent::Parent)
                    || child.node.expand_parent.unwrap_or(false)
                {
                    let ce = node_to_child_extent(child, node, &prev_values);
                    child_extent = Some(match child_extent {
                        Some(existing) => [
                            [existing[0][0].min(ce[0][0]), existing[0][1].min(ce[0][1])],
                            [existing[1][0].max(ce[1][0]), existing[1][1].max(ce[1][1])],
                        ],
                        None => ce,
                    });
                }
            }
        }

        self.active = Some(ActiveResize {
            node_id: node_id.to_string(),
            control: get_control_direction(control_position),
            boundaries,
            keep_aspect_ratio,
            resize_direction,
            prev_values,
            start_values: ResizeStartValues {
                x: prev_values.x,
                y: prev_values.y,
                width: prev_values.width,
                height: prev_values.height,
                pointer_x: pointer_flow.x,
                pointer_y: pointer_flow.y,
                aspect_ratio,
            },
            node_origin: origin,
            extent,
            child_extent,
            children,
            expand_parent: node.node.expand_parent.unwrap_or(false),
            parent_id: node.node.parent_id.clone(),
        });

        Some(prev_values)
    }

    /// Updates the active resize gesture with `pointer_flow`.
    pub fn update(&mut self, pointer_flow: XYPosition, store: &FlowStore) -> ResizeUpdateResult {
        let Some(state) = self.active.as_mut() else {
            return ResizeUpdateResult::default();
        };

        let prev = state.prev_values;
        let next = get_dimensions_after_resize(
            state.start_values,
            state.control,
            pointer_flow,
            state.boundaries,
            state.keep_aspect_ratio,
            state.node_origin,
            state.extent,
            state.child_extent,
        );

        let is_w_change = next.width != prev.width;
        let is_h_change = next.height != prev.height;
        let is_x_change = next.x != prev.x && is_w_change;
        let is_y_change = next.y != prev.y && is_h_change;

        if !is_x_change && !is_y_change && !is_w_change && !is_h_change {
            return ResizeUpdateResult::default();
        }

        let mut changes = Vec::new();
        let mut next_x = if is_x_change { next.x } else { prev.x };
        let mut next_y = if is_y_change { next.y } else { prev.y };

        let next_w =
            if is_w_change && state.resize_direction != Some(ResizeControlDirection::Vertical) {
                next.width
            } else {
                prev.width
            };
        let next_h =
            if is_h_change && state.resize_direction != Some(ResizeControlDirection::Horizontal) {
                next.height
            } else {
                prev.height
            };

        if (is_x_change
            || is_y_change
            || state.node_origin[0] == 1.0
            || state.node_origin[1] == 1.0)
            && !state.children.is_empty()
        {
            let x_change = next.x - prev.x;
            let y_change = next.y - prev.y;
            for child in &mut state.children {
                child.position = XYPosition::new(
                    child.position.x - x_change + state.node_origin[0] * (next.width - prev.width),
                    child.position.y - y_change
                        + state.node_origin[1] * (next.height - prev.height),
                );
                changes.push(NodeChange::position(&child.id, child.position));
            }
        }

        state.prev_values = ResizeParams {
            x: next_x,
            y: next_y,
            width: next_w,
            height: next_h,
        };

        if state.expand_parent {
            if let Some(pid) = state.parent_id.as_deref() {
                let child_rect = crate::types::Rect {
                    width: next_w,
                    height: next_h,
                    x: evaluate_absolute_position(
                        XYPosition::new(next_x, next_y),
                        Dimensions::new(next_w, next_h),
                        pid,
                        &store.node_lookup,
                        state.node_origin,
                    )
                    .x,
                    y: evaluate_absolute_position(
                        XYPosition::new(next_x, next_y),
                        Dimensions::new(next_w, next_h),
                        pid,
                        &store.node_lookup,
                        state.node_origin,
                    )
                    .y,
                };
                changes.extend(handle_expand_parent(
                    &[ParentExpandChild {
                        id: state.node_id.clone(),
                        parent_id: pid.to_string(),
                        rect: child_rect,
                    }],
                    &store.node_lookup,
                    &store.parent_lookup,
                    store.options.node_origin,
                ));

                let x_limit = state.node_origin[0] * next_w;
                if next_x < x_limit {
                    state.start_values.x -= next_x - x_limit;
                    next_x = x_limit;
                    state.prev_values.x = x_limit;
                }
                let y_limit = state.node_origin[1] * next_h;
                if next_y < y_limit {
                    state.start_values.y -= next_y - y_limit;
                    next_y = y_limit;
                    state.prev_values.y = y_limit;
                }
            }
        }

        if is_x_change || is_y_change || state.node_origin[0] == 1.0 || state.node_origin[1] == 1.0
        {
            changes.push(NodeChange::position(
                &state.node_id,
                XYPosition::new(next_x, next_y),
            ));
        }

        if is_w_change || is_h_change {
            let set_attributes = match state.resize_direction {
                None => SetAttributes::All(true),
                Some(ResizeControlDirection::Horizontal) => SetAttributes::Width,
                Some(ResizeControlDirection::Vertical) => SetAttributes::Height,
            };
            changes.push(NodeChange::Dimensions {
                id: state.node_id.clone(),
                dimensions: Some(Dimensions::new(next_w, next_h)),
                resizing: Some(true),
                set_attributes: Some(set_attributes),
            });
        }

        let dir = get_resize_direction(
            state.prev_values.width,
            prev.width,
            state.prev_values.height,
            prev.height,
            state.control.affects_x,
            state.control.affects_y,
        );

        ResizeUpdateResult {
            changed: true,
            params: ResizeParamsWithDirection {
                x: state.prev_values.x,
                y: state.prev_values.y,
                width: state.prev_values.width,
                height: state.prev_values.height,
                direction: dir,
            },
            changes,
        }
    }

    /// Ends the active resize gesture and returns final `resizing: false` dimension change.
    pub fn end(&mut self) -> Option<(ResizeParams, NodeChange)> {
        let state = self.active.take()?;
        let p = state.prev_values;
        Some((
            p,
            NodeChange::Dimensions {
                id: state.node_id,
                dimensions: Some(Dimensions::new(p.width, p.height)),
                resizing: Some(false),
                set_attributes: None,
            },
        ))
    }
}

fn node_to_child_extent(
    child: &InternalNode,
    parent: &InternalNode,
    parent_pos: &ResizeParams,
) -> CoordinateExtent {
    let x =
        parent_pos.x + child.internals.position_absolute.x - parent.internals.position_absolute.x;
    let y =
        parent_pos.y + child.internals.position_absolute.y - parent.internals.position_absolute.y;
    let dims = child.dimensions();
    [[x, y], [x + dims.width, y + dims.height]]
}

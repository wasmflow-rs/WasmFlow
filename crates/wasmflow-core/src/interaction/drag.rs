//! Pure-Rust node drag state machine mirroring `@xyflow/system`'s `xydrag/`.

use crate::error::Diagnostic;
use crate::geometry::{box_to_rect, get_bounds_of_boxes, rect_to_box, snap_position};
use crate::graph::{calculate_node_position, get_node_extent};
use crate::store::FlowStore;
use crate::types::{
    Box2D, CoordinateExtent, InternalNode, Node, NodeChange, NodeDragItem, Rect, SnapGrid,
    XYPosition,
};
use indexmap::IndexMap;
use serde::{Deserialize, Serialize};

/// Result emitted on each pointer move during a drag.
#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DragUpdateResult {
    /// Whether the drag threshold was just crossed on this move.
    pub just_started: bool,
    /// Whether the drag is currently active.
    pub dragging: bool,
    /// Whether any node position changed during this update.
    pub changed: bool,
    /// Incremental node position changes to emit.
    pub changes: Vec<NodeChange>,
    /// Current drag items (useful for drag callbacks).
    pub drag_items: Vec<NodeDragItem>,
    /// Any non-fatal diagnostics (e.g. error 005 / 015).
    pub diagnostics: Vec<Diagnostic>,
}

/// Returns `true` if any ancestor of `node` is currently selected.
#[must_use]
pub fn is_parent_selected(node: &Node, node_lookup: &IndexMap<String, InternalNode>) -> bool {
    let Some(parent_id) = node.parent_id.as_deref() else {
        return false;
    };
    let Some(parent) = node_lookup.get(parent_id) else {
        return false;
    };
    if parent.is_selected() {
        return true;
    }
    is_parent_selected(&parent.node, node_lookup)
}

/// Collects all [`NodeDragItem`] entries for a drag initiated on optional `node_id`.
#[must_use]
pub fn get_drag_items(
    node_lookup: &IndexMap<String, InternalNode>,
    nodes_draggable: bool,
    mouse_pos: XYPosition,
    node_id: Option<&str>,
    only_drag_node: bool,
) -> IndexMap<String, NodeDragItem> {
    let mut drag_items = IndexMap::new();

    for (id, node) in node_lookup {
        let is_dragged = if only_drag_node {
            Some(id.as_str()) == node_id
        } else {
            node.is_selected() || Some(id.as_str()) == node_id
        };
        let parent_sel = !only_drag_node && is_parent_selected(&node.node, node_lookup);
        let draggable = node.node.draggable.unwrap_or(nodes_draggable);

        if is_dragged && !parent_sel && draggable {
            let dims = crate::types::Dimensions {
                width: node.measured.width.unwrap_or(0.0),
                height: node.measured.height.unwrap_or(0.0),
            };
            drag_items.insert(
                id.clone(),
                NodeDragItem {
                    id: id.clone(),
                    position: node.node.position,
                    distance: XYPosition::new(
                        mouse_pos.x - node.internals.position_absolute.x,
                        mouse_pos.y - node.internals.position_absolute.y,
                    ),
                    extent: node.node.extent,
                    parent_id: node.node.parent_id.clone(),
                    origin: node.node.origin,
                    expand_parent: node.node.expand_parent,
                    position_absolute: node.internals.position_absolute,
                    measured: dims,
                    dragging: Some(true),
                },
            );
        }
    }

    drag_items
}

/// Calculates the shared snap offset from the first node in a multi-node drag.
#[must_use]
pub fn calculate_snap_offset(
    drag_items: &IndexMap<String, NodeDragItem>,
    snap_grid: SnapGrid,
    x: f64,
    y: f64,
) -> Option<XYPosition> {
    let ref_item = drag_items.values().next()?;
    let ref_pos = XYPosition::new(x - ref_item.distance.x, y - ref_item.distance.y);
    let snapped = snap_position(ref_pos, snap_grid);
    Some(XYPosition::new(
        snapped.x - ref_pos.x,
        snapped.y - ref_pos.y,
    ))
}

/// Shifts the global node extent for an item inside a multi-drag selection so the group moves rigidly.
#[must_use]
pub fn get_drag_item_extent(
    item: &NodeDragItem,
    nodes_box: Option<Box2D>,
    global_extent: Option<CoordinateExtent>,
) -> Option<CoordinateExtent> {
    let (Some(b), Some(ext)) = (nodes_box, global_extent) else {
        return global_extent;
    };
    if item.extent.is_some() {
        return global_extent;
    }
    Some([
        [
            item.position_absolute.x - b.x + ext[0][0],
            item.position_absolute.y - b.y + ext[0][1],
        ],
        [
            item.position_absolute.x + item.measured.width - b.x2 + ext[1][0],
            item.position_absolute.y + item.measured.height - b.y2 + ext[1][1],
        ],
    ])
}

/// Stateful drag engine tracking active node or multi-selection drag gestures.
#[derive(Debug, Default, Clone)]
pub struct DragEngine {
    drag_items: IndexMap<String, NodeDragItem>,
    node_id: Option<String>,
    initial_screen: XYPosition,
    initial_flow: XYPosition,
    last_flow: Option<XYPosition>,
    drag_started: bool,
    positions_changed: bool,
    active: bool,
}

impl DragEngine {
    /// Creates an idle drag engine.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Begins tracking a pointer-down on a node (or selection box when `node_id` is `None`).
    pub fn start(
        &mut self,
        pointer_screen: XYPosition,
        pointer_flow: XYPosition,
        node_id: Option<String>,
        multi_selection_active: bool,
        store: &FlowStore,
    ) -> DragUpdateResult {
        self.drag_items.clear();
        self.node_id = node_id;
        self.initial_screen = pointer_screen;
        self.initial_flow = pointer_flow;
        self.last_flow = Some(pointer_flow);
        self.drag_started = false;
        self.positions_changed = false;
        self.active = true;

        if store.options.node_drag_threshold == 0.0 {
            self.begin_drag(self.initial_flow, multi_selection_active, store);
            return DragUpdateResult {
                just_started: true,
                dragging: true,
                changed: false,
                changes: Vec::new(),
                drag_items: self.drag_items.values().cloned().collect(),
                diagnostics: Vec::new(),
            };
        }

        DragUpdateResult::default()
    }

    fn begin_drag(
        &mut self,
        pointer_flow: XYPosition,
        multi_selection_active: bool,
        store: &FlowStore,
    ) {
        self.drag_started = true;
        let is_unselected_node_drag = self.node_id.as_deref().is_some_and(|id| {
            !multi_selection_active
                && !store
                    .node_lookup
                    .get(id)
                    .is_some_and(InternalNode::is_selected)
        });
        self.drag_items = get_drag_items(
            &store.node_lookup,
            store.options.nodes_draggable,
            pointer_flow,
            self.node_id.as_deref(),
            is_unselected_node_drag,
        );
    }

    /// Updates an active drag gesture with the latest screen and flow pointer coordinates.
    pub fn update(
        &mut self,
        pointer_screen: XYPosition,
        pointer_flow: XYPosition,
        multi_selection_active: bool,
        store: &FlowStore,
    ) -> DragUpdateResult {
        if !self.active {
            return DragUpdateResult::default();
        }

        let mut just_started = false;
        if !self.drag_started {
            let dx = pointer_screen.x - self.initial_screen.x;
            let dy = pointer_screen.y - self.initial_screen.y;
            if dx.hypot(dy) <= store.options.node_drag_threshold {
                return DragUpdateResult::default();
            }
            self.begin_drag(self.initial_flow, multi_selection_active, store);
            just_started = true;
        }

        // Abort if all dragged nodes were removed mid-drag.
        if self
            .drag_items
            .keys()
            .all(|id| !store.node_lookup.contains_key(id))
            && !self.drag_items.is_empty()
        {
            self.active = false;
            return DragUpdateResult::default();
        }

        if self.last_flow == Some(pointer_flow) && !just_started {
            return DragUpdateResult {
                just_started,
                dragging: true,
                changed: false,
                changes: Vec::new(),
                drag_items: self.drag_items.values().cloned().collect(),
                diagnostics: Vec::new(),
            };
        }
        self.last_flow = Some(pointer_flow);

        let is_multi = self.drag_items.len() > 1;
        let nodes_box = if is_multi {
            let mut b = Box2D::empty();
            for item in self.drag_items.values() {
                b = get_bounds_of_boxes(
                    b,
                    rect_to_box(Rect::new(
                        item.position_absolute.x,
                        item.position_absolute.y,
                        item.measured.width,
                        item.measured.height,
                    )),
                );
            }
            Some(b)
        } else {
            None
        };

        let multi_snap_offset = if is_multi && store.options.snap_to_grid {
            calculate_snap_offset(
                &self.drag_items,
                store.options.snap_grid,
                pointer_flow.x,
                pointer_flow.y,
            )
        } else {
            None
        };

        let mut has_change = false;
        let mut diagnostics = Vec::new();
        let mut changes = Vec::new();

        for (id, item) in &mut self.drag_items {
            if !store.node_lookup.contains_key(id) {
                continue;
            }
            let mut next = XYPosition::new(
                pointer_flow.x - item.distance.x,
                pointer_flow.y - item.distance.y,
            );
            if store.options.snap_to_grid {
                next = match multi_snap_offset {
                    Some(offset) => {
                        XYPosition::new((next.x + offset.x).round(), (next.y + offset.y).round())
                    }
                    None => snap_position(next, store.options.snap_grid),
                };
            }

            let adjusted_extent =
                get_drag_item_extent(item, nodes_box, Some(store.options.node_extent));
            if let Some((pos, pos_abs, diag)) = calculate_node_position(
                id,
                next,
                &store.node_lookup,
                store.options.node_origin,
                adjusted_extent.or(Some(store.options.node_extent)),
            ) {
                if let Some(d) = diag {
                    diagnostics.push(d);
                }
                if item.position != pos {
                    has_change = true;
                    item.position = pos;
                    item.position_absolute = pos_abs;
                    changes.push(NodeChange::Position {
                        id: id.clone(),
                        position: Some(pos),
                        position_absolute: Some(pos_abs),
                        dragging: Some(true),
                    });
                }
            }
        }

        self.positions_changed |= has_change;

        DragUpdateResult {
            just_started,
            dragging: true,
            changed: has_change,
            changes,
            drag_items: self.drag_items.values().cloned().collect(),
            diagnostics,
        }
    }

    /// Clamps auto-pan movement so dragged nodes constrained by extents don't drift out of view.
    #[must_use]
    pub fn constrain_auto_pan(&self, movement: (f64, f64), store: &FlowStore) -> (f64, f64) {
        let (xm, ym) = movement;
        if xm == 0.0 && ym == 0.0 {
            return movement;
        }
        let is_multi = self.drag_items.len() > 1;
        let nodes_box = if is_multi {
            let mut b = Box2D::empty();
            for item in self.drag_items.values() {
                b = get_bounds_of_boxes(
                    b,
                    rect_to_box(Rect::new(
                        item.position_absolute.x,
                        item.position_absolute.y,
                        item.measured.width,
                        item.measured.height,
                    )),
                );
            }
            Some(b)
        } else {
            None
        };

        let mut can_pan_x = xm == 0.0;
        let mut can_pan_y = ym == 0.0;

        for (id, item) in &self.drag_items {
            if !store.node_lookup.contains_key(id) {
                continue;
            }
            let adjusted = get_drag_item_extent(item, nodes_box, Some(store.options.node_extent));
            let (Some(extent), _) = get_node_extent(
                item.extent,
                item.parent_id.as_deref(),
                item.expand_parent.unwrap_or(false),
                &store.node_lookup,
                adjusted,
            ) else {
                return movement;
            };
            can_pan_x |= if xm > 0.0 {
                item.position_absolute.x > extent[0][0]
            } else {
                item.position_absolute.x < extent[1][0] - item.measured.width
            };
            can_pan_y |= if ym > 0.0 {
                item.position_absolute.y > extent[0][1]
            } else {
                item.position_absolute.y < extent[1][1] - item.measured.height
            };
            if can_pan_x && can_pan_y {
                break;
            }
        }

        (
            if can_pan_x { xm } else { 0.0 },
            if can_pan_y { ym } else { 0.0 },
        )
    }

    /// Ends the active drag gesture, returning final `dragging: false` changes and dragged items.
    pub fn end(&mut self) -> (bool, Vec<NodeChange>, Vec<NodeDragItem>) {
        let was_dragging = self.drag_started;
        let changed = self.positions_changed;
        let items: Vec<NodeDragItem> = std::mem::take(&mut self.drag_items).into_values().collect();
        self.active = false;
        self.drag_started = false;
        self.positions_changed = false;
        self.last_flow = None;
        self.node_id = None;

        let changes = if was_dragging && changed {
            items
                .iter()
                .map(|item| NodeChange::Position {
                    id: item.id.clone(),
                    position: Some(item.position),
                    position_absolute: Some(item.position_absolute),
                    dragging: Some(false),
                })
                .collect()
        } else {
            Vec::new()
        };

        (was_dragging && changed, changes, items)
    }

    /// Returns whether a drag gesture has crossed its movement threshold.
    #[must_use]
    pub const fn is_dragging(&self) -> bool {
        self.drag_started
    }

    /// Returns the bounding box of currently dragged items (for multi-drag helpers).
    #[must_use]
    pub fn drag_bounds(&self) -> Option<Rect> {
        if self.drag_items.is_empty() {
            return None;
        }
        let mut b = Box2D::empty();
        for item in self.drag_items.values() {
            b = get_bounds_of_boxes(
                b,
                rect_to_box(Rect::new(
                    item.position_absolute.x,
                    item.position_absolute.y,
                    item.measured.width,
                    item.measured.height,
                )),
            );
        }
        Some(box_to_rect(b))
    }
}

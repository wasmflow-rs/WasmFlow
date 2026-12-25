//! Pure-Rust handle connection state machine mirroring `@xyflow/system`'s `xyhandle/`.

use crate::edges::get_handle_position;
use crate::geometry::{
    get_overlapping_area, internal_node_to_rect, point_to_renderer_point, renderer_point_to_point,
};
use crate::store::FlowStore;
use crate::types::{
    Connection, ConnectionMode, ConnectionState, HandleBounds, HandleType, InternalNode, Position,
    Rect, Transform, XYPosition,
};
use indexmap::IndexMap;

/// Extra search window added to `connection_radius` when looking for nearby nodes.
pub const ADDITIONAL_DISTANCE: f64 = 250.0;

/// Finds the closest handle within `connection_radius` of `position` in flow coordinates.
/// Prefers the opposite handle type when multiple handles sit at identical distance.
#[must_use]
pub fn get_closest_handle(
    position: XYPosition,
    connection_radius: f64,
    from_node_id: &str,
    from_type: HandleType,
    from_handle_id: Option<&str>,
    store: &FlowStore,
) -> Option<HandleBounds> {
    let search_dist = connection_radius + ADDITIONAL_DISTANCE;
    let search_rect = Rect::new(
        position.x - search_dist,
        position.y - search_dist,
        search_dist * 2.0,
        search_dist * 2.0,
    );

    let candidate_ids = store.spatial_grid.query_rect(&search_rect);
    let mut closest: Vec<HandleBounds> = Vec::new();
    let mut min_distance = f64::INFINITY;

    for node_id in candidate_ids {
        let Some(node) = store.node_lookup.get(&node_id) else {
            continue;
        };
        if node.is_hidden() || get_overlapping_area(search_rect, internal_node_to_rect(node)) <= 0.0
        {
            continue;
        }
        let Some(hb) = &node.internals.handle_bounds else {
            continue;
        };
        for handle in hb.source.iter().flatten().chain(hb.target.iter().flatten()) {
            if handle.node_id == from_node_id
                && handle.handle_type == from_type
                && handle.id.as_deref() == from_handle_id
            {
                continue;
            }
            let center = get_handle_position(node, Some(handle), handle.position, true);
            let dist = ((center.x - position.x).powi(2) + (center.y - position.y).powi(2)).sqrt();
            if dist > connection_radius {
                continue;
            }
            let mut abs_handle = handle.clone();
            abs_handle.x = center.x;
            abs_handle.y = center.y;

            if dist < min_distance {
                closest.clear();
                closest.push(abs_handle);
                min_distance = dist;
            } else if (dist - min_distance).abs() <= f64::EPSILON {
                closest.push(abs_handle);
            }
        }
    }

    if closest.is_empty() {
        return None;
    }
    if closest.len() > 1 {
        let opposite = match from_type {
            HandleType::Source => HandleType::Target,
            HandleType::Target => HandleType::Source,
        };
        return closest
            .iter()
            .find(|h| h.handle_type == opposite)
            .cloned()
            .or_else(|| closest.into_iter().next());
    }
    closest.into_iter().next()
}

/// Looks up a handle on `node_id` respecting `connection_mode`.
#[must_use]
pub fn get_handle(
    node_id: &str,
    handle_type: HandleType,
    handle_id: Option<&str>,
    node_lookup: &IndexMap<String, InternalNode>,
    connection_mode: ConnectionMode,
    with_absolute_position: bool,
) -> Option<HandleBounds> {
    let node = node_lookup.get(node_id)?;
    let hb = node.internals.handle_bounds.as_ref()?;
    let mut candidates: Vec<&HandleBounds> = Vec::new();
    match connection_mode {
        ConnectionMode::Strict => match handle_type {
            HandleType::Source => candidates.extend(hb.source.iter().flatten()),
            HandleType::Target => candidates.extend(hb.target.iter().flatten()),
        },
        ConnectionMode::Loose => {
            candidates.extend(hb.source.iter().flatten());
            candidates.extend(hb.target.iter().flatten());
        }
    }
    let found = match handle_id.filter(|id| !id.is_empty()) {
        Some(hid) => candidates
            .into_iter()
            .find(|h| h.id.as_deref() == Some(hid)),
        None => candidates.into_iter().next(),
    }?;
    let mut cloned = found.clone();
    if with_absolute_position {
        let pos = get_handle_position(node, Some(found), found.position, true);
        cloned.x = pos.x;
        cloned.y = pos.y;
    }
    Some(cloned)
}

/// Validates whether two handles may connect under `connection_mode`.
#[must_use]
pub fn validate_connection_pair(
    from_node_id: &str,
    from_handle_id: Option<&str>,
    from_type: HandleType,
    to_node_id: &str,
    to_handle_id: Option<&str>,
    to_type: HandleType,
    connection_mode: ConnectionMode,
) -> bool {
    match connection_mode {
        ConnectionMode::Strict => matches!(
            (from_type, to_type),
            (HandleType::Source, HandleType::Target) | (HandleType::Target, HandleType::Source)
        ),
        ConnectionMode::Loose => to_node_id != from_node_id || to_handle_id != from_handle_id,
    }
}

/// Stateful connection gesture engine.
#[derive(Debug, Default, Clone)]
pub struct ConnectionEngine {
    state: ConnectionState,
}

impl ConnectionEngine {
    /// Creates an idle connection engine.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Returns the current connection state.
    #[must_use]
    pub const fn state(&self) -> &ConnectionState {
        &self.state
    }

    /// Begins a connection gesture from the specified handle.
    pub fn start(
        &mut self,
        node_id: &str,
        handle_type: HandleType,
        handle_id: Option<&str>,
        pointer_screen: XYPosition,
        store: &FlowStore,
    ) -> Option<ConnectionState> {
        let from_handle = get_handle(
            node_id,
            handle_type,
            handle_id,
            &store.node_lookup,
            store.options.connection_mode,
            false,
        )?;
        let from_node = store.node_lookup.get(node_id)?.clone();
        let from = get_handle_position(&from_node, Some(&from_handle), Position::Left, true);
        let mut normalized_handle = from_handle;
        normalized_handle.handle_type = handle_type;
        let from_position = normalized_handle.position;

        self.state = ConnectionState {
            in_progress: true,
            is_valid: None,
            from: Some(from),
            from_handle: Some(normalized_handle),
            from_position: Some(from_position),
            from_node: Some(from_node),
            to: Some(pointer_screen),
            to_handle: None,
            to_position: Some(from_position.opposite()),
            to_node: None,
            pointer: Some(pointer_screen),
        };
        Some(self.state.clone())
    }

    /// Updates the in-progress connection using the current pointer and optional candidate handle.
    ///
    /// Returns `(connection_state, candidate_connection)`.
    pub fn update(
        &mut self,
        pointer_screen: XYPosition,
        transform: Transform,
        candidate_handle: Option<HandleBounds>,
        is_connectable: bool,
        custom_valid: Option<bool>,
        store: &FlowStore,
    ) -> (ConnectionState, Option<Connection>) {
        if !self.state.in_progress {
            return (self.state.clone(), None);
        }
        let Some(from_handle) = self.state.from_handle.clone() else {
            return (self.state.clone(), None);
        };

        let pointer_flow = point_to_renderer_point(pointer_screen, transform, false, [1.0, 1.0]);
        let resolved_candidate = candidate_handle.or_else(|| {
            get_closest_handle(
                pointer_flow,
                store.options.connection_radius,
                &from_handle.node_id,
                from_handle.handle_type,
                from_handle.id.as_deref(),
                store,
            )
        });

        let mut is_valid: Option<bool> = None;
        let mut connection: Option<Connection> = None;
        let mut to_handle_abs: Option<HandleBounds> = None;
        let mut to_node: Option<InternalNode> = None;

        if let Some(target_h) = &resolved_candidate {
            let is_target_origin = from_handle.handle_type == HandleType::Target;
            let conn = Connection {
                source: if is_target_origin {
                    target_h.node_id.clone()
                } else {
                    from_handle.node_id.clone()
                },
                source_handle: if is_target_origin {
                    target_h.id.clone()
                } else {
                    from_handle.id.clone()
                },
                target: if is_target_origin {
                    from_handle.node_id.clone()
                } else {
                    target_h.node_id.clone()
                },
                target_handle: if is_target_origin {
                    from_handle.id.clone()
                } else {
                    target_h.id.clone()
                },
            };
            let pair_ok = is_connectable
                && validate_connection_pair(
                    &from_handle.node_id,
                    from_handle.id.as_deref(),
                    from_handle.handle_type,
                    &target_h.node_id,
                    target_h.id.as_deref(),
                    target_h.handle_type,
                    store.options.connection_mode,
                );
            let final_ok = pair_ok && custom_valid.unwrap_or(true);
            is_valid = Some(final_ok);
            connection = Some(conn);
            to_handle_abs = get_handle(
                &target_h.node_id,
                target_h.handle_type,
                target_h.id.as_deref(),
                &store.node_lookup,
                store.options.connection_mode,
                true,
            )
            .or_else(|| Some(target_h.clone()));
            to_node = store.node_lookup.get(&target_h.node_id).cloned();
        }

        let from = store
            .node_lookup
            .get(&from_handle.node_id)
            .map(|n| get_handle_position(n, Some(&from_handle), Position::Left, true))
            .or(self.state.from);

        let to_screen = match (&to_handle_abs, is_valid) {
            (Some(th), Some(true)) => {
                renderer_point_to_point(XYPosition::new(th.x, th.y), transform)
            }
            _ => pointer_screen,
        };
        let to_position = match (&to_handle_abs, is_valid) {
            (Some(th), Some(true)) => Some(th.position),
            _ => Some(from_handle.position.opposite()),
        };

        self.state = ConnectionState {
            in_progress: true,
            is_valid,
            from,
            from_handle: Some(from_handle),
            from_position: self.state.from_position,
            from_node: self.state.from_node.clone(),
            to: Some(to_screen),
            to_handle: to_handle_abs,
            to_position,
            to_node,
            pointer: Some(pointer_screen),
        };

        (self.state.clone(), connection)
    }

    /// Finalizes the active connection, converting `to` to flow coordinates and resetting state to idle.
    pub fn end(&mut self, transform: Transform) -> ConnectionState {
        let mut final_state = std::mem::replace(&mut self.state, ConnectionState::idle());
        final_state.in_progress = false;
        if let Some(to_screen) = final_state.to {
            final_state.to = Some(point_to_renderer_point(
                to_screen,
                transform,
                false,
                [1.0, 1.0],
            ));
        }
        if final_state.to_handle.is_none() {
            final_state.to_position = None;
        }
        final_state
    }

    /// Cancels any active connection without producing a finalized state.
    pub fn cancel(&mut self) {
        self.state = ConnectionState::idle();
    }
}

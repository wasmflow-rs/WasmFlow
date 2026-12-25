//! Handle anchor position and edge endpoint resolution.

use crate::error::{error_messages, Diagnostic};
use crate::types::{
    ConnectionMode, EdgePosition, HandleBounds, HandleType, InternalNode, Position, XYPosition,
};

/// Computes the flow-space attachment point (or center) of a handle on `node`.
#[must_use]
pub fn get_handle_position(
    node: &InternalNode,
    handle: Option<&HandleBounds>,
    fallback_position: Position,
    center: bool,
) -> XYPosition {
    let x = handle.map_or(0.0, |h| h.x) + node.internals.position_absolute.x;
    let y = handle.map_or(0.0, |h| h.y) + node.internals.position_absolute.y;
    let (width, height) = handle.map_or_else(
        || {
            let dims = node.dimensions();
            (dims.width, dims.height)
        },
        |h| (h.width, h.height),
    );

    if center {
        return XYPosition::new(x + width / 2.0, y + height / 2.0);
    }

    match handle.map_or(fallback_position, |h| h.position) {
        Position::Top => XYPosition::new(x + width / 2.0, y),
        Position::Right => XYPosition::new(x + width, y + height / 2.0),
        Position::Bottom => XYPosition::new(x + width / 2.0, y + height),
        Position::Left => XYPosition::new(x, y + height / 2.0),
    }
}

fn find_handle<'a>(
    bounds: &'a [HandleBounds],
    handle_id: Option<&str>,
) -> Option<&'a HandleBounds> {
    match handle_id {
        None | Some("") => bounds.first(),
        Some(id) => bounds.iter().find(|h| h.id.as_deref() == Some(id)),
    }
}

/// Resolves the [`EdgePosition`] connecting `source_node` and `target_node`.
///
/// Returns `(Option<EdgePosition>, Option<Diagnostic>)`.
#[must_use]
pub fn get_edge_position(
    edge_id: &str,
    source_node: &InternalNode,
    source_handle_id: Option<&str>,
    target_node: &InternalNode,
    target_handle_id: Option<&str>,
    connection_mode: ConnectionMode,
) -> (Option<EdgePosition>, Option<Diagnostic>) {
    if !source_node.is_initialized_for_edge() || !target_node.is_initialized_for_edge() {
        return (None, None);
    }

    let empty: &[HandleBounds] = &[];
    let source_bounds = source_node
        .internals
        .handle_bounds
        .as_ref()
        .and_then(|hb| hb.source.as_deref())
        .unwrap_or(empty);
    let source_handle = find_handle(source_bounds, source_handle_id);

    let target_hb = target_node.internals.handle_bounds.as_ref();
    let target_handle = match connection_mode {
        ConnectionMode::Strict => find_handle(
            target_hb
                .and_then(|hb| hb.target.as_deref())
                .unwrap_or(empty),
            target_handle_id,
        ),
        ConnectionMode::Loose => {
            let mut combined = Vec::new();
            if let Some(targets) = target_hb.and_then(|hb| hb.target.as_deref()) {
                combined.extend(targets.iter());
            }
            if let Some(sources) = target_hb.and_then(|hb| hb.source.as_deref()) {
                combined.extend(sources.iter());
            }
            match target_handle_id {
                None | Some("") => combined.first().copied(),
                Some(id) => combined.into_iter().find(|h| h.id.as_deref() == Some(id)),
            }
        }
    };

    let (Some(sh), Some(th)) = (source_handle, target_handle) else {
        let missing = if source_handle.is_none() {
            HandleType::Source
        } else {
            HandleType::Target
        };
        return (
            None,
            Some(Diagnostic::new(
                "008",
                error_messages::error008(missing, edge_id, source_handle_id, target_handle_id),
            )),
        );
    };

    let source_position = sh.position;
    let target_position = th.position;
    let source = get_handle_position(source_node, Some(sh), Position::Bottom, false);
    let target = get_handle_position(target_node, Some(th), Position::Top, false);

    (
        Some(EdgePosition {
            source_x: source.x,
            source_y: source.y,
            target_x: target.x,
            target_y: target.y,
            source_position,
            target_position,
        }),
        None,
    )
}

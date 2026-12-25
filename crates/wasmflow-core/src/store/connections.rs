//! Indexed connection lookup for O(1) per-node and per-handle connection queries.

use crate::types::{Edge, HandleType, NodeConnection};
use indexmap::{IndexMap, IndexSet};
use rustc_hash::FxHashMap;

/// Maps `nodeId`, `nodeId-type`, and `nodeId-type-handleId` keys to active connections.
pub type ConnectionLookup = FxHashMap<String, IndexMap<String, NodeConnection>>;

/// Builds the lookup key matching upstream `getConnectionLookupKey`.
#[must_use]
pub fn get_connection_lookup_key(
    node_id: &str,
    handle_type: Option<HandleType>,
    handle_id: Option<&str>,
) -> String {
    let Some(ht) = handle_type else {
        return node_id.to_string();
    };
    let type_str = match ht {
        HandleType::Source => "source",
        HandleType::Target => "target",
    };
    match handle_id.filter(|h| !h.is_empty()) {
        Some(hid) => format!("{node_id}-{type_str}-{hid}"),
        None => format!("{node_id}-{type_str}"),
    }
}

/// Returns all connections matching `(node_id, handle_type, handle_id)`.
#[must_use]
pub fn get_connections_from_lookup(
    lookup: &ConnectionLookup,
    node_id: &str,
    handle_type: Option<HandleType>,
    handle_id: Option<&str>,
) -> Vec<NodeConnection> {
    let key = get_connection_lookup_key(node_id, handle_type, handle_id);
    lookup
        .get(&key)
        .map(|m| m.values().cloned().collect())
        .unwrap_or_default()
}

/// Compares two connection maps for exact key/value equality.
#[must_use]
pub fn are_connection_maps_equal(
    a: Option<&IndexMap<String, NodeConnection>>,
    b: Option<&IndexMap<String, NodeConnection>>,
) -> bool {
    match (a, b) {
        (None, None) => true,
        (Some(ma), Some(mb)) => {
            ma.len() == mb.len() && ma.iter().all(|(k, v)| mb.get(k) == Some(v))
        }
        _ => false,
    }
}

/// Compares two [`NodeConnection`] values matching upstream `isSameConnection` (treating `None` and `""` handles as equal).
#[must_use]
pub fn is_same_connection(a: &NodeConnection, b: Option<&NodeConnection>) -> bool {
    let Some(b) = b else {
        return false;
    };
    a.edge_id == b.edge_id
        && a.source == b.source
        && a.target == b.target
        && normalize_handle(a.source_handle.as_deref())
            == normalize_handle(b.source_handle.as_deref())
        && normalize_handle(a.target_handle.as_deref())
            == normalize_handle(b.target_handle.as_deref())
}

/// Invokes `cb` with all connections present in `a` that differ from or are absent in `b`.
pub fn handle_connection_change(
    a: &IndexMap<String, NodeConnection>,
    b: &IndexMap<String, NodeConnection>,
    mut cb: impl FnMut(&[NodeConnection]),
) {
    let diff: Vec<NodeConnection> = a
        .iter()
        .filter(|(k, conn)| !is_same_connection(conn, b.get(*k)))
        .map(|(_, conn)| conn.clone())
        .collect();
    if !diff.is_empty() {
        cb(&diff);
    }
}

fn normalize_handle(handle: Option<&str>) -> Option<&str> {
    handle.filter(|h| !h.is_empty())
}

/// Rebuilds `edge_lookup` and incrementally updates `connection_lookup`.
pub fn update_connection_lookup(
    connection_lookup: &mut ConnectionLookup,
    edge_lookup: &mut IndexMap<String, Edge>,
    edges: &[Edge],
) {
    let _ = update_connection_lookup_with_diff(connection_lookup, edge_lookup, edges);
}

/// Rebuilds `edge_lookup`, incrementally updates `connection_lookup`, and returns the set of updated edge IDs.
pub fn update_connection_lookup_with_diff(
    connection_lookup: &mut ConnectionLookup,
    edge_lookup: &mut IndexMap<String, Edge>,
    edges: &[Edge],
) -> IndexSet<String> {
    let prev = std::mem::take(edge_lookup);
    let mut updated_edges = IndexSet::new();
    let mut to_add: Vec<&Edge> = Vec::new();

    for edge in edges {
        if let Some(existing) = prev.get(&edge.id) {
            if existing == edge {
                edge_lookup.insert(edge.id.clone(), edge.clone());
                continue;
            }
            if existing.source != edge.source
                || existing.target != edge.target
                || normalize_handle(existing.source_handle.as_deref())
                    != normalize_handle(edge.source_handle.as_deref())
                || normalize_handle(existing.target_handle.as_deref())
                    != normalize_handle(edge.target_handle.as_deref())
            {
                sync_edge(connection_lookup, existing, false);
                to_add.push(edge);
            }
        } else {
            to_add.push(edge);
        }
        updated_edges.insert(edge.id.clone());
        edge_lookup.insert(edge.id.clone(), edge.clone());
    }

    for (id, old_edge) in &prev {
        if !edge_lookup.contains_key(id) {
            sync_edge(connection_lookup, old_edge, false);
            updated_edges.insert(id.clone());
        }
    }

    // Remove old connections before adding new ones that may reuse the same key.
    for edge in to_add {
        sync_edge(connection_lookup, edge, true);
    }

    updated_edges
}

fn sync_edge(lookup: &mut ConnectionLookup, edge: &Edge, add: bool) {
    let connection = NodeConnection {
        edge_id: edge.id.clone(),
        source: edge.source.clone(),
        target: edge.target.clone(),
        source_handle: edge.source_handle.clone(),
        target_handle: edge.target_handle.clone(),
    };
    let sh = edge.source_handle.as_deref().unwrap_or("null");
    let th = edge.target_handle.as_deref().unwrap_or("null");
    let source_key = format!("{}-{sh}--{}-{th}", edge.source, edge.target);
    let target_key = format!("{}-{th}--{}-{sh}", edge.target, edge.source);

    if add {
        insert_key(lookup, edge.source.clone(), &target_key, connection.clone());
        insert_key(
            lookup,
            get_connection_lookup_key(&edge.source, Some(HandleType::Source), None),
            &target_key,
            connection.clone(),
        );
        if let Some(hid) = edge.source_handle.as_deref().filter(|h| !h.is_empty()) {
            insert_key(
                lookup,
                get_connection_lookup_key(&edge.source, Some(HandleType::Source), Some(hid)),
                &target_key,
                connection.clone(),
            );
        }

        insert_key(lookup, edge.target.clone(), &source_key, connection.clone());
        insert_key(
            lookup,
            get_connection_lookup_key(&edge.target, Some(HandleType::Target), None),
            &source_key,
            connection.clone(),
        );
        if let Some(hid) = edge.target_handle.as_deref().filter(|h| !h.is_empty()) {
            insert_key(
                lookup,
                get_connection_lookup_key(&edge.target, Some(HandleType::Target), Some(hid)),
                &source_key,
                connection,
            );
        }
    } else {
        remove_key(lookup, &edge.source, &target_key);
        remove_key(
            lookup,
            &get_connection_lookup_key(&edge.source, Some(HandleType::Source), None),
            &target_key,
        );
        if let Some(hid) = edge.source_handle.as_deref().filter(|h| !h.is_empty()) {
            remove_key(
                lookup,
                &get_connection_lookup_key(&edge.source, Some(HandleType::Source), Some(hid)),
                &target_key,
            );
        }

        remove_key(lookup, &edge.target, &source_key);
        remove_key(
            lookup,
            &get_connection_lookup_key(&edge.target, Some(HandleType::Target), None),
            &source_key,
        );
        if let Some(hid) = edge.target_handle.as_deref().filter(|h| !h.is_empty()) {
            remove_key(
                lookup,
                &get_connection_lookup_key(&edge.target, Some(HandleType::Target), Some(hid)),
                &source_key,
            );
        }
    }
}

fn insert_key(
    lookup: &mut ConnectionLookup,
    key: String,
    conn_key: &str,
    connection: NodeConnection,
) {
    lookup
        .entry(key)
        .or_default()
        .insert(conn_key.to_string(), connection);
}

fn remove_key(lookup: &mut ConnectionLookup, key: &str, conn_key: &str) {
    let empty = if let Some(map) = lookup.get_mut(key) {
        map.shift_remove(conn_key);
        map.is_empty()
    } else {
        false
    };
    if empty {
        lookup.remove(key);
    }
}

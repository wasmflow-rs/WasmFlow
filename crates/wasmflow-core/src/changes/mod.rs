//! Changeset batching and pure reducers mirroring `@xyflow/system`'s `changes/`.

use crate::types::{Edge, EdgeChange, MeasuredDimensions, Node, NodeChange, SetAttributes};
use indexmap::IndexMap;
use rustc_hash::FxHashSet;
use serde_json::Value;

/// Batched queue of [`NodeChange`] items keyed by node ID.
#[derive(Debug, Default, Clone)]
pub struct NodeChangeset {
    change_map: IndexMap<String, Vec<NodeChange>>,
    add_changes: IndexMap<String, (Node, Option<usize>)>,
}

impl NodeChangeset {
    /// Creates an empty changeset.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Creates a changeset initialized with `changes`.
    #[must_use]
    pub fn from_changes(changes: impl IntoIterator<Item = NodeChange>) -> Self {
        let mut set = Self::new();
        for c in changes {
            set.add(c);
        }
        set
    }

    /// Queues a node change.
    pub fn add(&mut self, change: NodeChange) {
        if let NodeChange::Add { id, item, index } = change {
            self.add_changes.insert(id, (item, index));
        } else {
            self.change_map
                .entry(change.id().to_string())
                .or_default()
                .push(change);
        }
    }

    /// Returns all non-add changes queued for `node_id`.
    #[must_use]
    pub fn get_for_element(&self, node_id: &str) -> &[NodeChange] {
        self.change_map.get(node_id).map_or(&[], Vec::as_slice)
    }

    /// Removes all queued changes for `node_id`.
    pub fn remove_for_element(&mut self, node_id: &str) {
        self.change_map.shift_remove(node_id);
        self.add_changes.shift_remove(node_id);
    }

    /// Clears all queued changes.
    pub fn clear(&mut self) {
        self.change_map.clear();
        self.add_changes.clear();
    }

    /// Returns `true` when no changes are queued.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.change_map.is_empty() && self.add_changes.is_empty()
    }

    /// Flattens all queued changes into a `Vec`.
    #[must_use]
    pub fn to_vec(&self) -> Vec<NodeChange> {
        let mut out = Vec::new();
        for (id, (item, index)) in &self.add_changes {
            out.push(NodeChange::Add {
                id: id.clone(),
                item: item.clone(),
                index: *index,
            });
        }
        for changes in self.change_map.values() {
            out.extend(changes.iter().cloned());
        }
        out
    }

    /// Applies this changeset to `nodes` and returns the resulting list.
    #[must_use]
    pub fn apply_to(&self, nodes: &[Node]) -> Vec<Node> {
        let mut added_ids: FxHashSet<&str> = self.add_changes.keys().map(String::as_str).collect();
        let mut next = Vec::with_capacity(nodes.len() + added_ids.len());
        let mut indexed_inserts: Vec<(usize, Node)> = Vec::new();

        for node in nodes {
            let Some(changes) = self.change_map.get(&node.id) else {
                next.push(node.clone());
                added_ids.remove(node.id.as_str());
                continue;
            };

            if let Some(updated) = apply_changes_to_node(node, changes) {
                next.push(updated);
            }
            added_ids.remove(node.id.as_str());
        }

        for (id, (item, index)) in &self.add_changes {
            if !added_ids.remove(id.as_str()) {
                continue;
            }
            let updated = match self.change_map.get(id) {
                Some(changes) => apply_changes_to_node(item, changes),
                None => Some(item.clone()),
            };
            if let Some(node) = updated {
                if let Some(idx) = index {
                    indexed_inserts.push((*idx, node));
                } else {
                    next.push(node);
                }
            }
        }

        indexed_inserts.sort_by_key(|(idx, _)| *idx);
        for (idx, node) in indexed_inserts {
            let pos = idx.min(next.len());
            next.insert(pos, node);
        }

        next
    }
}

fn apply_changes_to_node(node: &Node, changes: &[NodeChange]) -> Option<Node> {
    let mut updated = node.clone();
    for change in changes {
        match change {
            NodeChange::Remove { .. } => return None,
            NodeChange::Replace { item, .. } => updated = item.clone(),
            NodeChange::Select { selected, .. } => updated.selected = Some(*selected),
            NodeChange::Position {
                position, dragging, ..
            } => {
                if let Some(pos) = position {
                    updated.position = *pos;
                }
                if let Some(d) = dragging {
                    updated.dragging = Some(*d);
                }
            }
            NodeChange::Dimensions {
                dimensions,
                resizing,
                set_attributes,
                ..
            } => {
                if let Some(dims) = dimensions {
                    updated.measured = Some(MeasuredDimensions {
                        width: Some(dims.width),
                        height: Some(dims.height),
                    });
                    match set_attributes {
                        Some(SetAttributes::All(true)) => {
                            updated.width = Some(dims.width);
                            updated.height = Some(dims.height);
                        }
                        Some(SetAttributes::Width) => {
                            updated.width = Some(dims.width);
                        }
                        Some(SetAttributes::Height) => {
                            updated.height = Some(dims.height);
                        }
                        _ => {}
                    }
                }
                if let Some(r) = resizing {
                    updated.resizing = Some(*r);
                }
            }
            NodeChange::Update { item, .. } => {
                if let (Ok(mut base), Value::Object(patch)) = (serde_json::to_value(&updated), item)
                {
                    if let Value::Object(ref mut map) = base {
                        for (k, v) in patch {
                            map.insert(k.clone(), v.clone());
                        }
                    }
                    if let Ok(merged) = serde_json::from_value(base) {
                        updated = merged;
                    }
                }
            }
            NodeChange::Data { data, replace, .. } => {
                if replace.unwrap_or(false) {
                    updated.data = data.clone();
                } else {
                    updated.data = merge_json_objects(&updated.data, data);
                }
            }
            NodeChange::Add { .. } => {}
        }
    }
    Some(updated)
}

/// Applies a slice of [`NodeChange`] events to `nodes`.
#[must_use]
pub fn apply_node_changes(nodes: &[Node], changes: &[NodeChange]) -> Vec<Node> {
    if changes.is_empty() {
        return nodes.to_vec();
    }
    NodeChangeset::from_changes(changes.iter().cloned()).apply_to(nodes)
}

/// Batched queue of [`EdgeChange`] items keyed by edge ID.
#[derive(Debug, Default, Clone)]
pub struct EdgeChangeset {
    change_map: IndexMap<String, Vec<EdgeChange>>,
    add_changes: IndexMap<String, (Edge, Option<usize>)>,
}

impl EdgeChangeset {
    /// Creates an empty edge changeset.
    #[must_use]
    pub fn new() -> Self {
        Self::default()
    }

    /// Creates an edge changeset initialized with `changes`.
    #[must_use]
    pub fn from_changes(changes: impl IntoIterator<Item = EdgeChange>) -> Self {
        let mut set = Self::new();
        for c in changes {
            set.add(c);
        }
        set
    }

    /// Queues an edge change.
    pub fn add(&mut self, change: EdgeChange) {
        if let EdgeChange::Add { id, item, index } = change {
            self.add_changes.insert(id, (item, index));
        } else {
            self.change_map
                .entry(change.id().to_string())
                .or_default()
                .push(change);
        }
    }

    /// Returns all non-add changes queued for `edge_id`.
    #[must_use]
    pub fn get_for_element(&self, edge_id: &str) -> &[EdgeChange] {
        self.change_map.get(edge_id).map_or(&[], Vec::as_slice)
    }

    /// Removes all queued changes for `edge_id`.
    pub fn remove_for_element(&mut self, edge_id: &str) {
        self.change_map.shift_remove(edge_id);
        self.add_changes.shift_remove(edge_id);
    }

    /// Clears all queued changes.
    pub fn clear(&mut self) {
        self.change_map.clear();
        self.add_changes.clear();
    }

    /// Returns `true` when no changes are queued.
    #[must_use]
    pub fn is_empty(&self) -> bool {
        self.change_map.is_empty() && self.add_changes.is_empty()
    }

    /// Flattens all queued changes into a `Vec`.
    #[must_use]
    pub fn to_vec(&self) -> Vec<EdgeChange> {
        let mut out = Vec::new();
        for (id, (item, index)) in &self.add_changes {
            out.push(EdgeChange::Add {
                id: id.clone(),
                item: item.clone(),
                index: *index,
            });
        }
        for changes in self.change_map.values() {
            out.extend(changes.iter().cloned());
        }
        out
    }

    /// Applies this changeset to `edges` and returns the resulting list.
    #[must_use]
    pub fn apply_to(&self, edges: &[Edge]) -> Vec<Edge> {
        let mut added_ids: FxHashSet<&str> = self.add_changes.keys().map(String::as_str).collect();
        let mut next = Vec::with_capacity(edges.len() + added_ids.len());
        let mut indexed_inserts: Vec<(usize, Edge)> = Vec::new();

        for edge in edges {
            let Some(changes) = self.change_map.get(&edge.id) else {
                next.push(edge.clone());
                added_ids.remove(edge.id.as_str());
                continue;
            };

            if let Some(updated) = apply_changes_to_edge(edge, changes) {
                next.push(updated);
            }
            added_ids.remove(edge.id.as_str());
        }

        for (id, (item, index)) in &self.add_changes {
            if !added_ids.remove(id.as_str()) {
                continue;
            }
            let updated = match self.change_map.get(id) {
                Some(changes) => apply_changes_to_edge(item, changes),
                None => Some(item.clone()),
            };
            if let Some(edge) = updated {
                if let Some(idx) = index {
                    indexed_inserts.push((*idx, edge));
                } else {
                    next.push(edge);
                }
            }
        }

        indexed_inserts.sort_by_key(|(idx, _)| *idx);
        for (idx, edge) in indexed_inserts {
            let pos = idx.min(next.len());
            next.insert(pos, edge);
        }

        next
    }
}

fn apply_changes_to_edge(edge: &Edge, changes: &[EdgeChange]) -> Option<Edge> {
    let mut updated = edge.clone();
    for change in changes {
        match change {
            EdgeChange::Remove { .. } => return None,
            EdgeChange::Replace { item, .. } => updated = item.clone(),
            EdgeChange::Select { selected, .. } => updated.selected = Some(*selected),
            EdgeChange::Update { item, .. } => {
                if let (Ok(mut base), Value::Object(patch)) = (serde_json::to_value(&updated), item)
                {
                    if let Value::Object(ref mut map) = base {
                        for (k, v) in patch {
                            map.insert(k.clone(), v.clone());
                        }
                    }
                    if let Ok(merged) = serde_json::from_value(base) {
                        updated = merged;
                    }
                }
            }
            EdgeChange::Data { data, replace, .. } => {
                if replace.unwrap_or(false) {
                    updated.data = Some(data.clone());
                } else {
                    let base = updated
                        .data
                        .unwrap_or_else(|| Value::Object(serde_json::Map::new()));
                    updated.data = Some(merge_json_objects(&base, data));
                }
            }
            EdgeChange::Add { .. } => {}
        }
    }
    Some(updated)
}

/// Applies a slice of [`EdgeChange`] events to `edges`.
#[must_use]
pub fn apply_edge_changes(edges: &[Edge], changes: &[EdgeChange]) -> Vec<Edge> {
    if changes.is_empty() {
        return edges.to_vec();
    }
    EdgeChangeset::from_changes(changes.iter().cloned()).apply_to(edges)
}

fn merge_json_objects(base: &Value, patch: &Value) -> Value {
    match (base, patch) {
        (Value::Object(base_map), Value::Object(patch_map)) => {
            let mut merged = base_map.clone();
            for (k, v) in patch_map {
                merged.insert(k.clone(), v.clone());
            }
            Value::Object(merged)
        }
        _ => patch.clone(),
    }
}

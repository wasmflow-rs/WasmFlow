use indexmap::IndexMap;
use serde_json::json;
use wasmflow_core::*;

fn edge(id: &str, target: &str) -> Edge {
    Edge {
        id: id.to_string(),
        source: "a".to_string(),
        source_handle: Some("out".to_string()),
        target: target.to_string(),
        target_handle: Some("in".to_string()),
        ..Edge::default()
    }
}

fn create_lookup(edges: &[Edge]) -> (ConnectionLookup, IndexMap<String, Edge>) {
    let mut connections = ConnectionLookup::default();
    let mut edges_by_id = IndexMap::new();
    update_connection_lookup(&mut connections, &mut edges_by_id, edges);
    (connections, edges_by_id)
}

#[test]
fn connection_lookup_updates_node_type_and_handle_snapshots() {
    let first = edge("ab", "b");
    let second = edge("ac", "c");
    let (mut connections, mut edges_by_id) = create_lookup(std::slice::from_ref(&first));
    let keys = ["a", "a-source", "a-source-out"];
    let previous: Vec<_> = keys.iter().map(|k| connections.get(*k).cloned()).collect();
    let unchanged = connections.get("b").cloned();

    update_connection_lookup(&mut connections, &mut edges_by_id, &[first, second.clone()]);
    for (idx, key) in keys.iter().enumerate() {
        assert_eq!(previous[idx].as_ref().map(IndexMap::len), Some(1));
        assert_eq!(connections.get(*key).map(IndexMap::len), Some(2));
        assert!(!are_connection_maps_equal(
            previous[idx].as_ref(),
            connections.get(*key)
        ));
    }
    assert_eq!(connections.get("b"), unchanged.as_ref());

    update_connection_lookup(&mut connections, &mut edges_by_id, &[second]);
    assert_eq!(connections.get("a").map(IndexMap::len), Some(1));

    update_connection_lookup(&mut connections, &mut edges_by_id, &[]);
    assert!(connections.is_empty());
}

#[test]
fn connection_lookup_keeps_connection_maps_for_data_style_and_selection_changes() {
    let first = edge("ab", "b");
    let (mut connections, mut edges_by_id) = create_lookup(std::slice::from_ref(&first));
    let previous = connections.clone();
    let mut updated = first;
    updated.selected = Some(true);
    updated.data = Some(json!({ "label": "updated" }));

    let diff = update_connection_lookup_with_diff(
        &mut connections,
        &mut edges_by_id,
        std::slice::from_ref(&updated),
    );
    assert_eq!(diff.len(), 1);
    assert!(diff.contains("ab"));
    for (k, snap) in &previous {
        assert!(are_connection_maps_equal(Some(snap), connections.get(k)));
    }
    assert_eq!(edges_by_id.get("ab"), Some(&updated));
}

#[test]
fn connection_lookup_reports_replacement_edge_with_same_endpoints() {
    let (mut connections, mut edges_by_id) = create_lookup(&[edge("old", "b")]);
    let previous = connections["a"].clone();
    update_connection_lookup(&mut connections, &mut edges_by_id, &[edge("new", "b")]);
    let next = &connections["a"];

    assert_eq!(
        next.values()
            .map(|c| c.edge_id.as_str())
            .collect::<Vec<_>>(),
        vec!["new"]
    );
    assert!(!are_connection_maps_equal(Some(&previous), Some(next)));

    let mut connected = Vec::new();
    let mut disconnected = Vec::new();
    handle_connection_change(next, &previous, |d| connected.extend_from_slice(d));
    handle_connection_change(&previous, next, |d| disconnected.extend_from_slice(d));
    assert_eq!(connected[0].edge_id, "new");
    assert_eq!(disconnected[0].edge_id, "old");
}

#[test]
fn connection_lookup_detects_edge_reversing_direction() {
    let original = edge("ab", "b");
    let (mut connections, mut edges_by_id) = create_lookup(std::slice::from_ref(&original));
    let previous = connections["a"].clone();

    let mut reversed = original;
    reversed.source = "b".to_string();
    reversed.source_handle = Some("in".to_string());
    reversed.target = "a".to_string();
    reversed.target_handle = Some("out".to_string());
    update_connection_lookup(&mut connections, &mut edges_by_id, &[reversed]);
    let next = &connections["a"];

    assert_eq!(
        next.keys().collect::<Vec<_>>(),
        previous.keys().collect::<Vec<_>>()
    );
    assert!(!are_connection_maps_equal(Some(&previous), Some(next)));

    let mut connected = Vec::new();
    let mut disconnected = Vec::new();
    handle_connection_change(next, &previous, |d| connected.extend_from_slice(d));
    handle_connection_change(&previous, next, |d| disconnected.extend_from_slice(d));
    assert_eq!(connected[0].source, "b");
    assert_eq!(connected[0].target, "a");
    assert_eq!(disconnected[0].source, "a");
    assert_eq!(disconnected[0].target, "b");
}

#[test]
fn connection_lookup_swaps_edge_endpoints_cleanly() {
    let (mut connections, mut edges_by_id) =
        create_lookup(&[edge("first", "b"), edge("second", "c")]);
    update_connection_lookup(
        &mut connections,
        &mut edges_by_id,
        &[edge("first", "c"), edge("second", "b")],
    );

    let a_entries: Vec<(&str, &str)> = connections["a"]
        .values()
        .map(|c| (c.edge_id.as_str(), c.target.as_str()))
        .collect();
    assert_eq!(a_entries, vec![("first", "c"), ("second", "b")]);
    assert_eq!(
        connections["b"].values().next().map(|c| c.edge_id.as_str()),
        Some("second")
    );
    assert_eq!(
        connections["c"].values().next().map(|c| c.edge_id.as_str()),
        Some("first")
    );
}

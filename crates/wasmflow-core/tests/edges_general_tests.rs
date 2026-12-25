use wasmflow_core::*;

fn base_edges() -> Vec<Edge> {
    vec![
        Edge {
            id: "e1-2".to_string(),
            source: "1".to_string(),
            target: "2".to_string(),
            animated: Some(true),
            ..Edge::default()
        },
        Edge {
            id: "e1-3".to_string(),
            source: "1".to_string(),
            target: "3".to_string(),
            ..Edge::default()
        },
        Edge {
            id: "e2-3".to_string(),
            source: "2".to_string(),
            target: "3".to_string(),
            ..Edge::default()
        },
    ]
}

#[test]
fn add_edge_adds_a_new_edge() {
    let edges = base_edges();
    let new_edge = Edge {
        id: "new-edge-1-4".to_string(),
        source: "1".to_string(),
        target: "4".to_string(),
        ..Edge::default()
    };

    let (next, diag, changed) = add_edge_checked(new_edge.clone(), &edges);
    assert!(diag.is_none());
    assert!(changed);
    assert_eq!(next.len(), edges.len() + 1);
    assert_eq!(next[3], new_edge);
}

#[test]
fn add_edge_does_not_add_for_existing_connection() {
    let edges = base_edges();
    let dup = Edge {
        id: "new-edge-2-3".to_string(),
        source: "2".to_string(),
        target: "3".to_string(),
        ..Edge::default()
    };

    let (next, diag, changed) = add_edge_checked(dup, &edges);
    assert!(diag.is_none());
    assert!(!changed);
    assert_eq!(next, edges);
}

#[test]
fn add_edge_reports_error_006_when_source_or_target_missing() {
    let edges = base_edges();
    let invalid = Edge {
        id: "invalid".to_string(),
        source: String::new(),
        target: "3".to_string(),
        ..Edge::default()
    };

    let (next, diag, changed) = add_edge_checked(invalid, &edges);
    assert!(!changed);
    assert_eq!(next, edges);
    let d = diag.expect("diagnostic 006");
    assert_eq!(d.id, "006");
    assert_eq!(
        d.message,
        "Can't create edge. An edge needs a source and a target."
    );
}

#[test]
fn reconnect_edge_supports_custom_edge_id_and_preserves_old_id_when_disabled() {
    let edges = base_edges();
    let conn = Connection {
        source: "2".to_string(),
        target: "4".to_string(),
        source_handle: None,
        target_handle: None,
    };

    let (with_custom, diag, changed) =
        reconnect_edge_checked(&edges[0], &conn, &edges, true, Some("custom-id"));
    assert!(diag.is_none());
    assert!(changed);
    assert!(with_custom.iter().any(|e| e.id == "custom-id"));

    let (keep_id, diag2, changed2) =
        reconnect_edge_checked(&edges[0], &conn, &edges, false, Some("ignored"));
    assert!(diag2.is_none());
    assert!(changed2);
    assert!(keep_id.iter().any(|e| e.id == "e1-2" && e.target == "4"));
}

#[test]
fn reconnect_edge_reports_error_007_when_old_edge_missing() {
    let edges = base_edges();
    let missing = Edge {
        id: "does-not-exist".to_string(),
        source: "1".to_string(),
        target: "2".to_string(),
        ..Edge::default()
    };
    let conn = Connection {
        source: "1".to_string(),
        target: "4".to_string(),
        source_handle: None,
        target_handle: None,
    };
    let (next, diag, changed) = reconnect_edge_checked(&missing, &conn, &edges, true, None);
    assert!(!changed);
    assert_eq!(next, edges);
    let d = diag.expect("diagnostic 007");
    assert_eq!(d.id, "007");
    assert_eq!(
        d.message,
        "The old edge with id=does-not-exist does not exist."
    );
}

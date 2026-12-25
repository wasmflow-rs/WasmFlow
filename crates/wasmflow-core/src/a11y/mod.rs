//! Default accessibility (ARIA) configuration matching `@xyflow/system`.

use serde::{Deserialize, Serialize};

/// Configurable accessibility labels and live-region announcement templates.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct AriaLabelConfig {
    /// Default description for selectable/movable nodes.
    #[serde(rename = "node.a11yDescription.default")]
    pub node_default: String,
    /// Description for nodes when keyboard interaction is disabled.
    #[serde(rename = "node.a11yDescription.keyboardDisabled")]
    pub node_keyboard_disabled: String,
    /// Default description for edges.
    #[serde(rename = "edge.a11yDescription.default")]
    pub edge_default: String,
    /// Label for the Controls panel.
    #[serde(rename = "controls.ariaLabel")]
    pub controls_aria_label: String,
    /// Label for the zoom-in button.
    #[serde(rename = "controls.zoomIn.ariaLabel")]
    pub controls_zoom_in: String,
    /// Label for the zoom-out button.
    #[serde(rename = "controls.zoomOut.ariaLabel")]
    pub controls_zoom_out: String,
    /// Label for the fit-view button.
    #[serde(rename = "controls.fitView.ariaLabel")]
    pub controls_fit_view: String,
    /// Label for the toggle-interactivity button.
    #[serde(rename = "controls.interactive.ariaLabel")]
    pub controls_interactive: String,
    /// Label for the MiniMap SVG.
    #[serde(rename = "minimap.ariaLabel")]
    pub minimap_aria_label: String,
    /// Label for a Handle element.
    #[serde(rename = "handle.ariaLabel")]
    pub handle_aria_label: String,
}

impl Default for AriaLabelConfig {
    fn default() -> Self {
        Self {
            node_default: "Press enter or space to select a node. You can then use the arrow keys to move the node around. Press delete to remove it and escape to cancel.".to_string(),
            node_keyboard_disabled: "Press enter or space to select a node. Press delete to remove it and escape to cancel.".to_string(),
            edge_default: "Press enter or space to select an edge. You can then press delete to remove it or escape to cancel.".to_string(),
            controls_aria_label: "Control Panel".to_string(),
            controls_zoom_in: "Zoom In".to_string(),
            controls_zoom_out: "Zoom Out".to_string(),
            controls_fit_view: "Fit View".to_string(),
            controls_interactive: "Toggle Interactivity".to_string(),
            minimap_aria_label: "Mini Map".to_string(),
            handle_aria_label: "Handle".to_string(),
        }
    }
}

/// Formats the ARIA live-region announcement when a selected node is moved via keyboard.
#[must_use]
pub fn format_node_moved_message(direction: &str, x: f64, y: f64) -> String {
    format!("Moved selected node {direction}. New position, x: {x}, y: {y}")
}

/// Default keyboard selection keys matching upstream `elementSelectionKeys`.
pub const ELEMENT_SELECTION_KEYS: &[&str] = &["Enter", " ", "Escape"];

//! Viewport interaction modes, selection modes, color mode, and resizer types.

use serde::{Deserialize, Serialize};

/// Axis constraint for wheel-based viewport panning.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum PanOnScrollMode {
    /// Scroll freely along both axes.
    #[default]
    Free,
    /// Restrict panning to the vertical axis.
    Vertical,
    /// Restrict panning to the horizontal axis.
    Horizontal,
}

/// Box selection intersection rule.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum SelectionMode {
    /// Select nodes that partially overlap the marquee rectangle.
    #[default]
    Partial,
    /// Select only nodes completely contained inside the marquee rectangle.
    Full,
}

/// Active marquee box selection rectangle in pane coordinates.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SelectionRect {
    /// Left edge X coordinate.
    pub x: f64,
    /// Top edge Y coordinate.
    pub y: f64,
    /// Rectangle width.
    pub width: f64,
    /// Rectangle height.
    pub height: f64,
    /// Initial pointer X where selection began.
    pub start_x: f64,
    /// Initial pointer Y where selection began.
    pub start_y: f64,
}

/// Color theme mode for the flow container.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ColorMode {
    /// Light theme.
    Light,
    /// Dark theme.
    Dark,
    /// Follow OS/browser preference.
    #[default]
    System,
}

/// Viewport interpolation curve used during animated camera transitions.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ViewportInterpolate {
    /// van Wijk & Nuij smooth zoom-and-pan curve.
    #[default]
    Smooth,
    /// Direct linear interpolation of `(x, y, zoom)`.
    Linear,
}

/// Anchor position of a `NodeResizeControl` handle or line.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum ControlPosition {
    /// Top edge.
    Top,
    /// Right edge.
    Right,
    /// Bottom edge.
    Bottom,
    /// Left edge.
    Left,
    /// Top-left corner.
    TopLeft,
    /// Top-right corner.
    TopRight,
    /// Bottom-left corner.
    BottomLeft,
    /// Bottom-right corner.
    #[default]
    BottomRight,
}

/// Visual shape of a resize control.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ResizeControlVariant {
    /// Corner/edge square grab handle.
    #[default]
    Handle,
    /// Full-length edge line grab bar.
    Line,
}

/// Optional single-axis lock for resizing.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ResizeControlDirection {
    /// Resize width only.
    Horizontal,
    /// Resize height only.
    Vertical,
}

/// Minimum and maximum resize dimensions.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResizeBoundaries {
    /// Minimum width.
    pub min_width: f64,
    /// Maximum width.
    pub max_width: f64,
    /// Minimum height.
    pub min_height: f64,
    /// Maximum height.
    pub max_height: f64,
}

impl Default for ResizeBoundaries {
    fn default() -> Self {
        Self {
            min_width: 10.0,
            max_width: f64::MAX,
            min_height: 10.0,
            max_height: f64::MAX,
        }
    }
}

/// Position and size emitted by resize callbacks.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct ResizeParams {
    /// Relative X position.
    pub x: f64,
    /// Relative Y position.
    pub y: f64,
    /// Node width.
    pub width: f64,
    /// Node height.
    pub height: f64,
}

/// Resize callback payload augmented with per-axis direction vector `[dx, dy]`.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct ResizeParamsWithDirection {
    /// Relative X position.
    pub x: f64,
    /// Relative Y position.
    pub y: f64,
    /// Node width.
    pub width: f64,
    /// Node height.
    pub height: f64,
    /// Resize direction sign per axis (`-1`, `0`, or `1`).
    pub direction: [i32; 2],
}

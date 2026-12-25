//! Geometric primitives, alignment enums, extents, and padding specifications.

use serde::{Deserialize, Serialize};

/// 2D point or offset in flow or screen coordinates.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct XYPosition {
    /// Horizontal coordinate.
    pub x: f64,
    /// Vertical coordinate.
    pub y: f64,
}

impl XYPosition {
    /// Constructs a new position.
    #[must_use]
    pub const fn new(x: f64, y: f64) -> Self {
        Self { x, y }
    }
}

/// 3D position extending [`XYPosition`] with a z-index value.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct XYZPosition {
    /// Horizontal coordinate.
    pub x: f64,
    /// Vertical coordinate.
    pub y: f64,
    /// Stacking order.
    pub z: f64,
}

/// Width and height pair.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct Dimensions {
    /// Width in pixels.
    pub width: f64,
    /// Height in pixels.
    pub height: f64,
}

impl Dimensions {
    /// Constructs new dimensions.
    #[must_use]
    pub const fn new(width: f64, height: f64) -> Self {
        Self { width, height }
    }
}

/// Optional measured node dimensions.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct MeasuredDimensions {
    /// Measured width in pixels, if available.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    /// Measured height in pixels, if available.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
}

/// Axis-aligned rectangle defined by top-left origin and size.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct Rect {
    /// Left edge X coordinate.
    pub x: f64,
    /// Top edge Y coordinate.
    pub y: f64,
    /// Rectangle width.
    pub width: f64,
    /// Rectangle height.
    pub height: f64,
}

impl Rect {
    /// Constructs a new rectangle.
    #[must_use]
    pub const fn new(x: f64, y: f64, width: f64, height: f64) -> Self {
        Self {
            x,
            y,
            width,
            height,
        }
    }
}

/// Axis-aligned bounding box defined by minimum and maximum corners.
#[derive(Debug, Clone, Copy, PartialEq, Default, Serialize, Deserialize)]
pub struct Box2D {
    /// Left edge X coordinate.
    pub x: f64,
    /// Top edge Y coordinate.
    pub y: f64,
    /// Right edge X coordinate.
    pub x2: f64,
    /// Bottom edge Y coordinate.
    pub y2: f64,
}

impl Box2D {
    /// Returns an empty inverted box suitable for union folding.
    #[must_use]
    pub const fn empty() -> Self {
        Self {
            x: f64::INFINITY,
            y: f64::INFINITY,
            x2: f64::NEG_INFINITY,
            y2: f64::NEG_INFINITY,
        }
    }
}

/// Affine viewport transform `[tx, ty, scale]`.
pub type Transform = [f64; 3];

/// Two-corner coordinate extent `[[min_x, min_y], [max_x, max_y]]`.
pub type CoordinateExtent = [[f64; 2]; 2];

/// Unbounded coordinate extent matching upstream `infiniteExtent`.
pub const INFINITE_EXTENT: CoordinateExtent = [
    [f64::NEG_INFINITY, f64::NEG_INFINITY],
    [f64::INFINITY, f64::INFINITY],
];

/// Snap-to-grid cell interval `[snap_x, snap_y]`.
pub type SnapGrid = [f64; 2];

/// Normalized node anchor origin `[origin_x, origin_y]` in `[0, 1]`.
pub type NodeOrigin = [f64; 2];

/// Default padding used by `fitView` and `fitBounds`.
pub const DEFAULT_FIT_VIEW_PADDING: &str = "5%";

/// Side of a node or handle.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Position {
    /// Left side.
    Left,
    /// Top side.
    Top,
    /// Right side.
    Right,
    /// Bottom side.
    #[default]
    Bottom,
}

impl Position {
    /// Returns the opposite side.
    #[must_use]
    pub const fn opposite(self) -> Self {
        match self {
            Self::Left => Self::Right,
            Self::Right => Self::Left,
            Self::Top => Self::Bottom,
            Self::Bottom => Self::Top,
        }
    }

    /// Returns the unit outward normal `(dx, dy)` for this handle side.
    #[must_use]
    pub const fn direction(self) -> (f64, f64) {
        match self {
            Self::Left => (-1.0, 0.0),
            Self::Right => (1.0, 0.0),
            Self::Top => (0.0, -1.0),
            Self::Bottom => (0.0, 1.0),
        }
    }
}

/// Alignment for `NodeToolbar` along the node's edge.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Align {
    /// Align to the start edge.
    Start,
    /// Center relative to the node.
    #[default]
    Center,
    /// Align to the end edge.
    End,
}

/// Horizontal alignment for `EdgeToolbar`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum EdgeToolbarAlignX {
    /// Align left edge to anchor X.
    Left,
    /// Center horizontally on anchor X.
    #[default]
    Center,
    /// Align right edge to anchor X.
    Right,
}

/// Vertical alignment for `EdgeToolbar`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum EdgeToolbarAlignY {
    /// Align top edge to anchor Y.
    Top,
    /// Center vertically on anchor Y.
    #[default]
    Center,
    /// Align bottom edge to anchor Y.
    Bottom,
}

/// Viewport corner or edge placement for `Panel`, `Controls`, and `MiniMap`.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Default, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum PanelPosition {
    /// Top-left corner.
    #[default]
    TopLeft,
    /// Top-center edge.
    TopCenter,
    /// Top-right corner.
    TopRight,
    /// Bottom-left corner.
    BottomLeft,
    /// Bottom-center edge.
    BottomCenter,
    /// Bottom-right corner.
    BottomRight,
    /// Center-left edge.
    CenterLeft,
    /// Center-right edge.
    CenterRight,
}

/// Camera viewport state in screen pixels and zoom factor.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
pub struct Viewport {
    /// Horizontal pan offset in pixels.
    pub x: f64,
    /// Vertical pan offset in pixels.
    pub y: f64,
    /// Zoom scale factor.
    pub zoom: f64,
}

impl Default for Viewport {
    fn default() -> Self {
        Self {
            x: 0.0,
            y: 0.0,
            zoom: 1.0,
        }
    }
}

impl Viewport {
    /// Converts this viewport to a [`Transform`] tuple `[x, y, zoom]`.
    #[must_use]
    pub const fn to_transform(self) -> Transform {
        [self.x, self.y, self.zoom]
    }

    /// Creates a viewport from a [`Transform`] tuple `[x, y, zoom]`.
    #[must_use]
    pub const fn from_transform(t: Transform) -> Self {
        Self {
            x: t[0],
            y: t[1],
            zoom: t[2],
        }
    }
}

/// A single padding value in pixels or percentage of viewport size.
#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum PaddingValue {
    /// Absolute pixel value (floored).
    Px(f64),
    /// String value ending in `"px"` or `"%"`.
    PercentOrPx(f64),
}

/// Flexible padding value mirroring upstream `PaddingWithUnit`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum PaddingWithUnit {
    /// Numeric pixel padding.
    Number(f64),
    /// CSS unit string (`"20px"` or `"10%"`).
    Unit(String),
}

/// Symmetric or per-side padding specification for `fitView` and `fitBounds`.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(untagged)]
pub enum Padding {
    /// Uniform padding applied to all four sides.
    Uniform(PaddingWithUnit),
    /// Per-side padding with optional `x` and `y` shorthands.
    Sides {
        /// Top padding.
        #[serde(skip_serializing_if = "Option::is_none")]
        top: Option<PaddingWithUnit>,
        /// Right padding.
        #[serde(skip_serializing_if = "Option::is_none")]
        right: Option<PaddingWithUnit>,
        /// Bottom padding.
        #[serde(skip_serializing_if = "Option::is_none")]
        bottom: Option<PaddingWithUnit>,
        /// Left padding.
        #[serde(skip_serializing_if = "Option::is_none")]
        left: Option<PaddingWithUnit>,
        /// Horizontal shorthand for `left` and `right`.
        #[serde(skip_serializing_if = "Option::is_none")]
        x: Option<PaddingWithUnit>,
        /// Vertical shorthand for `top` and `bottom`.
        #[serde(skip_serializing_if = "Option::is_none")]
        y: Option<PaddingWithUnit>,
    },
}

impl Default for Padding {
    fn default() -> Self {
        Self::Uniform(PaddingWithUnit::Unit(DEFAULT_FIT_VIEW_PADDING.to_string()))
    }
}

/// Resolved integer-pixel paddings returned by `parse_paddings`.
#[derive(Debug, Clone, Copy, PartialEq, Default)]
pub struct ResolvedPadding {
    /// Top padding in pixels.
    pub top: f64,
    /// Right padding in pixels.
    pub right: f64,
    /// Bottom padding in pixels.
    pub bottom: f64,
    /// Left padding in pixels.
    pub left: f64,
    /// Combined horizontal padding (`left + right`).
    pub x: f64,
    /// Combined vertical padding (`top + bottom`).
    pub y: f64,
}

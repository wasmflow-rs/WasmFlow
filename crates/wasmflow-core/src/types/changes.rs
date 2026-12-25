//! Change event descriptors mirroring `@xyflow/system`'s `changes/types.ts`.

use crate::types::edge::Edge;
use crate::types::geometry::{Dimensions, XYPosition};
use crate::types::node::Node;
use serde::{Deserialize, Serialize};
use serde_json::Value;

/// Controls whether a [`NodeChange::Dimensions`] also updates explicit `width`/`height` attributes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash)]
pub enum SetAttributes {
    /// Boolean flag for both axes.
    All(bool),
    /// Update explicit `width` only.
    Width,
    /// Update explicit `height` only.
    Height,
}

impl Serialize for SetAttributes {
    fn serialize<S: serde::Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        match self {
            Self::All(b) => serializer.serialize_bool(*b),
            Self::Width => serializer.serialize_str("width"),
            Self::Height => serializer.serialize_str("height"),
        }
    }
}

impl<'de> Deserialize<'de> for SetAttributes {
    fn deserialize<D: serde::Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        let val = Value::deserialize(deserializer)?;
        match val {
            Value::Bool(b) => Ok(Self::All(b)),
            Value::String(s) if s == "width" => Ok(Self::Width),
            Value::String(s) if s == "height" => Ok(Self::Height),
            _ => Err(serde::de::Error::custom(
                "expected boolean, 'width', or 'height'",
            )),
        }
    }
}

/// Incremental mutation targeting a [`Node`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum NodeChange {
    /// Changes selection state.
    Select {
        /// Target node ID.
        id: String,
        /// New selected flag.
        selected: bool,
    },
    /// Changes position and/or dragging flag.
    Position {
        /// Target node ID.
        id: String,
        /// New relative position.
        #[serde(skip_serializing_if = "Option::is_none")]
        position: Option<XYPosition>,
        /// Optional absolute position hint.
        #[serde(rename = "positionAbsolute", skip_serializing_if = "Option::is_none")]
        position_absolute: Option<XYPosition>,
        /// New dragging flag.
        #[serde(skip_serializing_if = "Option::is_none")]
        dragging: Option<bool>,
    },
    /// Changes measured/explicit dimensions and/or resizing flag.
    Dimensions {
        /// Target node ID.
        id: String,
        /// New measured dimensions.
        #[serde(skip_serializing_if = "Option::is_none")]
        dimensions: Option<Dimensions>,
        /// Active resize indicator.
        #[serde(skip_serializing_if = "Option::is_none")]
        resizing: Option<bool>,
        /// Whether to mirror dimensions onto explicit `width`/`height` fields.
        #[serde(rename = "setAttributes", skip_serializing_if = "Option::is_none")]
        set_attributes: Option<SetAttributes>,
    },
    /// Removes a node.
    Remove {
        /// Target node ID.
        id: String,
    },
    /// Adds a new node.
    Add {
        /// New node ID.
        id: String,
        /// Node payload to insert.
        item: Node,
        /// Optional insertion index.
        #[serde(skip_serializing_if = "Option::is_none")]
        index: Option<usize>,
    },
    /// Replaces a node wholesale.
    Replace {
        /// Target node ID.
        id: String,
        /// Replacement node.
        item: Node,
    },
    /// Shallow-merges partial JSON fields onto a node.
    Update {
        /// Target node ID.
        id: String,
        /// Partial node JSON object.
        item: Value,
    },
    /// Updates or replaces a node's `data` field.
    Data {
        /// Target node ID.
        id: String,
        /// Data payload (merged when `replace` is false/omitted).
        data: Value,
        /// When `true`, replaces `data` completely instead of shallow-merging.
        #[serde(skip_serializing_if = "Option::is_none")]
        replace: Option<bool>,
    },
}

impl NodeChange {
    /// Returns the ID of the node targeted by this change.
    #[must_use]
    pub fn id(&self) -> &str {
        match self {
            Self::Select { id, .. }
            | Self::Position { id, .. }
            | Self::Dimensions { id, .. }
            | Self::Remove { id }
            | Self::Add { id, .. }
            | Self::Replace { id, .. }
            | Self::Update { id, .. }
            | Self::Data { id, .. } => id,
        }
    }

    /// Creates a selection change.
    #[must_use]
    pub fn select(id: impl Into<String>, selected: bool) -> Self {
        Self::Select {
            id: id.into(),
            selected,
        }
    }

    /// Creates a position change.
    #[must_use]
    pub fn position(id: impl Into<String>, position: XYPosition) -> Self {
        Self::Position {
            id: id.into(),
            position: Some(position),
            position_absolute: None,
            dragging: None,
        }
    }

    /// Creates a dimension change.
    #[must_use]
    pub fn dimensions(id: impl Into<String>, dimensions: Dimensions) -> Self {
        Self::Dimensions {
            id: id.into(),
            dimensions: Some(dimensions),
            resizing: None,
            set_attributes: None,
        }
    }

    /// Creates a remove change.
    #[must_use]
    pub fn remove(id: impl Into<String>) -> Self {
        Self::Remove { id: id.into() }
    }

    /// Creates an add change.
    #[must_use]
    pub fn add(item: Node) -> Self {
        Self::Add {
            id: item.id.clone(),
            item,
            index: None,
        }
    }

    /// Creates a replace change.
    #[must_use]
    pub fn replace(item: Node) -> Self {
        Self::Replace {
            id: item.id.clone(),
            item,
        }
    }

    /// Creates an update change.
    #[must_use]
    pub fn update(id: impl Into<String>, item: Value) -> Self {
        Self::Update {
            id: id.into(),
            item,
        }
    }

    /// Creates a data change.
    #[must_use]
    pub fn data(id: impl Into<String>, data: Value, replace: bool) -> Self {
        Self::Data {
            id: id.into(),
            data,
            replace: Some(replace),
        }
    }
}

/// Incremental mutation targeting an [`Edge`].
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "lowercase")]
pub enum EdgeChange {
    /// Changes selection state.
    Select {
        /// Target edge ID.
        id: String,
        /// New selected flag.
        selected: bool,
    },
    /// Removes an edge.
    Remove {
        /// Target edge ID.
        id: String,
    },
    /// Adds a new edge.
    Add {
        /// New edge ID.
        id: String,
        /// Edge payload to insert.
        item: Edge,
        /// Optional insertion index.
        #[serde(skip_serializing_if = "Option::is_none")]
        index: Option<usize>,
    },
    /// Replaces an edge wholesale.
    Replace {
        /// Target edge ID.
        id: String,
        /// Replacement edge.
        item: Edge,
    },
    /// Shallow-merges partial JSON fields onto an edge.
    Update {
        /// Target edge ID.
        id: String,
        /// Partial edge JSON object.
        item: Value,
    },
    /// Updates or replaces an edge's `data` field.
    Data {
        /// Target edge ID.
        id: String,
        /// Data payload.
        data: Value,
        /// When `true`, replaces `data` completely.
        #[serde(skip_serializing_if = "Option::is_none")]
        replace: Option<bool>,
    },
}

impl EdgeChange {
    /// Returns the ID of the edge targeted by this change.
    #[must_use]
    pub fn id(&self) -> &str {
        match self {
            Self::Select { id, .. }
            | Self::Remove { id }
            | Self::Add { id, .. }
            | Self::Replace { id, .. }
            | Self::Update { id, .. }
            | Self::Data { id, .. } => id,
        }
    }

    /// Creates a selection change.
    #[must_use]
    pub fn select(id: impl Into<String>, selected: bool) -> Self {
        Self::Select {
            id: id.into(),
            selected,
        }
    }

    /// Creates a remove change.
    #[must_use]
    pub fn remove(id: impl Into<String>) -> Self {
        Self::Remove { id: id.into() }
    }

    /// Creates an add change.
    #[must_use]
    pub fn add(item: Edge) -> Self {
        Self::Add {
            id: item.id.clone(),
            item,
            index: None,
        }
    }

    /// Creates a replace change.
    #[must_use]
    pub fn replace(item: Edge) -> Self {
        Self::Replace {
            id: item.id.clone(),
            item,
        }
    }

    /// Creates an update change.
    #[must_use]
    pub fn update(id: impl Into<String>, item: Value) -> Self {
        Self::Update {
            id: id.into(),
            item,
        }
    }

    /// Creates a data change.
    #[must_use]
    pub fn data(id: impl Into<String>, data: Value, replace: bool) -> Self {
        Self::Data {
            id: id.into(),
            data,
            replace: Some(replace),
        }
    }
}

use std::path::PathBuf;
use std::{env, fmt};

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use thiserror::Error;

/// Result alias used throughout the capture core.
pub type Result<T> = std::result::Result<T, CaptureError>;

/// Errors surfaced by capture backends.
#[derive(Debug, Error)]
pub enum CaptureError {
    #[error("screen capture is currently supported only on macOS")]
    UnsupportedPlatform,
    #[error("capture was cancelled before an artifact was produced")]
    Cancelled,
    #[error("failed to execute `{program}`: {source}")]
    Spawn {
        program: String,
        #[source]
        source: std::io::Error,
    },
    #[error("capture backend failed with status {status}: {stderr}")]
    Backend { status: String, stderr: String },
    #[error("capture did not produce output at `{}`", path.display())]
    MissingOutput { path: PathBuf },
    #[error("output path `{}` has no parent directory", path.display())]
    InvalidOutputPath { path: PathBuf },
    #[error("capture duration must be at least one second")]
    InvalidDuration,
    #[error("invalid capture target: {0}")]
    InvalidTarget(String),
    #[error("I/O error: {0}")]
    Io(#[from] std::io::Error),
    #[error("failed to encode capture metadata: {0}")]
    Metadata(#[from] serde_json::Error),
}

/// Kind of media represented by a capture artifact.
#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum CaptureKind {
    Snapshot,
    Video,
}

/// Still-image output format supported by the initial backend.
#[derive(Clone, Copy, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum SnapshotFormat {
    #[default]
    Png,
    Jpeg,
}

impl SnapshotFormat {
    pub fn extension(self) -> &'static str {
        match self {
            Self::Png => "png",
            Self::Jpeg => "jpg",
        }
    }

    pub fn media_type(self) -> &'static str {
        match self {
            Self::Png => "image/png",
            Self::Jpeg => "image/jpeg",
        }
    }

    pub fn screencapture_format(self) -> &'static str {
        match self {
            Self::Png => "png",
            Self::Jpeg => "jpg",
        }
    }
}

impl fmt::Display for SnapshotFormat {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(self.extension())
    }
}

/// Rectangle in screen points used for region captures.
#[derive(Clone, Copy, Debug, Deserialize, PartialEq, Serialize)]
pub struct Rect {
    pub x: f64,
    pub y: f64,
    pub width: f64,
    pub height: f64,
}

impl Rect {
    pub fn screencapture_arg(self) -> String {
        fn number(value: f64) -> String {
            if value.fract() == 0.0 {
                format!("{value:.0}")
            } else {
                value.to_string()
            }
        }

        format!(
            "{},{},{},{}",
            number(self.x),
            number(self.y),
            number(self.width),
            number(self.height)
        )
    }
}

/// User-selected capture target.
///
/// Serde uses a stable tagged representation, for example:
/// `{ "type": "region", "x": 0, "y": 0, "width": 800, "height": 600 }`.
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
#[serde(tag = "type", rename_all = "snake_case")]
pub enum CaptureTarget {
    MainDisplay,
    Display {
        index: u32,
    },
    Region {
        x: f64,
        y: f64,
        width: f64,
        height: f64,
    },
    Window {
        id: u64,
    },
    InteractiveSelection,
    InteractiveWindow,
}

impl CaptureTarget {
    pub fn is_interactive(&self) -> bool {
        matches!(self, Self::InteractiveSelection | Self::InteractiveWindow)
    }
}

/// Where an artifact should be written.
#[derive(Clone, Debug, Deserialize, Eq, PartialEq, Serialize)]
#[serde(tag = "mode", rename_all = "snake_case")]
pub enum OutputTarget {
    /// Use an exact caller-provided file path.
    Exact { path: PathBuf },
    /// Generate a timestamped file name inside this directory.
    Generated { directory: PathBuf },
}

/// Options for a single still-image capture.
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct SnapshotOptions {
    pub target: CaptureTarget,
    pub output: OutputTarget,
    pub format: SnapshotFormat,
    pub include_cursor: bool,
    pub omit_window_shadow: bool,
    pub delay_seconds: u32,
    pub write_sidecar: bool,
}

/// Options for a bounded video recording.
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct VideoOptions {
    pub target: CaptureTarget,
    pub output: OutputTarget,
    pub duration_seconds: u32,
    pub include_microphone: bool,
    pub include_system_audio: bool,
    pub show_clicks: bool,
    pub write_sidecar: bool,
}

/// Metadata describing a completed artifact.
#[derive(Clone, Debug, Deserialize, Serialize)]
pub struct CaptureArtifact {
    pub schema_version: u32,
    pub kind: CaptureKind,
    pub backend: String,
    pub path: PathBuf,
    pub media_type: String,
    pub width: Option<u32>,
    pub height: Option<u32>,
    pub bytes: u64,
    pub captured_at: DateTime<Utc>,
    pub target: CaptureTarget,
    pub sidecar_path: Option<PathBuf>,
}

/// Default artifact directory for human users.
pub fn default_output_dir() -> PathBuf {
    if let Some(home) = env::var_os("HOME") {
        return PathBuf::from(home).join("Pictures").join("open-snap");
    }

    env::current_dir()
        .unwrap_or_else(|_| PathBuf::from("."))
        .join("open-snap-captures")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn rect_formats_compact_screencapture_values() {
        let rect = Rect {
            x: 10.0,
            y: 20.5,
            width: 800.0,
            height: 600.0,
        };

        assert_eq!(rect.screencapture_arg(), "10,20.5,800,600");
    }

    #[test]
    fn capture_target_serializes_with_stable_tags() {
        let target = CaptureTarget::Region {
            x: 1.0,
            y: 2.0,
            width: 3.0,
            height: 4.0,
        };

        let value = serde_json::to_value(target).unwrap();
        assert_eq!(value["type"], "region");
        assert_eq!(value["width"], 3.0);
    }
}

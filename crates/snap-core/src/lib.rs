//! Reusable capture primitives for Open Snap desktop applications and agents.
//!
//! The core deliberately separates capture intent (target, output, format) from
//! the platform backend. The initial backend uses macOS's `screencapture`
//! utility; a future ScreenCaptureKit backend can implement the same trait for
//! lower-level still and video capture without changing CLI or GUI callers.

mod backend;
mod macos;
mod mode;
mod types;

pub use backend::{CaptureBackend, default_backend};
pub use macos::MacosScreencaptureBackend;
pub use mode::{CaptureMedia, CaptureMode, CaptureSurface};
pub use types::{
    CaptureArtifact, CaptureError, CaptureKind, CaptureTarget, OutputTarget, Rect, Result,
    SnapshotFormat, SnapshotOptions, VideoOptions, default_output_dir,
};

use crate::{CaptureArtifact, Result, SnapshotOptions, VideoOptions};

/// Platform capture implementation used by CLI, GUI, and automation callers.
pub trait CaptureBackend: Send + Sync {
    /// Stable machine-readable backend identifier.
    fn name(&self) -> &'static str;

    /// Capture one still image.
    fn capture_snapshot(&self, options: &SnapshotOptions) -> Result<CaptureArtifact>;

    /// Capture a short screen video.
    ///
    /// This API is intentionally part of the initial core so agents can rely on
    /// a stable capture surface as video support is expanded.
    fn record_video(&self, options: &VideoOptions) -> Result<CaptureArtifact>;
}

/// Return the best backend available for the current platform.
pub fn default_backend() -> Box<dyn CaptureBackend> {
    Box::new(crate::MacosScreencaptureBackend::new())
}

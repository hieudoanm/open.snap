# snap-core

Shared Rust capture model and backend primitives for Open Snap desktop clients.

It defines the four product capture modes, typed snapshot/video options,
machine-serializable artifact metadata, and a `CaptureBackend` trait. The
initial macOS backend shells out to `/usr/sbin/screencapture`; the trait leaves
room for a future ScreenCaptureKit backend with richer frame and video control.

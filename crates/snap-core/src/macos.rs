use std::ffi::OsString;
use std::fs;
use std::path::{Path, PathBuf};
use std::process::Command;

use chrono::{Local, Utc};

use crate::{
    CaptureArtifact, CaptureBackend, CaptureError, CaptureKind, CaptureTarget, OutputTarget, Rect,
    Result, SnapshotOptions, VideoOptions,
};

const PROGRAM: &str = "/usr/sbin/screencapture";

/// macOS backend implemented with the system `screencapture` utility.
///
/// This backend is intentionally small and auditable. It is also useful for
/// agents because failures include the exact process stderr and all outputs are
/// described by JSON-serializable artifact metadata.
#[derive(Clone, Debug, Default)]
pub struct MacosScreencaptureBackend;

impl MacosScreencaptureBackend {
    pub fn new() -> Self {
        Self
    }

    fn ensure_macos(&self) -> Result<()> {
        if cfg!(target_os = "macos") {
            Ok(())
        } else {
            Err(CaptureError::UnsupportedPlatform)
        }
    }

    fn run(&self, args: Vec<String>) -> Result<()> {
        let output = Command::new(PROGRAM)
            .args(&args)
            .output()
            .map_err(|source| CaptureError::Spawn {
                program: PROGRAM.to_string(),
                source,
            })?;

        if output.status.success() {
            return Ok(());
        }

        Err(CaptureError::Backend {
            status: output.status.to_string(),
            stderr: String::from_utf8_lossy(&output.stderr).trim().to_string(),
        })
    }

    fn finish_snapshot(
        &self,
        options: &SnapshotOptions,
        output_path: PathBuf,
    ) -> Result<CaptureArtifact> {
        if !output_path.is_file() || fs::metadata(&output_path)?.len() == 0 {
            if options.target.is_interactive() {
                return Err(CaptureError::Cancelled);
            }
            return Err(CaptureError::MissingOutput { path: output_path });
        }

        let dimensions = image::image_dimensions(&output_path).ok();
        let mut artifact = CaptureArtifact {
            schema_version: 1,
            kind: CaptureKind::Snapshot,
            backend: self.name().to_string(),
            path: output_path.clone(),
            media_type: options.format.media_type().to_string(),
            width: dimensions.map(|(width, _)| width),
            height: dimensions.map(|(_, height)| height),
            bytes: fs::metadata(&output_path)?.len(),
            captured_at: Utc::now(),
            target: options.target.clone(),
            sidecar_path: None,
        };

        if options.write_sidecar {
            write_sidecar(&mut artifact)?;
        }

        Ok(artifact)
    }

    fn finish_video(
        &self,
        options: &VideoOptions,
        output_path: PathBuf,
    ) -> Result<CaptureArtifact> {
        if !output_path.is_file() || fs::metadata(&output_path)?.len() == 0 {
            return Err(CaptureError::MissingOutput { path: output_path });
        }

        let mut artifact = CaptureArtifact {
            schema_version: 1,
            kind: CaptureKind::Video,
            backend: self.name().to_string(),
            path: output_path.clone(),
            media_type: "video/quicktime".to_string(),
            width: None,
            height: None,
            bytes: fs::metadata(&output_path)?.len(),
            captured_at: Utc::now(),
            target: options.target.clone(),
            sidecar_path: None,
        };

        if options.write_sidecar {
            write_sidecar(&mut artifact)?;
        }

        Ok(artifact)
    }
}

impl CaptureBackend for MacosScreencaptureBackend {
    fn name(&self) -> &'static str {
        "macos-screencapture"
    }

    fn capture_snapshot(&self, options: &SnapshotOptions) -> Result<CaptureArtifact> {
        validate_target(&options.target)?;
        self.ensure_macos()?;
        let output_path = resolve_output_path(&options.output, options.format.extension())?;
        let args = snapshot_args(options, &output_path);
        self.run(args)?;
        self.finish_snapshot(options, output_path)
    }

    fn record_video(&self, options: &VideoOptions) -> Result<CaptureArtifact> {
        validate_target(&options.target)?;
        self.ensure_macos()?;
        if options.target.is_interactive() {
            return Err(CaptureError::InvalidTarget(
                "interactive video selection is not supported by macOS screencapture; use a display, exact region, or window id".to_string(),
            ));
        }
        if options.duration_seconds == 0 {
            return Err(CaptureError::InvalidDuration);
        }

        let output_path = resolve_output_path(&options.output, "mov")?;
        let args = video_args(options, &output_path);
        self.run(args)?;
        self.finish_video(options, output_path)
    }
}

fn validate_target(target: &CaptureTarget) -> Result<()> {
    match target {
        CaptureTarget::Display { index: 0 } => Err(CaptureError::InvalidTarget(
            "display index must be at least 1".to_string(),
        )),
        CaptureTarget::Region {
            width,
            height,
            x,
            y,
        } if !x.is_finite() || !y.is_finite() || !width.is_finite() || !height.is_finite() => Err(
            CaptureError::InvalidTarget("region values must be finite".to_string()),
        ),
        CaptureTarget::Region { width, height, .. } if *width <= 0.0 || *height <= 0.0 => {
            Err(CaptureError::InvalidTarget(
                "region width and height must be greater than zero".to_string(),
            ))
        }
        _ => Ok(()),
    }
}

fn snapshot_args(options: &SnapshotOptions, output_path: &Path) -> Vec<String> {
    let mut args = vec![
        "-x".to_string(),
        format!("-t{}", options.format.screencapture_format()),
    ];

    if options.include_cursor {
        args.push("-C".to_string());
    }
    if options.omit_window_shadow {
        args.push("-o".to_string());
    }
    if options.delay_seconds > 0 {
        args.push(format!("-T{}", options.delay_seconds));
    }

    push_target_args(&mut args, &options.target);
    args.push(output_path.display().to_string());
    args
}

fn video_args(options: &VideoOptions, output_path: &Path) -> Vec<String> {
    let mut args = vec![
        "-x".to_string(),
        "-v".to_string(),
        format!("-V{}", options.duration_seconds),
    ];

    if options.include_microphone {
        args.push("-g".to_string());
    }
    if options.include_system_audio {
        args.push("-A".to_string());
    }
    if options.show_clicks {
        args.push("-k".to_string());
    }

    push_target_args(&mut args, &options.target);
    args.push(output_path.display().to_string());
    args
}

fn push_target_args(args: &mut Vec<String>, target: &CaptureTarget) {
    match target {
        CaptureTarget::MainDisplay => args.push("-D1".to_string()),
        CaptureTarget::Display { index } => args.push(format!("-D{index}")),
        CaptureTarget::Region {
            x,
            y,
            width,
            height,
        } => args.push(format!(
            "-R{}",
            Rect {
                x: *x,
                y: *y,
                width: *width,
                height: *height,
            }
            .screencapture_arg()
        )),
        CaptureTarget::Window { id } => args.push(format!("-l{id}")),
        CaptureTarget::InteractiveSelection => {
            args.push("-i".to_string());
            args.push("-s".to_string());
        }
        CaptureTarget::InteractiveWindow => {
            args.push("-i".to_string());
            args.push("-W".to_string());
            args.push("-w".to_string());
        }
    }
}

fn resolve_output_path(output: &OutputTarget, extension: &str) -> Result<PathBuf> {
    let path = match output {
        OutputTarget::Exact { path } => path.clone(),
        OutputTarget::Generated { directory } => directory.join(format!(
            "open-snap-{}.{}",
            Local::now().format("%Y%m%d-%H%M%S-%3f"),
            extension
        )),
    };

    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent)?;
    } else {
        return Err(CaptureError::InvalidOutputPath { path });
    }

    Ok(path)
}

fn write_sidecar(artifact: &mut CaptureArtifact) -> Result<()> {
    let mut sidecar = OsString::from(artifact.path.as_os_str());
    sidecar.push(".json");
    let sidecar_path = PathBuf::from(sidecar);
    artifact.sidecar_path = Some(sidecar_path.clone());
    fs::write(sidecar_path, serde_json::to_vec_pretty(artifact)?)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::SnapshotFormat;

    fn options(target: CaptureTarget) -> SnapshotOptions {
        SnapshotOptions {
            target,
            output: OutputTarget::Exact {
                path: PathBuf::from("/tmp/open-snap-test.png"),
            },
            format: SnapshotFormat::Png,
            include_cursor: false,
            omit_window_shadow: false,
            delay_seconds: 0,
            write_sidecar: false,
        }
    }

    #[test]
    fn snapshot_args_cover_main_display() {
        let args = snapshot_args(
            &options(CaptureTarget::MainDisplay),
            Path::new("/tmp/open-snap-test.png"),
        );

        assert!(args.contains(&"-x".to_string()));
        assert!(args.contains(&"-tpng".to_string()));
        assert!(args.contains(&"-D1".to_string()));
        assert_eq!(args.last().unwrap(), "/tmp/open-snap-test.png");
    }

    #[test]
    fn snapshot_args_cover_region_cursor_and_delay() {
        let mut capture = options(CaptureTarget::Region {
            x: 1.0,
            y: 2.0,
            width: 3.0,
            height: 4.0,
        });
        capture.include_cursor = true;
        capture.delay_seconds = 2;

        let args = snapshot_args(&capture, Path::new("/tmp/open-snap-test.png"));

        assert!(args.contains(&"-R1,2,3,4".to_string()));
        assert!(args.contains(&"-C".to_string()));
        assert!(args.contains(&"-T2".to_string()));
    }

    #[test]
    fn snapshot_args_cover_interactive_window() {
        let args = snapshot_args(
            &options(CaptureTarget::InteractiveWindow),
            Path::new("/tmp/open-snap-test.png"),
        );

        assert!(args.contains(&"-i".to_string()));
        assert!(args.contains(&"-W".to_string()));
        assert!(args.contains(&"-w".to_string()));
    }

    #[test]
    fn video_args_cover_duration_and_audio() {
        let video = VideoOptions {
            target: CaptureTarget::Display { index: 2 },
            output: OutputTarget::Exact {
                path: PathBuf::from("/tmp/open-snap-test.mov"),
            },
            duration_seconds: 5,
            include_microphone: true,
            include_system_audio: true,
            show_clicks: true,
            write_sidecar: false,
        };

        let args = video_args(&video, Path::new("/tmp/open-snap-test.mov"));

        assert!(args.contains(&"-v".to_string()));
        assert!(args.contains(&"-V5".to_string()));
        assert!(args.contains(&"-g".to_string()));
        assert!(args.contains(&"-A".to_string()));
        assert!(args.contains(&"-k".to_string()));
        assert!(args.contains(&"-D2".to_string()));
    }

    #[test]
    fn validates_display_indexes_and_regions() {
        assert!(validate_target(&CaptureTarget::Display { index: 0 }).is_err());
        assert!(
            validate_target(&CaptureTarget::Region {
                x: 0.0,
                y: 0.0,
                width: 0.0,
                height: 20.0,
            })
            .is_err()
        );
        assert!(
            validate_target(&CaptureTarget::Region {
                x: 0.0,
                y: 0.0,
                width: 20.0,
                height: 20.0,
            })
            .is_ok()
        );
    }

    #[test]
    fn rejects_interactive_video_before_touching_the_platform_backend() {
        let video = VideoOptions {
            target: CaptureTarget::InteractiveSelection,
            output: OutputTarget::Exact {
                path: PathBuf::from("/tmp/open-snap-test.mov"),
            },
            duration_seconds: 5,
            include_microphone: false,
            include_system_audio: false,
            show_clicks: false,
            write_sidecar: false,
        };

        assert!(matches!(
            MacosScreencaptureBackend::new().record_video(&video),
            Err(CaptureError::InvalidTarget(_))
        ));
    }
}

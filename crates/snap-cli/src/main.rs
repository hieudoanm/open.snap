#![forbid(unsafe_code)]

mod figlet;

use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{ArgGroup, Args, Parser, Subcommand, ValueEnum};
use serde::Serialize;
use snap_core::{
    CaptureArtifact, CaptureError, CaptureTarget, OutputTarget, SnapshotFormat, SnapshotOptions,
    VideoOptions, default_backend, default_output_dir,
};

#[derive(Parser)]
#[command(
    name = "snap",
    version,
    about = "Open Snap capture tools",
    long_about = "Open Snap capture tools. Machine-readable JSON is available with --json on every command."
)]
struct Cli {
    /// Emit a stable JSON envelope for scripts and AI agents.
    #[arg(long, global = true)]
    json: bool,
    #[command(subcommand)]
    command: Commands,
}

#[derive(Subcommand)]
enum Commands {
    /// List the product capture modes shared by Open Snap clients.
    Modes,
    /// Capture one screen snapshot.
    Snapshot(SnapshotArgs),
    /// Record a bounded screen video.
    Record(RecordArgs),
    /// Inspect local capture support and default paths.
    Doctor,
}

#[derive(Args)]
#[command(group(
    ArgGroup::new("snapshot_target")
        .args(["display", "region", "window_id", "selection", "window"])
        .multiple(false)
))]
struct SnapshotArgs {
    /// Capture a display index (1 is the main display).
    #[arg(long)]
    display: Option<u32>,
    /// Capture a screen rectangle as x,y,width,height.
    #[arg(long, value_parser = snap_cli::parse_rect)]
    region: Option<snap_core::Rect>,
    /// Capture a window by its CoreGraphics window ID.
    #[arg(long)]
    window_id: Option<u64>,
    /// Interactively select a screen region.
    #[arg(long)]
    selection: bool,
    /// Interactively select a window.
    #[arg(long)]
    window: bool,
    /// Exact output file. The extension selects the image format unless --format is set.
    #[arg(short, long)]
    output: Option<PathBuf>,
    /// Directory for generated timestamped output names.
    #[arg(long, default_value_os_t = default_output_dir())]
    output_dir: PathBuf,
    /// Image format for generated names, or an explicit override for --output.
    #[arg(long, value_enum)]
    format: Option<ImageFormat>,
    /// Include the cursor when supported by the capture mode.
    #[arg(long)]
    cursor: bool,
    /// Omit the shadow in window captures.
    #[arg(long)]
    omit_shadow: bool,
    /// Delay before capture, in seconds.
    #[arg(long, default_value_t = 0)]
    delay: u32,
    /// Write a JSON metadata sidecar next to the image.
    #[arg(long)]
    sidecar: bool,
}

#[derive(Args)]
#[command(group(
    ArgGroup::new("record_target")
        .args(["display", "region", "window_id"])
        .multiple(false)
))]
struct RecordArgs {
    /// Record a display index (1 is the main display).
    #[arg(long)]
    display: Option<u32>,
    /// Record a screen rectangle as x,y,width,height.
    #[arg(long, value_parser = snap_cli::parse_rect)]
    region: Option<snap_core::Rect>,
    /// Record a window by its CoreGraphics window ID.
    #[arg(long)]
    window_id: Option<u64>,
    /// Exact output movie file.
    #[arg(short, long)]
    output: Option<PathBuf>,
    /// Directory for generated timestamped output names.
    #[arg(long, default_value_os_t = default_output_dir())]
    output_dir: PathBuf,
    /// Recording duration in seconds.
    #[arg(long, default_value_t = 10)]
    duration: u32,
    /// Include microphone audio.
    #[arg(long)]
    microphone: bool,
    /// Include system audio when macOS permits it.
    #[arg(long)]
    system_audio: bool,
    /// Show mouse clicks in the recording.
    #[arg(long)]
    show_clicks: bool,
    /// Write a JSON metadata sidecar next to the video.
    #[arg(long)]
    sidecar: bool,
}

#[derive(Clone, Copy, Debug, ValueEnum)]
enum ImageFormat {
    Png,
    Jpeg,
}

impl From<ImageFormat> for SnapshotFormat {
    fn from(value: ImageFormat) -> Self {
        match value {
            ImageFormat::Png => Self::Png,
            ImageFormat::Jpeg => Self::Jpeg,
        }
    }
}

#[derive(Serialize)]
struct JsonEnvelope<'a, T: Serialize> {
    schema_version: u32,
    ok: bool,
    command: &'a str,
    data: T,
}

#[derive(Serialize)]
struct JsonError<'a> {
    schema_version: u32,
    ok: bool,
    command: &'a str,
    error: ErrorBody<'a>,
}

#[derive(Serialize)]
struct ErrorBody<'a> {
    kind: &'a str,
    message: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    hint: Option<&'a str>,
}

#[derive(Serialize)]
struct Doctor {
    backend: &'static str,
    platform: &'static str,
    screencapture_path: &'static str,
    screencapture_present: bool,
    default_output_dir: PathBuf,
    snapshot_targets: [&'static str; 5],
    video_targets: [&'static str; 3],
    image_formats: [&'static str; 2],
    video_container: &'static str,
    interactive_video: bool,
    requires_screen_recording_permission: bool,
}

fn main() -> ExitCode {
    eprintln!("{}", figlet::self_banner());
    let cli = match Cli::try_parse() {
        Ok(cli) => cli,
        Err(error) => {
            if error.use_stderr() && json_flag_requested() {
                let envelope = JsonError {
                    schema_version: 1,
                    ok: false,
                    command: "parse",
                    error: ErrorBody {
                        kind: "usage",
                        message: error.to_string(),
                        hint: Some(
                            "run `snap <command> --help` for valid flags; target flags are mutually exclusive",
                        ),
                    },
                };
                println!("{}", serde_json::to_string_pretty(&envelope).unwrap());
                return ExitCode::from(2);
            }
            error.exit();
        }
    };
    let json = cli.json;
    let command = command_name(&cli.command);

    match run(cli) {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            if json {
                let envelope = JsonError {
                    schema_version: 1,
                    ok: false,
                    command,
                    error: ErrorBody {
                        kind: error_kind(&error),
                        message: error.to_string(),
                        hint: error_hint(&error),
                    },
                };
                println!("{}", serde_json::to_string_pretty(&envelope).unwrap());
            } else {
                eprintln!("snap: {error}");
            }
            if matches!(error, CaptureError::Cancelled) {
                ExitCode::from(2)
            } else {
                ExitCode::FAILURE
            }
        }
    }
}

fn run(cli: Cli) -> Result<(), CaptureError> {
    match cli.command {
        Commands::Modes => {
            if cli.json {
                print_json("modes", snap_cli::modes());
            } else {
                for line in snap_cli::mode_lines() {
                    println!("{line}");
                }
            }
        }
        Commands::Snapshot(args) => {
            let artifact = capture_snapshot(args)?;
            print_artifact(cli.json, "snapshot", &artifact);
        }
        Commands::Record(args) => {
            let artifact = record_video(args)?;
            print_artifact(cli.json, "record", &artifact);
        }
        Commands::Doctor => {
            let doctor = Doctor {
                backend: "macos-screencapture",
                platform: std::env::consts::OS,
                screencapture_path: "/usr/sbin/screencapture",
                screencapture_present: Path::new("/usr/sbin/screencapture").is_file(),
                default_output_dir: default_output_dir(),
                snapshot_targets: [
                    "display",
                    "region",
                    "window_id",
                    "interactive_selection",
                    "interactive_window",
                ],
                video_targets: ["display", "region", "window_id"],
                image_formats: ["png", "jpeg"],
                video_container: "mov",
                interactive_video: false,
                requires_screen_recording_permission: true,
            };
            if cli.json {
                print_json("doctor", doctor);
            } else {
                println!("backend: {}", doctor.backend);
                println!("platform: {}", doctor.platform);
                println!(
                    "screencapture: {} ({})",
                    doctor.screencapture_path,
                    if doctor.screencapture_present {
                        "present"
                    } else {
                        "missing"
                    }
                );
                println!("default output: {}", doctor.default_output_dir.display());
                println!(
                    "permission: enable Screen Recording for the terminal or app running snap"
                );
            }
        }
    }
    Ok(())
}

fn capture_snapshot(args: SnapshotArgs) -> Result<CaptureArtifact, CaptureError> {
    let format = args
        .format
        .map(SnapshotFormat::from)
        .or_else(|| args.output.as_deref().and_then(infer_format))
        .unwrap_or_default();
    let target = snapshot_target(&args);
    let output = output_target(args.output, args.output_dir);

    default_backend().capture_snapshot(&SnapshotOptions {
        target,
        output,
        format,
        include_cursor: args.cursor,
        omit_window_shadow: args.omit_shadow,
        delay_seconds: args.delay,
        write_sidecar: args.sidecar,
    })
}

fn record_video(args: RecordArgs) -> Result<CaptureArtifact, CaptureError> {
    let target = match (args.display, args.region, args.window_id) {
        (Some(index), None, None) => CaptureTarget::Display { index },
        (None, Some(rect), None) => CaptureTarget::Region {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
        },
        (None, None, Some(id)) => CaptureTarget::Window { id },
        _ => CaptureTarget::MainDisplay,
    };

    default_backend().record_video(&VideoOptions {
        target,
        output: output_target(args.output, args.output_dir),
        duration_seconds: args.duration,
        include_microphone: args.microphone,
        include_system_audio: args.system_audio,
        show_clicks: args.show_clicks,
        write_sidecar: args.sidecar,
    })
}

fn snapshot_target(args: &SnapshotArgs) -> CaptureTarget {
    if let Some(index) = args.display {
        CaptureTarget::Display { index }
    } else if let Some(rect) = args.region {
        CaptureTarget::Region {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height,
        }
    } else if let Some(id) = args.window_id {
        CaptureTarget::Window { id }
    } else if args.selection {
        CaptureTarget::InteractiveSelection
    } else if args.window {
        CaptureTarget::InteractiveWindow
    } else {
        CaptureTarget::MainDisplay
    }
}

fn output_target(output: Option<PathBuf>, output_dir: PathBuf) -> OutputTarget {
    match output {
        Some(path) => OutputTarget::Exact { path },
        None => OutputTarget::Generated {
            directory: output_dir,
        },
    }
}

fn infer_format(path: &Path) -> Option<SnapshotFormat> {
    match path.extension()?.to_str()?.to_ascii_lowercase().as_str() {
        "png" => Some(SnapshotFormat::Png),
        "jpg" | "jpeg" => Some(SnapshotFormat::Jpeg),
        _ => None,
    }
}

fn print_json<T: Serialize>(command: &str, data: T) {
    let envelope = JsonEnvelope {
        schema_version: 1,
        ok: true,
        command,
        data,
    };
    println!("{}", serde_json::to_string_pretty(&envelope).unwrap());
}

fn print_artifact(json: bool, command: &'static str, artifact: &CaptureArtifact) {
    if json {
        print_json(command, artifact);
    } else {
        println!("{}", artifact.path.display());
    }
}

fn json_flag_requested() -> bool {
    std::env::args_os().any(|argument| argument == "--json")
}

fn command_name(command: &Commands) -> &'static str {
    match command {
        Commands::Modes => "modes",
        Commands::Snapshot(_) => "snapshot",
        Commands::Record(_) => "record",
        Commands::Doctor => "doctor",
    }
}

fn error_kind(error: &CaptureError) -> &'static str {
    match error {
        CaptureError::UnsupportedPlatform => "unsupported_platform",
        CaptureError::Cancelled => "cancelled",
        CaptureError::Spawn { .. } => "spawn",
        CaptureError::Backend { .. } => "backend",
        CaptureError::MissingOutput { .. } => "missing_output",
        CaptureError::InvalidOutputPath { .. } => "invalid_output_path",
        CaptureError::InvalidDuration => "invalid_duration",
        CaptureError::InvalidTarget(_) => "invalid_target",
        CaptureError::Io(_) => "io",
        CaptureError::Metadata(_) => "metadata",
    }
}

fn error_hint(error: &CaptureError) -> Option<&'static str> {
    match error {
        CaptureError::Backend { stderr, .. } if stderr.contains("could not create image") => Some(
            "check macOS System Settings → Privacy & Security → Screen Recording permission for the terminal or app running snap; also verify the target display or region exists",
        ),
        CaptureError::UnsupportedPlatform => Some("native capture currently requires macOS"),
        CaptureError::InvalidDuration => Some("pass --duration with a value of at least 1 second"),
        CaptureError::InvalidTarget(_) => Some(
            "pass a display index starting at 1, a finite positive-width/height region, or a valid window id",
        ),
        _ => None,
    }
}

#[cfg(test)]
mod tests {
    use super::infer_format;
    use snap_core::SnapshotFormat;
    use std::path::Path;

    #[test]
    fn infers_formats_from_exact_output_extension() {
        assert_eq!(infer_format(Path::new("a.png")), Some(SnapshotFormat::Png));
        assert_eq!(infer_format(Path::new("a.jpg")), Some(SnapshotFormat::Jpeg));
        assert_eq!(
            infer_format(Path::new("a.jpeg")),
            Some(SnapshotFormat::Jpeg)
        );
        assert_eq!(infer_format(Path::new("a.tif")), None);
    }
}

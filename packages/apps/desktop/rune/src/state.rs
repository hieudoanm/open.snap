use std::path::PathBuf;

use rune::{AppHandle, TextEdit};
use snap_core::{
    CaptureArtifact, CaptureTarget, OutputTarget, SnapshotFormat, SnapshotOptions,
    default_output_dir,
};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ThemeMode {
    System,
    Light,
    Dark,
}

impl ThemeMode {
    pub fn from_env() -> Self {
        match std::env::var("RUNE_THEME").as_deref() {
            Ok("light") => Self::Light,
            Ok("dark") => Self::Dark,
            _ => Self::System,
        }
    }

    pub fn effective(self, system_dark: bool) -> bool {
        match self {
            Self::System => system_dark,
            Self::Light => false,
            Self::Dark => true,
        }
    }

    pub fn cycle(self) -> Self {
        match self {
            Self::System => Self::Light,
            Self::Light => Self::Dark,
            Self::Dark => Self::System,
        }
    }

    pub fn label(self) -> &'static str {
        match self {
            Self::System => "Auto",
            Self::Light => "Light",
            Self::Dark => "Dark",
        }
    }
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum TargetChoice {
    Display,
    Selection,
    Window,
    Region,
}

impl TargetChoice {
    pub const LABELS: [&'static str; 4] = ["Display", "Select", "Window", "Region"];

    pub fn from_index(index: usize) -> Self {
        match index {
            1 => Self::Selection,
            2 => Self::Window,
            3 => Self::Region,
            _ => Self::Display,
        }
    }

    pub fn index(self) -> usize {
        match self {
            Self::Display => 0,
            Self::Selection => 1,
            Self::Window => 2,
            Self::Region => 3,
        }
    }

    pub fn help(self) -> &'static str {
        match self {
            Self::Display => "Capture a display without interactive selection.",
            Self::Selection => "Choose any screen region with the native macOS selection UI.",
            Self::Window => "Choose a window with the native macOS window picker.",
            Self::Region => "Capture a precise rectangle in screen points.",
        }
    }
}

pub struct State {
    pub target: TargetChoice,
    pub theme: ThemeMode,
    pub display_index: TextEdit,
    pub region_x: TextEdit,
    pub region_y: TextEdit,
    pub region_width: TextEdit,
    pub region_height: TextEdit,
    pub output_dir: TextEdit,
    pub format: SnapshotFormat,
    pub delay_seconds: f32,
    pub include_cursor: bool,
    pub omit_window_shadow: bool,
    pub write_sidecar: bool,
    pub hide_rune: bool,
    pub capturing: bool,
    pub status: String,
    pub artifact: Option<CaptureArtifact>,
    pub capture_sequence: u64,
    pub app_handle: Option<AppHandle<State>>,
}

impl State {
    pub fn new() -> Self {
        Self {
            target: TargetChoice::Display,
            theme: ThemeMode::from_env(),
            display_index: TextEdit::new("1"),
            region_x: TextEdit::new("0"),
            region_y: TextEdit::new("0"),
            region_width: TextEdit::new("1280"),
            region_height: TextEdit::new("800"),
            output_dir: TextEdit::new(default_output_dir().to_string_lossy().into_owned()),
            format: SnapshotFormat::Png,
            delay_seconds: 1.0,
            include_cursor: false,
            omit_window_shadow: true,
            write_sidecar: true,
            hide_rune: true,
            capturing: false,
            status: "Ready".to_string(),
            artifact: None,
            capture_sequence: 0,
            app_handle: None,
        }
    }

    pub fn attach_handle(&mut self, handle: AppHandle<State>) {
        self.app_handle = Some(handle);
    }

    pub fn select_target(&mut self, index: usize) {
        self.target = TargetChoice::from_index(index);
    }

    pub fn select_format(&mut self, index: usize) {
        self.format = if index == 1 {
            SnapshotFormat::Jpeg
        } else {
            SnapshotFormat::Png
        };
    }

    pub fn format_index(&self) -> usize {
        match self.format {
            SnapshotFormat::Png => 0,
            SnapshotFormat::Jpeg => 1,
        }
    }

    pub fn delay_whole_seconds(&self) -> u32 {
        self.delay_seconds.round().max(0.0) as u32
    }

    pub fn output_directory(&self) -> Result<PathBuf, String> {
        let value = self.output_dir.text.trim();
        if value.is_empty() {
            return Err("output directory is empty".to_string());
        }
        Ok(expand_tilde(value))
    }

    pub fn snapshot_options(&self) -> Result<SnapshotOptions, String> {
        let target = match self.target {
            TargetChoice::Display => {
                let index = parse_u32(&self.display_index.text, "display index")?;
                if index == 0 {
                    return Err("display index must be at least 1".to_string());
                }
                CaptureTarget::Display { index }
            }
            TargetChoice::Selection => CaptureTarget::InteractiveSelection,
            TargetChoice::Window => CaptureTarget::InteractiveWindow,
            TargetChoice::Region => {
                let x = parse_f64(&self.region_x.text, "region x")?;
                let y = parse_f64(&self.region_y.text, "region y")?;
                let width = parse_f64(&self.region_width.text, "region width")?;
                let height = parse_f64(&self.region_height.text, "region height")?;
                if width <= 0.0 || height <= 0.0 {
                    return Err("region width and height must be greater than zero".to_string());
                }
                CaptureTarget::Region {
                    x,
                    y,
                    width,
                    height,
                }
            }
        };

        Ok(SnapshotOptions {
            target,
            output: OutputTarget::Generated {
                directory: self.output_directory()?,
            },
            format: self.format,
            include_cursor: self.include_cursor,
            omit_window_shadow: self.omit_window_shadow,
            delay_seconds: self.delay_whole_seconds(),
            write_sidecar: self.write_sidecar,
        })
    }
}

impl Default for State {
    fn default() -> Self {
        Self::new()
    }
}

fn parse_u32(value: &str, name: &str) -> Result<u32, String> {
    value
        .trim()
        .parse::<u32>()
        .map_err(|_| format!("{name} must be a positive integer"))
}

fn parse_f64(value: &str, name: &str) -> Result<f64, String> {
    let parsed = value
        .trim()
        .parse::<f64>()
        .map_err(|_| format!("{name} must be a number"))?;
    if parsed.is_finite() {
        Ok(parsed)
    } else {
        Err(format!("{name} must be finite"))
    }
}

fn expand_tilde(value: &str) -> PathBuf {
    let Some(home) = std::env::var_os("HOME").map(PathBuf::from) else {
        return PathBuf::from(value);
    };
    if value == "~" {
        home
    } else if let Some(rest) = value.strip_prefix("~/") {
        home.join(rest)
    } else {
        PathBuf::from(value)
    }
}

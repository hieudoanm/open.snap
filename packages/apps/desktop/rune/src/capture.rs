use std::path::Path;
use std::process::Command;
use std::time::Duration;

use snap_core::default_backend;

use crate::state::State;

pub fn start_snapshot(state: &mut State) {
    if state.capturing {
        return;
    }

    let options = match state.snapshot_options() {
        Ok(options) => options,
        Err(error) => {
            state.status = error;
            return;
        }
    };
    let Some(handle) = state.app_handle.clone() else {
        state.status = "capture unavailable before the app handle is ready".to_string();
        return;
    };

    state.capture_sequence = state.capture_sequence.wrapping_add(1);
    let sequence = state.capture_sequence;
    state.capturing = true;
    state.status = "Preparing capture…".to_string();

    let hide_rune = state.hide_rune;
    if hide_rune {
        handle.hide();
    }

    let worker_handle = handle.clone();
    let spawned = rune::task::spawn_background("open-snap snapshot", move || {
        if hide_rune {
            std::thread::sleep(Duration::from_millis(550));
        }
        let result = std::panic::catch_unwind(std::panic::AssertUnwindSafe(|| {
            default_backend().capture_snapshot(&options)
        }));
        if hide_rune {
            worker_handle.show();
        }
        let result = result.unwrap_or_else(|_| {
            Err(snap_core::CaptureError::Backend {
                status: "capture worker panic".to_string(),
                stderr: "the capture backend panicked before producing an artifact".to_string(),
            })
        });
        worker_handle.update(move |state, tx| {
            if state.capture_sequence == sequence {
                state.capturing = false;
                match result {
                    Ok(artifact) => {
                        state.status = format!("Saved {}", artifact.path.display());
                        state.artifact = Some(artifact);
                    }
                    Err(error) => {
                        state.status = format!("Capture failed: {}", user_error_message(&error));
                    }
                }
            }
            tx.instant();
        });
    });

    if let Err(error) = spawned {
        state.capturing = false;
        state.status = format!("failed to start capture worker: {error}");
        if hide_rune {
            handle.show();
        }
    }
}

fn user_error_message(error: &snap_core::CaptureError) -> String {
    match error {
        snap_core::CaptureError::Backend { stderr, .. } if stderr.contains("could not create image") => {
            "macOS Screen Recording permission is missing or the target is unavailable. Enable it for this app in System Settings → Privacy & Security → Screen Recording, then retry.".to_string()
        }
        _ => error.to_string(),
    }
}

pub fn open_output_folder(state: &mut State) {
    match state.output_directory() {
        Ok(path) => {
            if let Err(error) = std::fs::create_dir_all(&path) {
                state.status = format!("could not create output folder: {error}");
                return;
            }
            open_path(state, &path);
        }
        Err(error) => state.status = error,
    }
}

pub fn open_artifact(state: &mut State) {
    let Some(path) = state
        .artifact
        .as_ref()
        .map(|artifact| artifact.path.clone())
    else {
        state.status = "no capture artifact yet".to_string();
        return;
    };
    open_path(state, &path);
}

fn open_path(state: &mut State, path: &Path) {
    match open_path_platform(path) {
        Ok(()) => state.status = format!("Opened {}", path.display()),
        Err(error) => state.status = error,
    }
}

#[cfg(target_os = "macos")]
fn open_path_platform(path: &Path) -> Result<(), String> {
    Command::new("open")
        .arg(path)
        .spawn()
        .map(|_| ())
        .map_err(|error| format!("could not open {}: {error}", path.display()))
}

#[cfg(not(target_os = "macos"))]
fn open_path_platform(path: &Path) -> Result<(), String> {
    Err(format!(
        "opening files from Rune is not implemented on this platform: {}",
        path.display()
    ))
}

pub fn agent_command() -> &'static str {
    "cargo run -p snap-cli -- snapshot --json --selection --sidecar"
}

pub fn artifact_summary_path(path: &Path) -> String {
    path.display().to_string()
}

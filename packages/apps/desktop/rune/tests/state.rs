use snap_core::{CaptureTarget, SnapshotFormat};
use snap_rune::state::{State, TargetChoice};

#[test]
fn defaults_to_a_machine_readable_display_snapshot() {
    let state = State::new();
    let options = state.snapshot_options().unwrap();

    assert_eq!(options.target, CaptureTarget::Display { index: 1 });
    assert_eq!(options.format, SnapshotFormat::Png);
    assert!(options.write_sidecar);
}

#[test]
fn target_selection_tracks_segment_indexes() {
    let mut state = State::new();
    state.select_target(1);
    assert_eq!(state.target, TargetChoice::Selection);
    state.select_target(2);
    assert_eq!(state.target, TargetChoice::Window);
    state.select_target(3);
    assert_eq!(state.target, TargetChoice::Region);
}

#[test]
fn region_options_are_validated() {
    let mut state = State::new();
    state.select_target(3);
    state.region_width.text = "0".to_string();

    assert!(state.snapshot_options().is_err());

    state.region_width.text = "640".to_string();
    let options = state.snapshot_options().unwrap();
    assert_eq!(
        options.target,
        CaptureTarget::Region {
            x: 0.0,
            y: 0.0,
            width: 640.0,
            height: 800.0,
        }
    );
}

#[test]
fn format_selection_tracks_segment_indexes() {
    let mut state = State::new();
    state.select_format(1);
    assert_eq!(state.format, SnapshotFormat::Jpeg);
    state.select_format(0);
    assert_eq!(state.format, SnapshotFormat::Png);
}

#[test]
fn display_index_zero_is_rejected() {
    let mut state = State::new();
    state.display_index.text = "0".to_string();

    assert!(state.snapshot_options().is_err());
}

#[test]
fn tilde_output_directory_expands_to_home() {
    let mut state = State::new();
    state.output_dir.text = "~/open-snap-test-output".to_string();
    let expected = std::env::var_os("HOME")
        .map(std::path::PathBuf::from)
        .unwrap()
        .join("open-snap-test-output");

    assert_eq!(state.output_directory().unwrap(), expected);
}

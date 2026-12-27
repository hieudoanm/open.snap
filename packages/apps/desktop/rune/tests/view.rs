use rune::Env;

#[test]
fn desktop_view_boots_headless() {
    let mut runtime = snap_rune::app::app().headless_runtime((980.0, 780.0), Env::new(true, 1.0));
    runtime.frame(0.0);

    let tree = runtime.accessibility_json().to_string();
    assert!(tree.contains("Open Snap"));
    assert!(tree.contains("Take snapshot"));
    assert!(tree.contains("Output folder"));
    assert!(tree.contains("AGENT INTERFACE"));
}

#[test]
fn segmented_controls_update_capture_state() {
    let mut runtime = snap_rune::app::app().headless_runtime((980.0, 780.0), Env::new(true, 1.0));
    runtime.frame(0.0);

    runtime.click("capture-target-control/segment3");
    runtime.frame(1.0 / 60.0);
    assert_eq!(runtime.state.target, snap_rune::state::TargetChoice::Region);

    runtime.click("image-format-control/segment1");
    runtime.frame(1.0 / 60.0);
    assert_eq!(runtime.state.format, snap_core::SnapshotFormat::Jpeg);
}

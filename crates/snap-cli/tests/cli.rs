use std::process::Command;

fn snap(args: &[&str]) -> std::process::Output {
    Command::new(env!("CARGO_BIN_EXE_snap"))
        .args(args)
        .output()
        .expect("run snap")
}

#[test]
fn modes_json_uses_stable_envelope() {
    let output = snap(&["--json", "modes"]);
    assert!(output.status.success());

    let json: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(json["schema_version"], 1);
    assert_eq!(json["ok"], true);
    assert_eq!(json["command"], "modes");
    assert_eq!(json["data"].as_array().unwrap().len(), 4);
}

#[test]
fn cli_usage_errors_are_machine_readable_when_json_is_requested() {
    let output = snap(&["snapshot", "--json", "--region", "bad"]);
    assert_eq!(output.status.code(), Some(2));
    assert!(output.stderr.is_empty());

    let json: serde_json::Value = serde_json::from_slice(&output.stdout).unwrap();
    assert_eq!(json["schema_version"], 1);
    assert_eq!(json["ok"], false);
    assert_eq!(json["command"], "parse");
    assert_eq!(json["error"]["kind"], "usage");
    assert!(json["error"]["hint"].is_string());
}

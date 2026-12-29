use rune::{Color, El, ScrollSpec, TextEdit, TextStyle, Tx, col, el, row, text};
use rune_kit::{
    Button, ButtonVariant, ControlSize, Kit, SegmentedControl, Slider, Switch, TextInput,
};

use crate::capture;
use crate::state::{State, TargetChoice};
use crate::theme;

fn heading(size: f32, weight: f32) -> TextStyle {
    TextStyle::new(size, weight).lh(size * 1.15)
}

fn card(children: Vec<El>, k: &Kit) -> El {
    col()
        .w_full()
        .gap(12.0)
        .padding(16.0)
        .fill(k.c.layer_01)
        .border(1.0, k.c.border_muted)
        .radius(16.0)
        .clip_rounded(16.0)
        .shadow(10.0, 28.0, theme::with_alpha(Color::BLACK, 0.16))
        .children(children)
}

fn label(content: impl Into<String>, k: &Kit) -> El {
    text(content.into().to_uppercase())
        .font(k.ty.caption().tracking(0.8))
        .color(k.c.text_faint)
        .truncate()
}

fn badge(content: impl Into<String>, color: Color, k: &Kit) -> El {
    row()
        .items_center()
        .shrink()
        .px(8.0)
        .py(3.0)
        .radius(999.0)
        .fill(theme::with_alpha(color, 0.13))
        .border(1.0, theme::with_alpha(color, 0.32))
        .child(
            text(content.into())
                .font(k.ty.caption())
                .color(color)
                .truncate(),
        )
}

fn mark() -> El {
    col()
        .size(42.0, 42.0)
        .center()
        .fill(theme::accent())
        .radius(12.0)
        .child(el().size(16.0, 16.0).radius(8.0).fill(Color::WHITE))
}

fn header(s: &State, k: &Kit) -> El {
    row()
        .w_full()
        .items_center()
        .gap(12.0)
        .child(mark())
        .child(
            col()
                .items_start()
                .gap(2.0)
                .child(
                    text("Open Snap")
                        .font(heading(21.0, 650.0))
                        .color(k.c.text_base),
                )
                .child(
                    text("Native capture workspace")
                        .font(k.ty.caption())
                        .color(k.c.text_faint)
                        .truncate(),
                ),
        )
        .child(el().grow(1.0))
        .child(
            Button::new(s.theme.label())
                .variant(ButtonVariant::Outline)
                .control_size(ControlSize::Small)
                .on_press(|s: &mut State| s.theme = s.theme.cycle())
                .build(k),
        )
}

fn input(
    edit: &TextEdit,
    key: &'static str,
    accessible_label: &'static str,
    placeholder: &'static str,
    width: Option<f32>,
    k: &Kit,
    on_edit: impl for<'a> Fn(&'a mut State) -> &'a mut TextEdit + 'static,
) -> El {
    TextInput::new(edit)
        .label(accessible_label)
        .placeholder(placeholder)
        .width(width)
        .on_edit(on_edit)
        .build(k)
        .key(key)
}

fn target_fields(s: &State, k: &Kit) -> El {
    match s.target {
        TargetChoice::Display => row()
            .gap(8.0)
            .center_y()
            .child(text("Display").font(k.ty.small).color(k.c.text_faint))
            .child(input(
                &s.display_index,
                "display-index-input",
                "Display index",
                "1",
                Some(72.0),
                k,
                |s| &mut s.display_index,
            ))
            .child(
                text("1 is the main display")
                    .font(k.ty.caption())
                    .color(k.c.text_faint),
            ),
        TargetChoice::Region => col()
            .gap(8.0)
            .child(row().gap(8.0).center_y().children(vec![
                input(
                    &s.region_x,
                    "region-x-input",
                    "Region X",
                    "x",
                    Some(78.0),
                    k,
                    |s| &mut s.region_x,
                ),
                input(
                    &s.region_y,
                    "region-y-input",
                    "Region Y",
                    "y",
                    Some(78.0),
                    k,
                    |s| &mut s.region_y,
                ),
            ]))
            .child(row().gap(8.0).center_y().children(vec![
                input(
                    &s.region_width,
                    "region-width-input",
                    "Region width",
                    "width",
                    Some(104.0),
                    k,
                    |s| &mut s.region_width,
                ),
                input(
                    &s.region_height,
                    "region-height-input",
                    "Region height",
                    "height",
                    Some(104.0),
                    k,
                    |s| &mut s.region_height,
                ),
            ])),
        TargetChoice::Selection | TargetChoice::Window => {
            text(s.target.help()).font(k.ty.small).color(k.c.text_faint)
        }
    }
}

fn target_card(s: &State, k: &Kit) -> El {
    card(
        vec![
            label("Target", k),
            SegmentedControl::new(&TargetChoice::LABELS, Some(s.target.index()))
                .key("capture-target-control")
                .label("Capture target")
                .fit()
                .on_pick(|s: &mut State, index, _| s.select_target(index))
                .build(k),
            target_fields(s, k),
        ],
        k,
    )
}

fn output_card(s: &State, k: &Kit) -> El {
    card(
        vec![
            label("Output", k),
            input(
                &s.output_dir,
                "output-folder-input",
                "Output folder",
                "Output folder",
                None,
                k,
                |s| &mut s.output_dir,
            ),
            row()
                .items_center()
                .gap(8.0)
                .child(
                    Button::new("Open folder")
                        .variant(ButtonVariant::Outline)
                        .control_size(ControlSize::Small)
                        .on_press(|s: &mut State| capture::open_output_folder(s))
                        .build(k),
                )
                .child(
                    text("Timestamped files plus optional JSON sidecars")
                        .font(k.ty.caption())
                        .color(k.c.text_faint)
                        .truncate(),
                ),
        ],
        k,
    )
}

fn options_card(s: &State, k: &Kit) -> El {
    card(
        vec![
            label("Snapshot options", k),
            SegmentedControl::new(&["PNG", "JPEG"], Some(s.format_index()))
                .key("image-format-control")
                .label("Image format")
                .fit()
                .on_pick(|s: &mut State, index, _| s.select_format(index))
                .build(k),
            row()
                .center_y()
                .gap(10.0)
                .child(
                    Slider::new("snapshot-delay", s.delay_seconds)
                        .range(0.0..=10.0)
                        .step(1.0)
                        .label("Capture delay")
                        .hide_label()
                        .width(170.0)
                        .value_text(format!("{} seconds", s.delay_whole_seconds()))
                        .on_change(|s: &mut State, value, done| {
                            let _ = done;
                            s.delay_seconds = value.round();
                        })
                        .build(k),
                )
                .child(
                    text(format!("Delay {}s", s.delay_whole_seconds()))
                        .font(k.ty.small)
                        .color(k.c.text_faint),
                ),
            Switch::new(s.include_cursor)
                .label("Include cursor")
                .on_toggle(|s: &mut State| s.include_cursor = !s.include_cursor)
                .build(k),
            Switch::new(s.omit_window_shadow)
                .label("Omit window shadow")
                .on_toggle(|s: &mut State| {
                    s.omit_window_shadow = !s.omit_window_shadow;
                })
                .build(k),
            Switch::new(s.write_sidecar)
                .label("Write JSON sidecar")
                .description("Metadata for scripts and AI agents")
                .on_toggle(|s: &mut State| s.write_sidecar = !s.write_sidecar)
                .build(k),
            Switch::new(s.hide_rune)
                .label("Hide window while capturing")
                .description("Restores the window when capture finishes")
                .on_toggle(|s: &mut State| s.hide_rune = !s.hide_rune)
                .build(k),
        ],
        k,
    )
}

fn capture_card(s: &State, k: &Kit) -> El {
    let title = if s.capturing {
        "Capturing…"
    } else {
        "Take snapshot"
    };
    card(
        vec![
            label("Capture", k),
            row()
                .items_center()
                .gap(10.0)
                .child(
                    Button::new(title)
                        .variant(ButtonVariant::Contrast)
                        .control_size(ControlSize::Large)
                        .disabled(s.capturing)
                        .on_press(|s: &mut State| capture::start_snapshot(s))
                        .build(k)
                        .key("take-snapshot"),
                )
                .child(badge(
                    if s.capturing { "busy" } else { "ready" },
                    if s.capturing {
                        theme::accent_hot()
                    } else {
                        theme::accent()
                    },
                    k,
                )),
            text(&s.status)
                .w_full()
                .wrap()
                .font(k.ty.small)
                .color(k.c.text_base),
            text("For interactive targets, macOS shows its native selection or window picker. Escape cancels the capture.")
                .w_full()
                .wrap()
                .font(k.ty.caption())
                .color(k.c.text_faint),
        ],
        k,
    )
}

fn artifact_card(s: &State, k: &Kit) -> El {
    let mut children = vec![label("Latest artifact", k)];
    if let Some(artifact) = &s.artifact {
        children.push(
            text(capture::artifact_summary_path(&artifact.path))
                .key("artifact-path")
                .font(k.ty.small_medium)
                .color(k.c.text_base),
        );
        let dimensions = match (artifact.width, artifact.height) {
            (Some(width), Some(height)) => format!("{width} × {height} px"),
            _ => "dimensions unavailable".to_string(),
        };
        children.push(
            row()
                .key("artifact-badges")
                .items_center()
                .gap(8.0)
                .child(badge(dimensions, theme::accent(), k))
                .child(badge(format_bytes(artifact.bytes), theme::accent_hot(), k)),
        );
        if let Some(sidecar) = &artifact.sidecar_path {
            children.push(
                text(format!("metadata: {}", sidecar.display()))
                    .key("artifact-sidecar")
                    .font(k.ty.caption())
                    .color(k.c.text_faint),
            );
        }
    } else {
        children.push(
            text("No snapshot yet.")
                .key("artifact-empty")
                .font(k.ty.small)
                .color(k.c.text_faint),
        );
    }
    children.push(row().items_center().gap(8.0).children(vec![
            Button::new("Open artifact")
                .variant(ButtonVariant::Outline)
                .control_size(ControlSize::Small)
                .disabled(s.artifact.is_none())
                .on_press(|s: &mut State| capture::open_artifact(s))
                .build(k),
            Button::new("Open folder")
                .variant(ButtonVariant::Outline)
                .control_size(ControlSize::Small)
                .on_press(|s: &mut State| capture::open_output_folder(s))
                .build(k),
        ]));
    card(children, k)
}

fn agent_card(k: &Kit) -> El {
    let command = capture::agent_command();
    card(
        vec![
            label("Agent interface", k),
            text("The CLI emits a stable JSON envelope with artifact path, bytes, dimensions, target, capture time, backend, and optional sidecar path.")
                .w_full()
                .wrap()
                .font(k.ty.small)
                .color(k.c.text_base),
            text(command)
                .w_full()
                .wrap()
                .font(k.ty.mono)
                .color(k.c.text_accent),
            text("The same core backend already exposes bounded video recording, so future agents can move from snapshots to frame sequences or recordings without replacing the artifact contract.")
                .w_full()
                .wrap()
                .font(k.ty.caption())
                .color(k.c.text_faint),
            Button::new("Copy CLI command")
                .variant(ButtonVariant::Outline)
                .control_size(ControlSize::Small)
                .on_press(move |s: &mut State, tx: &mut Tx| {
                    tx.copy(command);
                    s.status = "Copied agent CLI command".to_string();
                })
                .build(k),
        ],
        k,
    )
}

fn format_bytes(bytes: u64) -> String {
    if bytes >= 1_048_576 {
        format!("{:.1} MiB", bytes as f64 / 1_048_576.0)
    } else if bytes >= 1024 {
        format!("{:.1} KiB", bytes as f64 / 1024.0)
    } else {
        format!("{bytes} B")
    }
}

pub fn view(s: &State, k: &Kit) -> El {
    col()
        .w_full()
        .h_full()
        .min_h(0.0)
        .gap(16.0)
        .px(20.0)
        .pt(36.0)
        .pb(20.0)
        .fill(k.c.page)
        .child(header(s, k))
        .child(
            row()
                .w_full()
                .grow(1.0)
                .min_h(0.0)
                .items_start()
                .gap(16.0)
                .child(
                    col()
                        .w(390.0)
                        .h_full()
                        .min_h(0.0)
                        .shrink()
                        .gap(16.0)
                        .scroll(ScrollSpec::default())
                        .key("capture-target-scroll")
                        .child(target_card(s, k))
                        .child(output_card(s, k)),
                )
                .child(
                    col()
                        .grow(1.0)
                        .flex_basis(0.0)
                        .min_w(0.0)
                        .h_full()
                        .min_h(0.0)
                        .gap(16.0)
                        .scroll(ScrollSpec::default())
                        .key("capture-settings-scroll")
                        .child(capture_card(s, k))
                        .child(options_card(s, k))
                        .child(artifact_card(s, k))
                        .child(agent_card(k)),
                ),
        )
}

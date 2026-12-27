use rune::{App, AppSpec, Cx, El};

use crate::{state::State, theme, view};

fn view_fn(s: &State, cx: &mut Cx<State>) -> El {
    let kit = theme::linear_kit(s.theme.effective(cx.system_dark()));
    view::view(s, &kit)
}

pub fn app() -> App<State> {
    let spec = AppSpec {
        min_size: Some((760.0, 560.0)),
        ..AppSpec::without_init("Open Snap", (980.0, 780.0), view_fn)
    };
    let app = App::new(spec).strict_keys(true);
    let handle = app.handle();
    app.init(move || {
        let mut state = State::new();
        state.attach_handle(handle);
        state
    })
}

#!/usr/bin/env python3
"""Headless screenshot capture for the OpenSnap Rune desktop app.

Rune's ``--snap`` renders the view tree offscreen to PNG, so no window or
Screen Recording permission is needed. RUNE_THEME forces light/dark output.

    python3 e2e/capture.py

Output: e2e/screenshots/{light,dark}/NN-name.png
"""

import argparse
import os
import subprocess
import sys
from pathlib import Path

APP_DIR = Path(__file__).resolve().parent.parent
E2E_DIR = Path(__file__).resolve().parent
SHOTS = E2E_DIR / "screenshots"
BINARY = APP_DIR / "target" / "debug" / "snap-desktop"
SIZE = "1200x800"
SCALE = "1"
AT = "2"


def run(binary: Path, theme: str, name: str) -> bool:
    env = dict(os.environ)
    env["RUNE_THEME"] = theme
    out = SHOTS / theme / f"{name}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    cmd = [
        str(binary),
        "--snap",
        str(out),
        "--at",
        AT,
        "--size",
        SIZE,
        "--scale",
        SCALE,
    ]
    proc = subprocess.run(cmd, env=env, capture_output=True, text=True, timeout=120)
    if proc.returncode != 0 or not out.exists():
        print(f"FAIL {theme}/{name}: rc={proc.returncode}\n{proc.stderr[-1000:]}")
        return False
    print(f"shot {out}")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(
        description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter
    )
    parser.add_argument("--theme", choices=["light", "dark", "both"], default="both")
    parser.add_argument("--scenario", help="run scenarios whose name starts with this")
    args = parser.parse_args()

    if not BINARY.exists():
        sys.exit(f"error: no binary at {BINARY}; run `cargo build` first")

    scenarios = ["00-capture"]
    themes = ["light", "dark"] if args.theme == "both" else [args.theme]
    results = []
    for theme in themes:
        for name in scenarios:
            if args.scenario and not name.startswith(args.scenario):
                continue
            results.append(run(BINARY, theme, name))

    ok = all(results)
    print(f"\n{'PASS' if ok else 'FAIL'}: {sum(results)}/{len(results)} scenarios")
    return 0 if ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

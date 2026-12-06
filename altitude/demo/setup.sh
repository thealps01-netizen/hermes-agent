#!/usr/bin/env bash
# Set up the demo sandbox (.altitude-demo) for recording: the scenario's agents as Hermes profiles,
# the design sandbox's two routines (Morning report, Nightly digest) with their scripts, and the
# project the agents work in. Idempotent; it never touches the design sandbox's data.
# Run from the repo root, with the sandbox app stopped: bash altitude/demo/setup.sh
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo"
home=".altitude-demo/hermes-home"
mkdir -p "$home/cron" "$home/scripts" ".altitude-demo/projects/palette-lab"
for agent in $(node -e "console.log(require('./altitude/demo/scenario.json').agents.join(' '))"); do
  if [ ! -d "$home/profiles/$agent" ]; then
    # A native Windows program: hand it the Windows form of the path (pwd -W), not the MSYS one,
    # which it would read as C:\c\... and write there.
    HERMES_HOME="$(pwd -W)/$home" .venv/Scripts/hermes.exe profile create "$agent" >/dev/null && echo "agent $agent"
  fi
done
# The routines: the design sandbox's jobs, as they are (script jobs, no model calls).
src=".altitude-sandbox/hermes-home"
[ -f "$home/cron/jobs.json" ] || cp "$src/cron/jobs.json" "$home/cron/jobs.json"
cp -n "$src"/scripts/* "$home/scripts/" 2>/dev/null || true
# Nightly digest runs about 10 s in the demo (the design sandbox's takes 75 s), so the video can show
# it running and then its notification.
printf 'import time\nprint("digest start")\ntime.sleep(10)\nprint("digest done")\n' > "$home/scripts/nightly_digest.py"
# The project the agents work in: altitude/demo/project (palettes, CI times, benchmark results and the
# small scripts the scenario's commands run), 48 screenshot names, and a history with a v0.23 tag
# and twelve commits after it for the release notes chat.
proj=.altitude-demo/projects/palette-lab
if [ ! -d "$proj/.git" ]; then
  cp -r altitude/demo/project/. "$proj/"
  mkdir -p "$proj/screenshots"
  for i in $(seq -w 1 48); do : > "$proj/screenshots/shot-$i.png"; done
  g() { git -C "$proj" -c user.name="Palette Lab" -c user.email=lab@example.invalid "$@"; }
  g init -q -b main
  g add -A
  g commit -q -m "Palettes, CI times and the contrast scripts"
  g tag v0.23
  for message in "Add Ink palette draft" "Contrast check covers hint text" "Split screenshots into shards" \
    "Cache pip on Windows CI" "Fix link colour in Day" "Settings palette" "Drop the old Slate notes" \
    "Benchmark: on-disk HNSW" "Shard names keep their order" "Release script reads the tag" \
    "CI: report step times" "Bump version to 0.24"; do
    g commit -q --allow-empty -m "$message"
  done
fi
echo "demo sandbox ready: $(ls "$home/profiles" | tr '\n' ' ')"

#!/usr/bin/env bash
# Set up the demo sandbox (.altitude-demo) for recording: the scenario's agents as Hermes profiles,
# the design sandbox's two routines (Morning report, Nightly digest) with their scripts, and the
# project folder the agents work in. Idempotent; it never touches the design sandbox's data.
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
printf '# Palettes\n\nNight and Day, measured for contrast before release.\n' > .altitude-demo/projects/palette-lab/palettes.md
# Its own repository on a clean main, so the composer's branch chip shows that, not this checkout's.
if [ ! -d .altitude-demo/projects/palette-lab/.git ]; then
  git -C .altitude-demo/projects/palette-lab init -q -b main
  git -C .altitude-demo/projects/palette-lab add -A
  git -C .altitude-demo/projects/palette-lab -c user.name=demo -c user.email=demo@example.invalid commit -q -m "Palette notes"
fi
echo "demo sandbox ready: $(ls "$home/profiles" | tr '\n' ' ')"

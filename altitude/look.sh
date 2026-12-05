#!/usr/bin/env bash
# Switch the Altitude sandbox to another skin and restart it: sets display.skin in the SANDBOX
# config (never the owner's), then the renderer's stored pick, so both agree.
# Usage: bash altitude/look.sh altitude|altitude-day
set -eu
repo="$(cd "$(dirname "$0")/.." && pwd)"
skin="${1:?skin name}"
cd "$repo"
export HOME="$repo/.altitude-sandbox" HERMES_HOME="$(cygpath -m "$repo/.altitude-sandbox/hermes-home" 2>/dev/null || echo "$repo/.altitude-sandbox/hermes-home")"
for v in $(env | grep -oE '^HERMES_[A-Z_]+' | grep -v '^HERMES_HOME$'); do unset "$v"; done
case "$HERMES_HOME" in *altitude-sandbox*) ;; *) echo "refusing: HERMES_HOME is not the sandbox ($HERMES_HOME)"; exit 1 ;; esac
.venv/Scripts/python.exe -m hermes_cli.main config set display.skin "$skin" | tail -1
bash altitude/restart.sh 9333
sleep 15
SKIN="$skin" node altitude/probe.mjs 9333 altitude/steps/look.mjs | tail -1

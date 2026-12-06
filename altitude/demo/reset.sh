#!/usr/bin/env bash
# Build the demo sandbox from scratch and leave it ready to record: stop every app process started from
# this checkout (the design sandbox's too), delete
# .altitude-demo (the demo's own generated data, nothing else), set it up (setup.sh), start the app on
# CDP 9333 with the scenario, close the first-run screens, switch to Altitude Night and seed the chats.
# Run from the repo root: bash altitude/demo/reset.sh
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo"
case "$(pwd -W 2>/dev/null || pwd)" in *hermes-altitude*) ;; *) echo "not in the hermes-altitude checkout"; exit 1 ;; esac
DEMO=1 bash altitude/restart.sh 9333 >/dev/null 2>&1 || true
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -like '*hermes-altitude*' -and \$_.Name -in @('electron.exe','python.exe','node.exe') -and \$_.CommandLine -notlike '*probe.mjs*' -and \$_.CommandLine -notlike '*reset.sh*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -ErrorAction SilentlyContinue }"
sleep 2
rm -rf .altitude-demo
bash altitude/demo/setup.sh
(DEMO=1 bash altitude/restart.sh 9333 >/dev/null 2>&1 &)
for i in $(seq 1 120); do sleep 0.5; curl -s -o /dev/null http://127.0.0.1:9333/json/version && break; done
sleep 2
timeout 200 node altitude/probe.mjs 9333 altitude/steps/wait-connected.mjs | tail -1
timeout 40 node altitude/probe.mjs 9333 altitude/steps/demo-first-run.mjs | tail -1
DEMO=1 SKIN=altitude MODE=dark timeout 60 node altitude/probe.mjs 9333 altitude/steps/look.mjs | tail -1
sleep 2
timeout 40 node altitude/probe.mjs 9333 altitude/steps/demo-first-run.mjs | tail -1
timeout 150 node altitude/probe.mjs 9333 altitude/steps/demo-seed.mjs | tail -5

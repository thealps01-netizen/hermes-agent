#!/usr/bin/env bash
# Restart the Altitude sandbox app: stop only processes started from this checkout, then relaunch.
# Usage (from anywhere): bash altitude/restart.sh [cdp-port]
# DEMO=1 runs the demo sandbox instead (.altitude-demo, altitude/demo/scenario.json; see altitude/sandbox.ts).
set -u
repo="$(cd "$(dirname "$0")/.." && pwd)"
port="${1:-9333}"
# Only processes whose command line names this checkout: the sandbox's Electron, gateway and launcher.
powershell -NoProfile -Command "Get-CimInstance Win32_Process | Where-Object { \$_.CommandLine -like '*hermes-altitude*' -and \$_.Name -in @('electron.exe','python.exe','node.exe') -and \$_.CommandLine -notlike '*probe.mjs*' } | ForEach-Object { Stop-Process -Id \$_.ProcessId -Force -ErrorAction SilentlyContinue; \$_.ProcessId }" | tr '\r\n' ' '
echo "← stopped"
sleep 2
extra=()
[ -n "${DEMO:-}" ] && extra=(--root .altitude-demo --scenario altitude/demo/scenario.json)
cd "$repo" && nohup node altitude/sandbox.ts --cdp-port "$port" "${extra[@]}" > .altitude-sandbox.log 2>&1 &
for i in $(seq 1 60); do
  sleep 1
  curl -s -o /dev/null http://127.0.0.1:"$port"/json/version && { echo "CDP up after ${i}s"; exit 0; }
done
echo "CDP did not come up; see .altitude-sandbox.log"; exit 1

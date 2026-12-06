# Rebuild the desktop app, restart the sandbox on CDP 9333, load SKIN/MODE (default altitude dark),
# send the scripted multi-step turn (steps/send-turn.mjs), and shoot it live at a few moments and
# settled: .altitude-sandbox/shots/<PREFIX>-t<seconds>.png. Run from the repo root.
# Usage: PREFIX=trace bash altitude/trace-run.sh [seconds...]   (default moments: 8 16 24 60)
set -e
PREFIX=${PREFIX:-trace}
SKIN=${SKIN:-altitude}
MODE=${MODE:-dark}
MOMENTS=${*:-8 16 24 60}
if [ -z "$NO_BUILD" ]; then
  (cd apps/desktop && timeout 550 pnpm run build > "$LOCALAPPDATA/hermes/cache/scratch/build.log" 2>&1) || { echo "build failed"; tail -20 "$LOCALAPPDATA/hermes/cache/scratch/build.log"; exit 1; }
  (env -u HERMES_HOME bash altitude/restart.sh 9333 >/dev/null 2>&1 &)
  sleep 5
  for i in $(seq 1 90); do sleep 1; curl -s -o /dev/null http://127.0.0.1:9333/json/version && break; done
  sleep 3
fi
SKIN=$SKIN MODE=$MODE timeout 60 node altitude/probe.mjs 9333 altitude/steps/look.mjs >/dev/null 2>&1
timeout 150 node altitude/probe.mjs 9333 altitude/steps/wait-connected.mjs 2>&1 | tail -1
timeout 60 node altitude/probe.mjs 9333 altitude/steps/send-turn.mjs 2>&1 | tail -1
t0=$(date +%s)
for m in $MOMENTS; do
  now=$(( $(date +%s) - t0 )); [ $m -gt $now ] && sleep $(( m - now ))
  timeout 40 node altitude/probe.mjs 9333 altitude/steps/shot-now.mjs >/dev/null 2>&1
  cp .altitude-sandbox/shots/now.png ".altitude-sandbox/shots/$PREFIX-t$m.png"
  echo "t$m: $(timeout 40 node altitude/probe.mjs 9333 altitude/steps/trace-state.mjs 2>&1 | grep -E '^(head|nodes)' | tr '\n' ' ')"
done

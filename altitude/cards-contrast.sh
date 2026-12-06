#!/usr/bin/env bash
# Agent-card text contrast in one look: select each agent card in turn (altitude/steps/cards-contrast.mjs)
# and print altitude/contrast.py's worst ratio and any failure per card. Run from the repo root.
# Usage: bash altitude/cards-contrast.sh <skin> <dark|light> <name>
set -u
SKIN=$1 MODE=$2 timeout 60 node altitude/probe.mjs 9333 altitude/steps/look.mjs >/dev/null 2>&1
sleep 1
rm -f .altitude-sandbox/shots/cc-"$3"-*
PREFIX=cc-$3 AT=1800 timeout 200 node altitude/probe.mjs 9333 altitude/steps/cards-contrast.mjs >/dev/null 2>&1
for f in .altitude-sandbox/shots/cc-"$3"-*.png; do
  echo "$(basename "$f"): $(.venv/Scripts/python.exe altitude/contrast.py "$f" 2>&1 | grep -E 'worst|FAIL' | tr '\n' ' ')"
done

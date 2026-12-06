#!/usr/bin/env bash
# Record the Altitude demo video end to end: rebuild the demo sandbox (reset.sh), film Day, Slate and
# Ink briefly, then the tour of what is new on Night, and join them with short crossfades into
# .altitude-demo/video/altitude-demo.mp4 (1920x1080, 30 fps, H.264, silent, English captions).
# Each clip is the page's own screencast (CDP; no screen or GPU capture, so the PC stays usable and
# the real mouse never shows) at the window's 1600x900, given Windows 11's rounded corners and set on
# a dark backdrop with a soft shadow (altitude/demo/frame.py makes both stills once); the captions sit
# on the backdrop below the window, never over the app.
# Needs ffmpeg and ffprobe on PATH. Run from the repo root: bash altitude/demo/record.sh
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo"
command -v ffmpeg >/dev/null || { echo "ffmpeg not found on PATH"; exit 1; }
bash altitude/demo/reset.sh
out=.altitude-demo/video
mkdir -p "$out"
probe() { timeout "$1" node altitude/probe.mjs 9333 "$2" 2>&1 | grep -v 'MODULE_TYPELESS\|Reparsing\|eliminate this\|trace-warnings' | tail -3; }
.venv/Scripts/python.exe altitude/demo/frame.py "$out"
# Compose one clip: its frames at 30 fps, cut to the window's rounded shape (mask.png), set on the
# backdrop with its shadow (backdrop.png), its captions drawn below the window (captions.mjs).
compose() {
  node altitude/demo/captions.mjs "$1" > "$1/filter.txt"
  ffmpeg -y -loglevel error -f concat -safe 0 -i "$1/frames.txt" -i "$out/mask.png" -loop 1 -i "$out/backdrop.png" \
    -/filter_complex "$1/filter.txt" -map "[out]" -shortest -c:v libx264 -crf 17 -preset medium -r 30 "$2"
}
clips=()
for look in "altitude light day Altitude · Day" "altitude-black dark slate Altitude · Slate" "altitude-ink light ink Altitude · Ink" "altitude dark night"; do
  set -- $look
  skin=$1 mode=$2 clip=$3; shift 3
  DEMO=1 SKIN=$skin MODE=$mode probe 60 altitude/steps/look.mjs
  sleep 2
  probe 60 altitude/steps/demo-stage.mjs
  CLIP=$clip LABEL="$*" probe 300 altitude/steps/demo-record.mjs
  compose "$out/$clip" "$out/$clip.mp4"
  clips+=("$out/$clip.mp4")
done
# Join with 0.4 s crossfades; each offset is the running length minus the fades so far.
inputs=() filter="" last="[0:v]" offset=0 fade=0.4
for i in "${!clips[@]}"; do inputs+=(-i "${clips[$i]}"); done
for i in "${!clips[@]}"; do
  [ "$i" -eq 0 ] && continue
  len=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "${clips[$((i-1))]}")
  offset=$(node -e "console.log((${offset} + ${len} - ${fade}).toFixed(3))")
  filter+="${last}[$i:v]xfade=transition=fade:duration=${fade}:offset=${offset}[v$i];"
  last="[v$i]"
done
ffmpeg -y -loglevel error "${inputs[@]}" -filter_complex "${filter%;}" -map "$last" \
  -c:v libx264 -crf 18 -preset medium -pix_fmt yuv420p -movflags +faststart "$out/altitude-demo.mp4"
echo "video: $out/altitude-demo.mp4 ($(ffprobe -v error -show_entries format=duration -of csv=p=0 "$out/altitude-demo.mp4") s)"

#!/usr/bin/env bash
# Record the Altitude demo video end to end: rebuild the demo sandbox (reset.sh), film Day, Slate and
# Ink briefly, then the tour of what is new on Night, and join them with short crossfades into
# .altitude-demo/video/altitude-demo.mp4 (1760x990, 30 fps, H.264, silent, English captions).
# Needs ffmpeg on PATH. Run from the repo root: bash altitude/demo/record.sh
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo"
command -v ffmpeg >/dev/null || { echo "ffmpeg not found on PATH"; exit 1; }
bash altitude/demo/reset.sh
out=.altitude-demo/video
mkdir -p "$out"
probe() { timeout "$1" node altitude/probe.mjs 9333 "$2" 2>&1 | grep -v 'MODULE_TYPELESS\|Reparsing\|eliminate this\|trace-warnings' | tail -3; }
clips=()
for look in "altitude light day Altitude · Day" "altitude-black dark slate Altitude · Slate" "altitude-ink light ink Altitude · Ink" "altitude dark night"; do
  set -- $look
  skin=$1 mode=$2 clip=$3; shift 3
  DEMO=1 SKIN=$skin MODE=$mode probe 60 altitude/steps/look.mjs
  sleep 2
  probe 60 altitude/steps/demo-stage.mjs
  CLIP=$clip LABEL="$*" probe 240 altitude/steps/demo-record.mjs
  ffmpeg -y -loglevel error -f concat -safe 0 -i "$out/$clip/frames.txt" \
    -vf "fps=30,scale=1760:990:flags=lanczos,format=yuv420p" -c:v libx264 -crf 18 -preset medium "$out/$clip.mp4"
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

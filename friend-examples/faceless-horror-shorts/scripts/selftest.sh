#!/bin/bash
# Pipeline self-test, every style (and the long 16:9 example): new project from the example → voice (or estimated timing) → check → cues → mix →
# contact sheet → a 4 s clip with sound. Prints SELFTEST PASSED.
#   bash selftest.sh              real voice (Kokoro, Hindi)
#   bash selftest.sh --estimate   no voice: estimated timing (faster; tests the pictures and the sound effects only)
set -u
SKILL="$(cd "$(dirname "$0")/.." && pwd)"; PY="$SKILL/scripts/py"
export PATH="$PATH:${HORROR_HOME:-$HOME/.faceless-horror-shorts}/bin"
T="$HOME/horror-shorts/_selftest"; rm -rf "$T"; mkdir -p "$T"; LOG="$T/selftest.log"; : > "$LOG"
VOICE=1; [ "${1:-}" = "--estimate" ] && VOICE=0
fail=0; note() { printf '%-14s %s\n' "$1" "$2"; }
RUNS=""; for d in "$SKILL"/styles/*/; do b=$(basename "$d"); RUNS="$RUNS $b:"; [ -d "$d/long-example" ] && RUNS="$RUNS $b:--long"; done
for r in $RUNS; do
  s=${r%%:*}; fl=${r#*:}; P="$T/$s${fl:+-long}"; t1=$(date +%s)
  bash "$SKILL/scripts/new_video.sh" "$s" "$(basename "$P")" --dir "$T" $fl >> "$LOG" 2>&1 || { note "$s" "FAILED to create (see $LOG)"; fail=1; continue; }
  (
    cd "$P" || exit 1; echo "== $s"
    if [ $VOICE = 1 ]; then bash "$PY" "$SKILL/scripts/voice.py" . || exit 1
    else bash "$PY" "$SKILL/scripts/estimate.py" . || exit 1; fi
    node tools/capture.mjs check | tee review/check.txt; grep -q "CHECK OK" review/check.txt || exit 1
    node tools/capture.mjs cues && bash "$PY" tools/mix.py . || exit 1
    node tools/capture.mjs sheet review/all.jpg 2 8 || exit 1
    node tools/capture.mjs video renders/selftest.mp4 10 14 --draft || exit 1
  ) >> "$LOG" 2>&1
  M="$P/renders/selftest.mp4"
  if [ -f "$M" ]; then
    A=$(ffmpeg -v info -i "$M" -af volumedetect -vn -f null - 2>&1 | awk '/mean_volume/ {printf "%d", $5}')
    if [ "${A:--99}" -gt -50 ]; then note "$(basename "$P")" "ok, $(( $(date +%s) - t1 )) s | sheet: $P/review/all.jpg | clip: $M"; else note "$(basename "$P")" "FAILED: clip silent ($A dB)"; fail=1; fi
  else note "$(basename "$P")" "FAILED (see $LOG)"; fail=1; fi
done
[ $fail = 0 ] && echo "SELFTEST PASSED" || { echo "SELFTEST FAILED. Full log: $LOG"; exit 1; }

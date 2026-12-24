#!/bin/bash
# Pipeline self-test, every style: new project from the example → voice (or estimated timing) → check → cues → mix →
# background sounds planned → contact sheet → a 4 s clip with sound → the same project as a long 16:9 video with English captions: check + a 4 s clip
# → the spiritual_tabla music → the render-on-my-PC kit (kit.py: KIT OK and its files).
# Prints SELFTEST PASSED.
#   bash selftest.sh              real voice (Kokoro, Hindi)
#   bash selftest.sh --estimate   no voice: estimated timing (faster; tests the pictures and the sound effects only)
set -u
SKILL="$(cd "$(dirname "$0")/.." && pwd)"; PY="$SKILL/scripts/py"
export PATH="$PATH:${DIVINE_HOME:-$HOME/.faceless-divine-shorts}/bin"
T="$HOME/divine-tale-shorts/_selftest"; rm -rf "$T"; mkdir -p "$T"; LOG="$T/selftest.log"; : > "$LOG"
VOICE=1; [ "${1:-}" = "--estimate" ] && VOICE=0
fail=0; note() { printf '%-14s %s\n' "$1" "$2"; }
for d in "$SKILL"/styles/*/; do
  s=$(basename "$d"); P="$T/$s"; t1=$(date +%s)
  bash "$SKILL/scripts/new_video.sh" "$s" "$s" --dir "$T" >> "$LOG" 2>&1 || { note "$s" "FAILED to create (see $LOG)"; fail=1; continue; }
  (
    cd "$P" || exit 1; echo "== $s"
    if [ $VOICE = 1 ]; then bash "$PY" "$SKILL/scripts/voice.py" . || exit 1
    else bash "$PY" "$SKILL/scripts/estimate.py" . || exit 1; fi
    node tools/capture.mjs check | tee review/check.txt; grep -q "CHECK OK" review/check.txt || exit 1
    node tools/capture.mjs cues && bash "$PY" tools/mix.py . || exit 1
    bash "$PY" tools/mix.py . --plan | tee review/music.txt; grep -q "chosen from the story" review/music.txt || exit 1
    grep -q "background sounds: [0-9]" review/music.txt || { echo "no background sounds planned (sound.js / cues 'sound')"; exit 1; }
    node tools/capture.mjs sheet review/all.jpg 2 8 || exit 1
    node tools/capture.mjs video renders/selftest.mp4 8 12 --draft || exit 1
    bash "$PY" -c "import json; p='script.json'; j=json.load(open(p, encoding='utf-8')); j['format']='long'; j['captions']='english'; open(p, 'w', encoding='utf-8').write(json.dumps(j, ensure_ascii=False, indent=1))"
    node tools/capture.mjs check | tee review/check-long.txt; grep -q "CHECK OK" review/check-long.txt || exit 1
    node tools/capture.mjs video renders/selftest-long.mp4 8 12 --draft || exit 1
    # the new music + the render-on-my-PC kit
    bash "$PY" -c "import json; p='script.json'; j=json.load(open(p, encoding='utf-8')); j['music']='spiritual_tabla'; open(p, 'w', encoding='utf-8').write(json.dumps(j, ensure_ascii=False, indent=1))"
    node tools/capture.mjs cues && bash "$PY" tools/mix.py . || exit 1
    bash "$PY" "$SKILL/scripts/kit.py" . | tee review/kit.txt; grep -q "KIT OK" review/kit.txt || exit 1
    bash "$PY" -c "import zipfile, sys; n = zipfile.ZipFile('../$s-render-kit.zip').namelist(); need = ['render_local.sh', 'RENDER-ON-MY-PC.txt', 'YOUTUBE_SEO.txt', 'tools/voice.py', 'tools/setup.sh', 'tools/capture.mjs', 'index.html']; miss = [f for f in need if '$s/' + f not in n]; print('kit files ok' if not miss else 'kit misses: ' + ', '.join(miss)); sys.exit(1 if miss else 0)" || exit 1
  ) >> "$LOG" 2>&1
  RC=$?; [ $RC = 0 ] || { note "$s" "FAILED: a step stopped (see the end of $LOG)"; fail=1; continue; }
  M="$P/renders/selftest.mp4"; ML="$P/renders/selftest-long.mp4"
  WH=$(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0 "$ML" 2>/dev/null)
  if [ -f "$M" ] && [ "$WH" != "1920,1080" ]; then note "$s" "FAILED: the 16:9 clip is '${WH:-missing}', not 1920,1080 (see $LOG)"; fail=1
  elif [ -f "$M" ]; then
    A=$(ffmpeg -v info -i "$M" -af volumedetect -vn -f null - 2>&1 | awk '/mean_volume/ {printf "%d", $5}')
    if [ "${A:--99}" -gt -50 ]; then note "$s" "ok, $(( $(date +%s) - t1 )) s | sheet: $P/review/all.jpg | clips: $M, $ML"; else note "$s" "FAILED: clip silent ($A dB)"; fail=1; fi
  else note "$s" "FAILED (see $LOG)"; fail=1; fi
done
[ $fail = 0 ] && echo "SELFTEST PASSED" || { echo "SELFTEST FAILED. Full log: $LOG"; exit 1; }

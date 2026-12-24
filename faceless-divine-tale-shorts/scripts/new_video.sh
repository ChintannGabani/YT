#!/bin/bash
# Start a new video from a style's working example (engine + puppets + shots + script), so it renders straight away.
#   bash new_video.sh <style> <short-name> [--dir <parent>]     → ~/divine-tale-shorts/<short-name>/
#   bash new_video.sh <style> <short-name> --restore <name>-save.zip   the same, then a project saved with save.py on top
#                                                               (a new chat on Claude web, another computer)
#   bash new_video.sh --list                                    the styles
set -eu
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
if [ "${1:-}" = "--list" ]; then for d in "$SKILL"/styles/*/; do echo "$(basename "$d")"; done; exit 0; fi
USAGE="usage: new_video.sh <style> <short-name> [--dir <parent>] [--restore <save.zip>]   (styles: $(ls "$SKILL/styles" | tr '\n' ' '))"
STYLE="${1:?$USAGE}"; NAME="${2:?$USAGE}"; shift 2
PARENT="$HOME/divine-tale-shorts"; RESTORE=""
while [ $# -gt 0 ]; do case "$1" in --dir) PARENT="${2:?}"; shift 2 ;; --restore) RESTORE="${2:?}"; shift 2 ;; *) echo "unknown option $1" >&2; exit 2 ;; esac; done
SRC="$SKILL/styles/$STYLE/example"
[ -d "$SRC" ] || { echo "no style '$STYLE' ($USAGE)" >&2; exit 2; }
[ -z "$RESTORE" ] || [ -f "$RESTORE" ] || { echo "no file $RESTORE" >&2; exit 2; }
DST="$PARENT/$NAME"
[ -e "$DST" ] && { echo "$DST already exists: pick another name" >&2; exit 2; }
mkdir -p "$PARENT"; cp -R "$SRC" "$DST"; chmod -R u+w "$DST"   # the skill folder may be read-only (Claude web)
rm -rf "$DST/renders" "$DST/review" "$DST/data/narration.wav" "$DST/data/mix.wav" "$DST/data/mix_raw.wav"
find "$DST" -name __pycache__ -type d -prune -exec rm -rf {} + 2>/dev/null || true
mkdir -p "$DST/renders" "$DST/review"
[ -n "$RESTORE" ] && bash "$SKILL/scripts/py" "$SKILL/scripts/save.py" --restore "$RESTORE" "$DST"
echo "$DST"
if [ -n "$RESTORE" ]; then echo "restored. Next: voice.py again (the save leaves the sound out), then go on from the plan"
else echo "style: $STYLE. Read $SKILL/styles/$STYLE/STYLE.md, then rewrite script.json + src/shots.js"; fi

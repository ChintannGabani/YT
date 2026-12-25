#!/bin/bash
# One-time setup. Safe to re-run. Prints "All set" when the video pipeline works here.
# Works on a computer (Mac, Linux, Windows with Git Bash) AND in Claude's own sandbox on claude.ai, which reaches only
# package registries (npm, PyPI, Ubuntu) and GitHub: there the voice comes from GitHub and a missing browser from npm.
#   · Node.js 22+, ffmpeg (none? a static build from npm: ffmpeg-static + ffprobe-static), Chrome (none? a Chromium
#     from npm, @sparticuz/chromium, ~75 MB)
#   · the private Python env ~/.faceless-divine-shorts/venv: numpy, scipy, kokoro-onnx; no venv possible? the system
#     Python with --user packages
#   · the Kokoro voice with its Hindi voices (~340 MB, GitHub; copied instead if another faceless skill has it)
# Run it as  bash setup.sh  (uploaded skills lose their execute bits). A render kit carries a copy as tools/setup.sh.
set -u
ok=1; say() { printf '%-12s %s\n' "$1" "$2"; }
export PATH="$HOME/.local/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
SKILL="$(cd "$(dirname "$0")/.." && pwd)"; FH="${DIVINE_HOME:-$HOME/.faceless-divine-shorts}"; VENV="$FH/venv"
CAP="$SKILL/styles/puppet-lamp/example/tools/capture.mjs"; VOICE="$SKILL/scripts/voice.py"
HERE="$(cd "$(dirname "$0")" && pwd)"
KIT=0; [ -f "$HERE/capture.mjs" ] && [ -f "$HERE/voice.py" ] && { KIT=1; CAP="$HERE/capture.mjs"; VOICE="$HERE/voice.py"; }   # run from a render kit's tools/
ROOT=0; [ "$(id -u 2>/dev/null)" = 0 ] && ROOT=1
APT=0; [ $ROOT = 1 ] && command -v apt-get >/dev/null && APT=1     # a cloud sandbox run as root: Ubuntu's own packages
aptget() { [ $APT = 1 ] || return 1; DEBIAN_FRONTEND=noninteractive apt-get install -y -q "$@" >/dev/null 2>&1 || { apt-get update -q >/dev/null 2>&1; DEBIAN_FRONTEND=noninteractive apt-get install -y -q "$@" >/dev/null 2>&1; }; }
mkdir -p "$FH"

# ── Node.js 22+ ──
NODE_V=$(node -v 2>/dev/null | sed 's/v//' | cut -d. -f1)
if { [ -z "$NODE_V" ] || [ "$NODE_V" -lt 22 ]; } && [ $ROOT = 1 ] && command -v npm >/dev/null; then
  echo "Node.js ${NODE_V:-missing}: installing Node.js 22 from npm..."; npm install -g node@22 >/dev/null 2>&1; hash -r
  NODE_V=$(node -v 2>/dev/null | sed 's/v//' | cut -d. -f1)
fi
if [ -n "$NODE_V" ] && [ "$NODE_V" -ge 22 ]; then say node "ok ($(node -v))"; else say node "MISSING or too old: need Node.js 22+ (nodejs.org, or: brew install node)"; ok=0; fi

# ── ffmpeg (none and no apt? a static build from npm into ~/.faceless-divine-shorts/bin, which every script also looks in) ──
export PATH="$PATH:$FH/bin"
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then aptget ffmpeg && echo "installed ffmpeg (apt)"; hash -r; fi
if { ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; } && command -v npm >/dev/null && command -v node >/dev/null; then
  case "$(uname -s)" in Linux|Darwin)
    echo "no ffmpeg here: installing a static ffmpeg from npm (ffmpeg-static + ffprobe-static, about a minute)..."
    mkdir -p "$FH/ffmpeg" "$FH/bin"; [ -f "$FH/ffmpeg/package.json" ] || echo '{ "private": true }' > "$FH/ffmpeg/package.json"
    (cd "$FH/ffmpeg" && npm install --no-audit --no-fund --loglevel=error ffmpeg-static@5 ffprobe-static@3 >/dev/null 2>&1)
    FF=$(cd "$FH/ffmpeg" && node -e "process.stdout.write(require('ffmpeg-static') || '')" 2>/dev/null)
    FP=$(cd "$FH/ffmpeg" && node -e "process.stdout.write(require('ffprobe-static').path || '')" 2>/dev/null)
    [ -n "$FF" ] && [ -f "$FF" ] && chmod +x "$FF" 2>/dev/null && ln -sf "$FF" "$FH/bin/ffmpeg"
    [ -n "$FP" ] && [ -f "$FP" ] && chmod +x "$FP" 2>/dev/null && ln -sf "$FP" "$FH/bin/ffprobe"
    PL=$(node -p process.platform 2>/dev/null); [ -n "$PL" ] && find "$FH/ffmpeg/node_modules/ffprobe-static/bin" -mindepth 1 -maxdepth 1 ! -name "$PL" -exec rm -rf {} + 2>/dev/null   # other systems' copies
    hash -r;;
  esac
fi
if command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264; then say ffmpeg ok
elif command -v ffmpeg >/dev/null; then say ffmpeg "BROKEN: this ffmpeg has no libx264 (H.264) encoder, or ffprobe is missing"; ok=0
else say ffmpeg "MISSING (brew install ffmpeg · winget install ffmpeg · sudo apt install ffmpeg)"; ok=0; fi

# ── Chrome: the one capture.mjs will use; none? a Chromium from npm ──
CH=""
if [ -n "$NODE_V" ] && [ "$NODE_V" -ge 22 ]; then
  CH=$(node "$CAP" chrome 2>/dev/null | sed -n 's/^CHROME //p')
  if { [ -z "$CH" ] || [ "$CH" = NONE ]; } && command -v npm >/dev/null; then
    echo "no Chrome on this computer: installing a Chromium from npm (@sparticuz/chromium, ~75 MB)..."
    mkdir -p "$FH/chromium"; [ -f "$FH/chromium/package.json" ] || echo '{ "private": true }' > "$FH/chromium/package.json"
    (cd "$FH/chromium" && npm install --no-audit --no-fund --loglevel=error @sparticuz/chromium@158 >/dev/null 2>&1)
    CH=$(node "$CAP" chrome 2>/dev/null | sed -n 's/^CHROME //p')
    if [ -n "$CH" ] && [ "$CH" != NONE ] && command -v ldd >/dev/null && ldd "$CH" 2>/dev/null | grep -q "not found"; then   # its system libraries
      aptget $(for p in libnss3 libnspr4 libatk1.0-0 libatk1.0-0t64 libatk-bridge2.0-0 libatk-bridge2.0-0t64 libcups2 libcups2t64 libdrm2 libxkbcommon0 \
        libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libpango-1.0-0 libcairo2 libasound2 libasound2t64 libx11-xcb1 libxshmfence1 \
        libexpat1 libdbus-1-3 fonts-liberation; do apt-cache show "$p" >/dev/null 2>&1 && echo "$p"; done)
      ldd "$CH" 2>/dev/null | grep -q "not found" && { say chrome "BROKEN: $CH misses system libraries: $(ldd "$CH" | grep 'not found' | awk '{print $1}' | tr '\n' ' ')"; CH=BROKEN; ok=0; }
    fi
  fi
fi
if [ -n "$CH" ] && [ "$CH" != NONE ] && [ "$CH" != BROKEN ]; then say chrome "ok ($CH)"
elif [ "$CH" != BROKEN ]; then say chrome "MISSING (install Google Chrome from google.com/chrome, or set CHROME=/path/to/chrome)"; ok=0; fi

# ── Python env ──
PYBIN=""; for p in python3.12 python3.11 python3.10 python3 python "py -3"; do $p -c "import sys; assert sys.version_info >= (3, 10)" >/dev/null 2>&1 && PYBIN=$p && break; done   # Windows: python / py -3
# a computer that already has the faceless-shorts skill: reuse its Kokoro files instead of downloading them again
for o in "$HOME/.faceless-shorts" "$HOME/.faceless-plant-shorts"; do
  if [ -f "$o/kokoro/kokoro-v1.0.onnx" ] && [ -f "$o/kokoro/voices-v1.0.bin" ] && [ ! -f "$FH/kokoro/kokoro-v1.0.onnx" ]; then mkdir -p "$FH/kokoro"; cp -L "$o/kokoro/"* "$FH/kokoro/" 2>/dev/null; fi
done
# a venv left half-made (no pip, and no uv to fill it: a cut-off call, or a Python without ensurepip) would shadow the
# system Python and stay broken: start it again
if [ -x "$VENV/bin/python" ] && ! command -v uv >/dev/null && ! "$VENV/bin/python" -m pip --version >/dev/null 2>&1; then rm -rf "${VENV:?}"; fi
if [ ! -x "$VENV/bin/python" ] && [ ! -x "$VENV/Scripts/python.exe" ]; then
  echo "building the Python env in $VENV (a few minutes)..."
  if command -v uv >/dev/null; then uv venv --python 3.11 "$VENV" >/dev/null 2>&1 || uv venv "$VENV" >/dev/null 2>&1
  elif [ -n "$PYBIN" ]; then $PYBIN -m venv "$VENV" >/dev/null 2>&1 || rm -rf "${VENV:?}"; fi
  [ -x "$VENV/bin/python" ] || [ -x "$VENV/Scripts/python.exe" ] || rm -rf "${VENV:?}"   # a half-made venv (no ensurepip) would shadow the system Python
fi
PY="$VENV/bin/python"; [ -x "$PY" ] || PY="$VENV/Scripts/python.exe"
SYSPY=0
if [ ! -x "$PY" ]; then PY=$(command -v python3 || command -v python); SYSPY=1; fi   # no venv here: the system Python + --user packages
PKGS="numpy scipy kokoro-onnx"; CHECK="import numpy, scipy, onnxruntime, kokoro_onnx"
if [ -n "$PY" ] && "$PY" -c "import sys; assert sys.version_info >= (3, 10)" 2>/dev/null; then
  if ! "$PY" -c "$CHECK" 2>/dev/null; then
    if [ $SYSPY = 0 ] && command -v uv >/dev/null; then uv pip install --python "$PY" -q $PKGS >/dev/null 2>&1
    elif [ $SYSPY = 0 ]; then "$PY" -m pip install -q --upgrade pip >/dev/null 2>&1; "$PY" -m pip install -q $PKGS >/dev/null 2>&1
    else "$PY" -m pip install -q --user $PKGS >/dev/null 2>&1 || "$PY" -m pip install -q --user --break-system-packages $PKGS >/dev/null 2>&1 || "$PY" -m pip install -q --break-system-packages $PKGS >/dev/null 2>&1; fi
  fi
  if "$PY" -c "$CHECK" 2>/dev/null; then say python-env "ok ($([ $SYSPY = 1 ] && echo "system Python $PY" || echo "$VENV"))"; else say python-env "BROKEN: run  $PY -m pip install $PKGS"; ok=0; fi
  if "$PY" "$VOICE" --download >/dev/null 2>&1; then say voice "ok (Kokoro, $FH/kokoro)"
  else say voice "model download FAILED (GitHub not reachable? re-run setup.sh; meanwhile captions-only or the user's own recording work)"; ok=0; fi
else say python-env "MISSING: install Python 3.10+ (python.org) or uv (docs.astral.sh/uv)"; ok=0; fi
[ $KIT = 0 ] && chmod +x "$SKILL"/scripts/*.sh "$SKILL"/scripts/py 2>/dev/null
[ -d /mnt/user-data ] && say where "Claude web sandbox: projects in ~/divine-tale-shorts, deliver to /mnt/user-data/outputs (SKILL.md, 'Where am I?')"
[ $ok = 1 ] && echo "All set" || { echo "Fix the MISSING items above, then run setup.sh again."; exit 1; }

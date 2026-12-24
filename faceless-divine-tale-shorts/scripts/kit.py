"""The "render on my PC" kit: the finished project in one small zip that the user unzips on their own computer and
renders there with ONE line (bash render_local.sh): the voice, the sound, the 1080p film, the cover and the YouTube
text. Claude web then only plans and writes the film (no voice, no render), which costs far fewer messages.

  scripts/py scripts/kit.py <proj> [--keep-voice] [--no-check]

  · checks the project first (node tools/capture.mjs check must say CHECK OK; data/lines.json is estimated if missing)
  · writes YOUTUBE_SEO.txt (title, description with chapters, sources, hashtags, tags; the chapter times are estimates
    until render_local.sh rewrites the file with the real ones)
  · zips <name>/ = the project (no renders, no review frames, no sound files) + tools/ (voice, estimate, mix, capture,
    deliver, setup) + render_local.sh + RENDER-ON-MY-PC.txt + YOUTUBE_SEO.txt  →  <proj>/../<name>-render-kit.zip
  · --keep-voice: keep data/narration.wav + data/lines.json (the user's own recording, already timed)
  · on Claude web: copies the zip to /mnt/user-data/outputs/
Prints KIT OK <zip> or what is wrong.
"""
import argparse, json, os, shutil, subprocess, sys, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUTS = Path(os.environ.get('DIVINE_OUTPUTS', '/mnt/user-data/outputs'))
SKIP_DIRS = {'renders', 'review', '__pycache__', 'node_modules', '.git'}

RENDER_SH = r'''#!/bin/bash
# Makes this video on your own computer (Mac, Linux, or Windows with Git Bash):   bash render_local.sh
# It installs what is missing the first time, then: the voice, the sound, the 1080p film, the cover, the YouTube text.
# Stopped (Ctrl+C, a restart)? Run the same line again: it goes on from the finished parts.
#   bash render_local.sh --new-voice     make the voice again (after you changed words in script.json)
#   bash render_local.sh --jobs 2        how many browsers draw side by side (default: from your CPU cores)
set -eu
cd "$(dirname "$0")"
NAME="__NAME__"; COVER="__COVER__"; NEWVOICE=0; JOBS=""
while [ $# -gt 0 ]; do case "$1" in --new-voice) NEWVOICE=1; shift ;; --jobs) JOBS="${2:?}"; shift 2 ;; *) echo "unknown option $1"; exit 2 ;; esac; done
if [ -z "$JOBS" ]; then
  C=$(nproc 2>/dev/null || sysctl -n hw.ncpu 2>/dev/null || echo "${NUMBER_OF_PROCESSORS:-2}")
  JOBS=$(( C > 7 ? 6 : (C > 1 ? C - 1 : 1) ))
fi
PY="bash tools/py"
echo; echo "== 1/5  checking this computer (the first time it installs what is missing: 5-15 minutes) =="
bash tools/setup.sh
echo; echo "== 2/5  the voice =="
VOICE=$($PY -c "import json; print(json.load(open('script.json', encoding='utf-8')).get('voice', 'hm_omega'))")
if [ "$VOICE" = "none" ]; then $PY tools/estimate.py . ; rm -f data/narration.wav
elif [ -f data/narration.wav ] && [ $NEWVOICE = 0 ]; then echo "using data/narration.wav (run with --new-voice to make it again)"
else $PY tools/voice.py . ; fi
echo; echo "== 3/5  sound and music =="
node tools/capture.mjs cues
$PY tools/mix.py .
echo; echo "== 4/5  drawing the film in 1080p with $JOBS browsers (this is the long step) =="
node tools/capture.mjs render "renders/$NAME.mp4" --mb 0 --jobs "$JOBS"
[ -f "renders/$NAME.mp4" ] || { echo "No film was made: see the lines above, then run  bash render_local.sh  again."; exit 1; }
echo; echo "== 5/5  cover + YouTube text =="
$PY tools/deliver.py . "renders/$NAME.mp4" --cover "$COVER" || true
cp "renders/$NAME-upload.txt" YOUTUBE_SEO.txt 2>/dev/null || true
echo
echo "DONE:"
echo "  video:        renders/$NAME.mp4"
echo "  cover:        renders/$NAME-cover.jpg"
echo "  YouTube text: YOUTUBE_SEO.txt (title, description with chapters, tags)"
'''

HOWTO = '''HOW TO MAKE THIS VIDEO ON YOUR COMPUTER
"{title}"
{fmt}, 1080p, about {mins} with sound and music

WHAT YOU NEED (all free; Mac, Linux, or Windows with Git Bash)
  - Node.js 22 or newer ...... nodejs.org
  - Python 3.10 or newer ..... python.org
  - Google Chrome ............ google.com/chrome
  - ffmpeg ................... Mac: brew install ffmpeg   Windows: winget install ffmpeg   Linux: sudo apt install ffmpeg
  - Windows only: Git Bash ... git-scm.com
  (If ffmpeg or Chrome is missing, the first run tries to get a copy by itself.)

STEPS
  1. Unzip this file.
  2. Open a terminal in the unzipped folder "{name}".
     Windows: right-click the folder > "Open Git Bash here".
  3. Type this and press Enter:
        bash render_local.sh
  4. Wait. It shows each step. The first time it also installs the voice (about 340 MB, only once).
     You can stop it any time with Ctrl+C. Run the same line again later: it goes on from where it stopped.

WHAT YOU GET
  renders/{name}.mp4 ........ the video (1080p)
  renders/{name}-cover.jpg .. a cover picture
  YOUTUBE_SEO.txt ............ title, description (with chapters), tags, hashtags: copy them into YouTube

HOW LONG
  Setup the first time: 5-15 minutes. Then the drawing takes about {est} on a 4-core computer
  (more cores = faster; it uses several browsers side by side).

CHANGE SOMETHING
  Change words in script.json ("text" of a line), then:  bash render_local.sh --new-voice
  Computer low on memory, or busy?  Use one browser:  bash render_local.sh --jobs 1
'''


def fmt_min(s):
    m = s / 60
    return f'{s:.0f} seconds' if s < 90 else f'{m:.0f} minutes' if m < 90 else f'{m / 60:.1f} hours'


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project'); ap.add_argument('--keep-voice', action='store_true'); ap.add_argument('--no-check', action='store_true')
    a = ap.parse_args()
    P = Path(a.project).resolve(); S = json.loads((P / 'script.json').read_text(encoding='utf-8')); name = P.name
    py = [sys.executable]
    if a.keep_voice and not ((P / 'data/narration.wav').exists() and (P / 'data/lines.json').exists()): sys.exit('--keep-voice: data/narration.wav or data/lines.json is missing')
    if not (P / 'data/lines.json').exists(): subprocess.run(py + [str(HERE / 'estimate.py'), str(P)], check=True)   # timing for the check
    if not a.no_check:
        r = subprocess.run(['node', 'tools/capture.mjs', 'check'], cwd=P, capture_output=True, text=True)
        if 'CHECK OK' not in r.stdout: sys.exit('the project does not pass the check:\n' + '\n'.join(r.stdout.splitlines()[-15:]) + r.stderr[-800:])
    sys.path.insert(0, str(HERE)); import deliver
    seo = deliver.upload_text(P, S)[0]
    J = json.loads((P / 'data/lines.json').read_text()); dur = float(J.get('duration', 60))
    if J.get('estimated') and S.get('chapters'):
        seo += '\n(The chapter times above are estimates: render_local.sh writes this file again with the real times.)\n'
    (P / 'YOUTUBE_SEO.txt').write_text(seo, encoding='utf-8')
    long = deliver.is_long(S)
    est = fmt_min(dur * 30 * 0.6 / 3 * 1.1)   # measured: ~0.6 s a frame per browser, 3 browsers on 4 cores, +10% joins
    files = {
        'render_local.sh': RENDER_SH.replace('__NAME__', name).replace('__COVER__', str(S.get('cover', 12))),
        'RENDER-ON-MY-PC.txt': HOWTO.format(title=S.get('title', name), name=name, mins=fmt_min(dur), est=est,
                                            fmt='A long video, 16:9' if long else 'A Short, 9:16'),
    }
    tools = {'voice.py': HERE / 'voice.py', 'estimate.py': HERE / 'estimate.py', 'deliver.py': HERE / 'deliver.py',
             'setup.sh': HERE / 'setup.sh', 'py': HERE / 'py'}
    out = P.parent / f'{name}-render-kit.zip'; n = 0
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in sorted(P.rglob('*')):
            rel = f.relative_to(P)
            if f.is_dir() or rel.parts[0] in SKIP_DIRS or any(p in SKIP_DIRS or p.endswith('.parts') for p in rel.parts): continue
            if f.suffix == '.wav' and not (a.keep_voice and rel.as_posix() == 'data/narration.wav'): continue
            if f.suffix == '.zip' or rel.as_posix() in files: continue
            z.write(f, f'{name}/{rel.as_posix()}'); n += 1
        for k, src in tools.items(): z.write(src, f'{name}/tools/{k}'); n += 1
        for k, txt in files.items():
            zi = zipfile.ZipInfo(f'{name}/{k}'); zi.external_attr = (0o755 if k.endswith('.sh') else 0o644) << 16
            zi.compress_type = zipfile.ZIP_DEFLATED; z.writestr(zi, txt); n += 1
        for d in ('renders/', 'review/'): z.writestr(f'{name}/{d}', '')
    mb = out.stat().st_size / 1e6
    if OUTS.is_dir(): shutil.copyfile(out, OUTS / out.name); out = OUTS / out.name
    print(f'{out}  ({n} files, {mb:.1f} MB; film {fmt_min(dur)}, about {est} to draw on a 4-core computer)')
    print(f'YouTube text (estimated times): {P / "YOUTUBE_SEO.txt"}')
    print('KIT OK')


if __name__ == '__main__':
    main()

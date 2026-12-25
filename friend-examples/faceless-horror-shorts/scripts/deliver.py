"""Hand the finished video over: check it, save the cover and the upload text next to it, and on Claude web put the
files where the user can download them.

  scripts/py scripts/deliver.py <proj> renders/<name>.mp4 [--cover <seconds>] [--max-mb 24]

  · checks the MP4: 1080x1920 (a Short) or 1920x1080 / 1280x720 (a long video), has sound that isn't silent, about as long as the voice
  · size: over --max-mb (default 24 on Claude web, where a file over 30 MB can't be downloaded; no limit on a computer)
    → a smaller copy replaces it (one re-encode, sound kept)
  · <name>-cover.jpg: the frame at --cover seconds (default: script.json "cover", else 8: pick a frame with the title strip or the ghost half-seen)
  · <name>-upload.txt, ready to paste: TITLE (script.json "title"), DESCRIPTION ("description": 2-4 sentences you wrote,
    only what the video says, Hindi or Hinglish, ending with the fiction line), TAGS ("tags"), the credits
    of a music file you added (audio/CREDITS.txt), hashtags last ("hashtags")
  · on Claude web: copies the three files to /mnt/user-data/outputs/ (and refreshes <name>-save.zip if one is there)
Prints DELIVER OK or what is wrong.
"""
import argparse, json, os, re, shutil, subprocess, sys
from pathlib import Path

OUTS = Path(os.environ.get('HORROR_OUTPUTS', '/mnt/user-data/outputs'))   # Claude web's download folder
YT_DESC = 5000   # YouTube's description limit (in UTF-8 bytes)
nb = lambda t: len(t.encode('utf-8'))


def probe(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_type,width,height:format=duration', '-of', 'json', str(f)], capture_output=True, text=True)
    j = json.loads(r.stdout or '{}'); st = j.get('streams', [])
    v = next((s for s in st if s.get('codec_type') == 'video'), {}); a = any(s.get('codec_type') == 'audio' for s in st)
    return v.get('width'), v.get('height'), float(j.get('format', {}).get('duration', 0) or 0), a


def loudness(f):
    r = subprocess.run(['ffmpeg', '-v', 'info', '-i', str(f), '-af', 'volumedetect', '-vn', '-f', 'null', '-'], capture_output=True, text=True)
    m = re.search(r'mean_volume:\s*(-?[\d.]+)', r.stderr); return float(m.group(1)) if m else -99.0


def shrink(f, mb, dur):
    kb = max(600, int(mb * 8e6 * 0.93 / dur / 1000) - 160); tmp = f.with_suffix('.small.mp4')
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), '-c:v', 'libx264', '-preset', 'medium', '-b:v', f'{kb}k', '-maxrate', f'{int(kb * 1.3)}k',
                        '-bufsize', f'{kb * 2}k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(tmp)], capture_output=True, text=True)
    if r.returncode: raise SystemExit('ffmpeg: ' + r.stderr[-300:])
    tmp.replace(f)


def upload_text(P, S):
    src = []
    for s in S.get('sources', []):
        u = re.search(r'https?://[^\s)]+', s)                         # "Name: what it says URL" → "Name: URL"
        src.append('- ' + (f"{s.split(':', 1)[0].strip()}: {u.group(0).rstrip('.,;')}" if u and ':' in s[:u.start()] else s.strip()))
    cred = (P / 'audio' / 'CREDITS.txt').read_text().strip() if (P / 'audio' / 'CREDITS.txt').exists() else ''
    desc = (S.get('description') or '').strip() or '(WRITE 2-4 SENTENCES: only what the video says)'
    tags = S.get('hashtags') or '#shorts #horrorstories #hindihorror #bhootkikahani'
    if isinstance(tags, list): tags = ' '.join(t if t.startswith('#') else '#' + t for t in tags)
    def body(cred):
        b = [desc] + (['Based on (folk beliefs):\n' + '\n'.join(src)] if src else []) + (['Music (free licence, thank you!):\n' + cred] if cred else []) + [tags]
        return '\n\n'.join(b).replace('<', '(').replace('>', ')')   # YouTube refuses < and > in a description
    # YouTube's description limit is 5000 bytes: shorten the credits step by step if needed
    # (1) drop the licence links, keeping the licence names; (2) drop the file-page links too, keeping "via <library>")
    full = body(cred)
    if nb(full) > YT_DESC and cred:
        cred = re.sub(r' \((?:https?://)?creativecommons\.org/[^)]*\)', '', cred); full = body(cred)
    if nb(full) > YT_DESC and cred:
        cred = re.sub(r'(via [^:\n]+): https?://\S+', r'\1', cred); full = body(cred)
    kw = S.get('tags') or []; kw = ', '.join(kw) if isinstance(kw, list) else str(kw)
    return f"TITLE\n{S.get('title', '')}\n\nDESCRIPTION\n{full}\n" + (f"\nTAGS (YouTube Studio → Show more → Tags)\n{kw}\n" if kw else ''), not S.get('description')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project'); ap.add_argument('video'); ap.add_argument('--cover', type=float, default=None)
    ap.add_argument('--max-mb', type=float, default=24 if OUTS.is_dir() else 0)
    a = ap.parse_args()
    P = Path(a.project).resolve(); V = Path(a.video); V = V if V.is_absolute() else (P / V if (P / V).exists() else V.resolve())
    if not V.is_file(): sys.exit(f'no video at {V}')
    S = json.loads((P / 'script.json').read_text()); problems = []
    w, h, dur, has_audio = probe(V)
    want = [(1920, 1080), (1280, 720)] if S.get('format') == 'long' else [(1080, 1920), (720, 1280)]
    if (w, h) not in want: problems.append(f'size is {w}x{h}, not ' + ' or '.join(f'{a}x{b}' for a, b in want))
    d = (S.get('description') or '')
    if d and not re.search(r'काल्पनिक|fiction|kalpanik', d, re.I): problems.append('the description has no fiction line ("यह कहानी काल्पनिक है ...")')
    if not has_audio: problems.append('no sound track')
    elif loudness(V) < -50: problems.append('the sound is silent')
    lines = P / 'data' / 'lines.json'
    if lines.exists():
        vo = json.loads(lines.read_text()).get('duration', 0)
        if vo and abs(dur - vo) > 1.5: problems.append(f'video is {dur:.1f} s but the voice is {vo:.1f} s')
    mb = V.stat().st_size / 1e6
    if a.max_mb and mb > a.max_mb:
        print(f'{mb:.1f} MB is over {a.max_mb:.0f} MB: making a smaller copy...'); shrink(V, a.max_mb, dur); mb = V.stat().st_size / 1e6
    name = V.stem; cover = V.with_name(f'{name}-cover.jpg'); up = V.with_name(f'{name}-upload.txt')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(min(a.cover if a.cover is not None else float(S.get('cover', 8)), max(0.0, dur - 0.1))), '-i', str(V), '-frames:v', '1', '-q:v', '2', str(cover)], check=True)
    txt, no_desc = upload_text(P, S)
    if not up.exists() or not no_desc: up.write_text(txt)   # a hand-written upload text stays until script.json has a description
    out = [V, cover, up]
    if OUTS.is_dir():
        for f in out: shutil.copyfile(f, OUTS / f.name)
        if (OUTS / f'{P.name}-save.zip').exists():
            sys.path.insert(0, str(Path(__file__).parent)); import save; save.save(P, OUTS / f'{P.name}-save.zip')
        out = [OUTS / f.name for f in out]
    print(f'video: {out[0]}  ({dur:.1f} s, {mb:.1f} MB)'); print(f'cover: {out[1]}'); print(f'upload text: {out[2]}')
    if len(S.get('title', '')) > 100: problems.append(f'the title is {len(S["title"])} characters: YouTube allows 100')
    dl = nb(up.read_text().split('DESCRIPTION\n', 1)[-1].rstrip('\n'))
    if dl > YT_DESC: problems.append(f'the description is {dl} bytes: YouTube allows {YT_DESC}; shorten "description" or the sources')
    if '(WRITE 2-4 SENTENCES' in up.read_text(): problems.append(f'no description yet: add "description" to script.json and run this again, or write it in {up.name}')
    if problems: print('CHECK: ' + '; '.join(problems)); sys.exit(1)
    print('DELIVER OK')


if __name__ == '__main__':
    main()

"""Hand the finished video over: check it, save the cover and the upload text next to it, and on Claude web put the
files where the user can download them.

  scripts/py scripts/deliver.py <proj> renders/<name>.mp4 [--cover <seconds>] [--max-mb 24]

  · checks the MP4: 1080x1920 (a Short) or 1920x1080 (a long video: script.json "format": "long"), has sound that
    isn't silent, about as long as the voice
  · size: over --max-mb (default 24 on Claude web, where a file over 30 MB can't be downloaded; no limit on a computer)
    → a smaller copy replaces it (one re-encode, sound kept; a long video that would get too few bits goes down to 720p)
  · <name>-cover.jpg: the frame at --cover seconds (pick a bright frame with the title plate or a god; default 12);
    for a long video it is 1280x720, the size YouTube wants for a thumbnail
  · <name>-upload.txt, ready to paste: TITLE (script.json "title"), DESCRIPTION ("description": 2-4 sentences you wrote,
    only what the video says, Hindi or Hinglish; then the chapters with their real times, from "chapters": [[line,
    "name"], ...], for a long video; then "sources", the credits of a music file you added (audio/CREDITS.txt), the
    "hashtags"), TAGS ("tags": 15-20 search words for YouTube's Tags box, 500 characters at most)
  · --text-only: no video yet: writes only YOUTUBE_SEO.txt in the project (times from data/lines.json, estimated or
    real), for the "render on my PC" kit
  · on Claude web: copies the three files to /mnt/user-data/outputs/ (and refreshes <name>-save.zip if one is there)
Prints DELIVER OK or what is wrong.
"""
import argparse, json, os, re, shutil, subprocess, sys
from pathlib import Path

OUTS = Path(os.environ.get('DIVINE_OUTPUTS', '/mnt/user-data/outputs'))   # Claude web's download folder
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


def shrink(f, mb, dur, long=False):
    kb = max(600, int(mb * 8e6 * 0.93 / dur / 1000) - 160); tmp = f.with_suffix('.small.mp4')
    vf = ['-vf', 'scale=1280:720:flags=lanczos'] if long and kb < 2600 else []   # 1080p needs ~2.6 Mbit/s to look clean
    r = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(f), *vf, '-c:v', 'libx264', '-preset', 'medium', '-b:v', f'{kb}k', '-maxrate', f'{int(kb * 1.3)}k',
                        '-bufsize', f'{kb * 2}k', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', str(tmp)], capture_output=True, text=True)
    if r.returncode: raise SystemExit('ffmpeg: ' + r.stderr[-300:])
    tmp.replace(f)


def is_long(S): return str(S.get('format', 'short')).lower() in ('long', '16:9', 'landscape')


def clock(t):
    t = int(round(t)); return f'{t // 3600}:{t // 60 % 60:02d}:{t % 60:02d}' if t >= 3600 else f'{t // 60}:{t % 60:02d}'


def chapters(P, S):
    """[(seconds, name)] from "chapters": [[line, "name"], ...] and data/lines.json; YouTube's rules: the first at 0:00,
    at least three, each at least 10 s long. -> (list, problem or None)"""
    ch = S.get('chapters') or []
    lf = P / 'data' / 'lines.json'
    if not ch or not lf.exists(): return [], None
    J = json.loads(lf.read_text()); L = J['lines']
    out = [(0.0 if k == 0 else L[min(int(i), len(L) - 1)]['start'], str(n)) for k, (i, n) in enumerate(ch)]
    ends = [t for t, _ in out[1:]] + [J.get('duration', L[-1]['end'])]
    if len(out) < 3: return out, f'YouTube shows chapters only with 3 or more ({len(out)} given)'
    short = [n for (t, n), e in zip(out, ends) if e - t < 10]
    return out, (f'chapters shorter than 10 s (YouTube then shows none): {", ".join(short)}' if short else None)


def tag_line(S):
    tags = [str(t).strip().lstrip('#') for t in (S.get('tags') or []) if str(t).strip()]
    line = ', '.join(tags)
    # YouTube counts the commas too, and 2 more for a tag with a space (it adds quotes)
    size = len(line) + sum(2 for t in tags if ' ' in t)
    return line, size


def upload_text(P, S):
    src = []
    for s in S.get('sources', []):
        u = re.search(r'https?://[^\s)]+', s)                         # "Name: what it says URL" → "Name: URL"
        src.append('- ' + (f"{s.split(':', 1)[0].strip()}: {u.group(0).rstrip('.,;')}" if u and ':' in s[:u.start()] else s.strip()))
    cred = (P / 'audio' / 'CREDITS.txt').read_text().strip() if (P / 'audio' / 'CREDITS.txt').exists() else ''
    desc = (S.get('description') or '').strip() or '(WRITE 2-4 SENTENCES: only what the video says)'
    tags = S.get('hashtags') or ('#hindustories #sanatandharma #mythology #bhakti #kahani' if is_long(S) else '#shorts #hindustories #sanatandharma #mythology #bhakti')
    if isinstance(tags, list): tags = ' '.join(t if t.startswith('#') else '#' + t for t in tags)
    ch, _ = chapters(P, S)
    chap = ['Chapters:\n' + '\n'.join(f'{clock(t)} {n}' for t, n in ch)] if ch else []
    def body(cred):
        b = [desc] + chap + (['Sources:\n' + '\n'.join(src)] if src else []) + (['Music (free licence, thank you!):\n' + cred] if cred else []) + [tags]
        return '\n\n'.join(b).replace('<', '(').replace('>', ')')   # YouTube refuses < and > in a description
    # YouTube's description limit is 5000 bytes: shorten the credits step by step if needed
    # (1) drop the licence links, keeping the licence names; (2) drop the file-page links too, keeping "via <library>")
    full = body(cred)
    if nb(full) > YT_DESC and cred:
        cred = re.sub(r' \((?:https?://)?creativecommons\.org/[^)]*\)', '', cred); full = body(cred)
    if nb(full) > YT_DESC and cred:
        cred = re.sub(r'(via [^:\n]+): https?://\S+', r'\1', cred); full = body(cred)
    tl = tag_line(S)[0] or '(add 15-20 search words to script.json: "tags")'
    return (f"TITLE\n{S.get('title', '')}\n\nDESCRIPTION\n{full}\n\nTAGS (paste into YouTube's Tags box)\n{tl}\n"), not S.get('description')


def text_checks(S, P, problems, notes):
    if len(S.get('title', '')) > 100: problems.append(f'the title is {len(S["title"])} characters: YouTube allows 100')
    _, p = chapters(P, S)
    if p: problems.append(p)
    tl, size = tag_line(S)
    if size > 500: problems.append(f'the tags are {size} characters: YouTube allows 500; drop some')
    if not tl: notes.append('no "tags" in script.json yet (15-20 search words help people find the video)')
    if is_long(S) and not S.get('chapters'): notes.append('a long video: add "chapters" ([[line, "name"], ...], 3 or more, each 10 s or longer)')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('project'); ap.add_argument('video', nargs='?'); ap.add_argument('--cover', type=float, default=12)
    ap.add_argument('--text-only', action='store_true', help='no video: write YOUTUBE_SEO.txt in the project')
    ap.add_argument('--max-mb', type=float, default=24 if OUTS.is_dir() else 0)
    a = ap.parse_args()
    P = Path(a.project).resolve()
    if a.text_only:
        S = json.loads((P / 'script.json').read_text()); problems, notes = [], []
        (P / 'YOUTUBE_SEO.txt').write_text(upload_text(P, S)[0]); text_checks(S, P, problems, notes)
        print(f'{P / "YOUTUBE_SEO.txt"}'); [print('note: ' + n) for n in notes]
        if problems: print('CHECK: ' + '; '.join(problems)); sys.exit(1)
        print('TEXT OK'); return
    if not a.video: ap.error('the video is missing (or use --text-only)')
    V = Path(a.video); V = V if V.is_absolute() else (P / V if (P / V).exists() else V.resolve())
    if not V.is_file(): sys.exit(f'no video at {V}')
    S = json.loads((P / 'script.json').read_text()); problems = []
    w, h, dur, has_audio = probe(V)
    long = is_long(S); want = (1920, 1080) if long else (1080, 1920)
    if (w, h) != want and not (long and (w, h) == (1280, 720)): problems.append(f'size is {w}x{h}, not {want[0]}x{want[1]}')
    if not has_audio: problems.append('no sound track')
    elif loudness(V) < -50: problems.append('the sound is silent')
    lines = P / 'data' / 'lines.json'
    if lines.exists():
        vo = json.loads(lines.read_text()).get('duration', 0)
        if vo and abs(dur - vo) > 1.5: problems.append(f'video is {dur:.1f} s but the voice is {vo:.1f} s')
    mb = V.stat().st_size / 1e6
    if a.max_mb and mb > a.max_mb:
        print(f'{mb:.1f} MB is over {a.max_mb:.0f} MB: making a smaller copy...'); shrink(V, a.max_mb, dur, long); mb = V.stat().st_size / 1e6
    name = V.stem; cover = V.with_name(f'{name}-cover.jpg'); up = V.with_name(f'{name}-upload.txt')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', str(min(a.cover, max(0.0, dur - 0.1))), '-i', str(V), '-frames:v', '1', *(['-vf', 'scale=1280:720'] if long else []), '-q:v', '2', str(cover)], check=True)
    txt, no_desc = upload_text(P, S)
    if not up.exists() or not no_desc: up.write_text(txt)   # a hand-written upload text stays until script.json has a description
    out = [V, cover, up]
    if OUTS.is_dir():
        for f in out: shutil.copyfile(f, OUTS / f.name)
        if (OUTS / f'{P.name}-save.zip').exists():
            sys.path.insert(0, str(Path(__file__).parent)); import save; save.save(P, OUTS / f'{P.name}-save.zip')
        out = [OUTS / f.name for f in out]
    print(f'video: {out[0]}  ({dur:.1f} s, {mb:.1f} MB)'); print(f'cover: {out[1]}'); print(f'upload text: {out[2]}')
    notes = []; text_checks(S, P, problems, notes); [print('note: ' + n) for n in notes]
    dl = nb(up.read_text().split('DESCRIPTION\n', 1)[-1].split('\n\nTAGS (', 1)[0].rstrip('\n'))
    if dl > YT_DESC: problems.append(f'the description is {dl} bytes: YouTube allows {YT_DESC}; shorten "description" or the sources')
    if '(WRITE 2-4 SENTENCES' in up.read_text(): problems.append(f'no description yet: add "description" to script.json and run this again, or write it in {up.name}')
    if problems: print('CHECK: ' + '; '.join(problems)); sys.exit(1)
    print('DELIVER OK')


if __name__ == '__main__':
    main()

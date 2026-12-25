"""Save a video project light enough to carry to a new chat or another computer, and restore it.

  scripts/py scripts/save.py <proj> [--out <file.zip>]
      → <name>-save.zip: script.json, src/ (shots and any kit changes), data/*.json (timing, cues),
        the user's own audio/ files (a music track),
        notes (*.md, *-upload.txt). No renders, no sound files (voice.py makes the voice again in a few minutes).
        Default --out: /mnt/user-data/outputs/<name>-save.zip on Claude web (the user can download it there),
        else <proj>/renders/<name>-save.zip.
  scripts/py scripts/save.py --restore <file.zip> <proj>
      unpack over a fresh project (new_video.sh --restore does this).
"""
import os, sys, zipfile
from pathlib import Path, PurePosixPath

OUTS = Path(os.environ.get('HORROR_OUTPUTS', '/mnt/user-data/outputs'))   # Claude web's download folder


def save(P, out=None):
    P = Path(P).resolve(); name = P.name
    out = Path(out) if out else (OUTS / f'{name}-save.zip' if OUTS.is_dir() else P / 'renders' / f'{name}-save.zip')
    out.parent.mkdir(parents=True, exist_ok=True)
    files = [P / 'script.json'] + sorted((P / 'src').rglob('*.js'))
    files += sorted(f for f in (P / 'data').glob('*') if f.suffix in ('.json', '.txt'))
    files += sorted(P.glob('*.md')) + sorted((P / 'renders').glob('*-upload.txt'))
    files += sorted(f for f in (P / 'audio').glob('*') if f.is_file()) if (P / 'audio').is_dir() else []
    n = 0
    with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
        for f in files:
            if f.is_file(): z.write(f, f.relative_to(P).as_posix()); n += 1
    print(f'saved {n} files → {out} ({out.stat().st_size / 1e6:.1f} MB)')
    print(f'restore: bash SKILL/scripts/new_video.sh kaagaz-lantern {name} --restore {out.name}')
    return out


def restore(zf, P):
    P = Path(P).resolve(); n = 0
    with zipfile.ZipFile(zf) as z:
        for m in z.infolist():
            rel = PurePosixPath(m.filename)
            if m.is_dir() or rel.is_absolute() or '..' in rel.parts: continue   # only plain paths inside the project
            dst = P.joinpath(*rel.parts); dst.parent.mkdir(parents=True, exist_ok=True)
            dst.write_bytes(z.read(m)); n += 1
    print(f'restored {n} files into {P}')


if __name__ == '__main__':
    a = sys.argv[1:]
    if not a or a[0] in ('-h', '--help'): print(__doc__); sys.exit(0)
    if a[0] == '--restore':
        if len(a) < 3: sys.exit('usage: save.py --restore <file.zip> <proj>')
        restore(a[1], a[2])
    else: save(a[0], a[a.index('--out') + 1] if '--out' in a else None)

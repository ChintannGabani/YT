// Finds and runs the outside programs: FFmpeg and the Python voice tools.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT, StudioError } from './util.ts';

const found: Record<string, string> = {};
/** FFmpeg on PATH first, then where winget puts it (open terminals do not see a fresh PATH). */
export function findTool(name: 'ffmpeg' | 'ffprobe'): string {
  if (found[name]) return found[name];
  const exe = process.platform === 'win32' ? `${name}.exe` : name;
  for (const d of (process.env.PATH ?? '').split(path.delimiter)) { const p = path.join(d.replace(/"/g, ''), exe); if (d && fs.existsSync(p)) return (found[name] = p); }
  const base = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet');
  const link = path.join(base, 'Links', exe); if (fs.existsSync(link)) return (found[name] = link);
  const pk = path.join(base, 'Packages');
  if (fs.existsSync(pk)) for (const d of fs.readdirSync(pk)) if (d.startsWith('Gyan.FFmpeg')) for (const v of fs.readdirSync(path.join(pk, d))) { const p = path.join(pk, d, v, 'bin', exe); if (fs.existsSync(p)) return (found[name] = p); }
  throw new StudioError(`${name} was not found. Install it with: ${process.platform === 'win32' ? 'winget install Gyan.FFmpeg   then open a new terminal' : 'sudo apt install ffmpeg'}.`);
}

/** Gives a file its final name. Windows says "busy" for a moment while a virus scanner or the website reads a new file, so it tries again for about 6 seconds. */
export function rename(from: string, to: string) {
  for (let i = 1; ; i++) {
    try { fs.renameSync(from, to); return; } catch (e) { if (i > 10 || !['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '')) throw e; }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 110 * i);
  }
}

export function pythonPath(): string {
  const p = process.platform === 'win32' ? path.join(ROOT, 'voice', '.venv', 'Scripts', 'python.exe') : path.join(ROOT, 'voice', '.venv', 'bin', 'python');
  if (!fs.existsSync(p)) throw new StudioError(process.platform === 'win32' ? 'The voice tools are not installed. Run:\n  py -3.12 -m venv voice\\.venv\n  voice\\.venv\\Scripts\\python.exe -m pip install -r voice\\requirements-exact.txt' : 'The voice tools are not installed. The commands are in docs/OFFICE-SETUP.md, part 3.');
  return p;
}

/** Runs FFmpeg and returns what it printed; throws a readable error when it fails. */
export function ffmpeg(args: string[], opts: { quiet?: boolean } = {}): Promise<string> {
  return new Promise((resolve, reject) => {
    const p = spawn(findTool('ffmpeg'), ['-hide_banner', '-nostdin', '-y', ...(opts.quiet === false ? [] : ['-v', 'error']), ...args], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });
    let err = ''; p.stderr.on('data', d => { err += d; if (err.length > 400_000) err = err.slice(-200_000); });
    p.on('error', reject); p.on('close', code => (code === 0 ? resolve(err) : reject(new StudioError(`FFmpeg failed (${code}): ${err.trim().split('\n').slice(-6).join('\n')}`))));
  });
}

export interface Probe { duration: number; width: number; height: number; fps: number; frames: number; hasAudio: boolean; videoCodec: string; audioCodec: string; pixFmt: string }
export function probe(file: string): Probe {
  const j = JSON.parse(execFileSync(findTool('ffprobe'), ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8', windowsHide: true }));
  const v = j.streams.find((s: { codec_type: string }) => s.codec_type === 'video') ?? {}, a = j.streams.find((s: { codec_type: string }) => s.codec_type === 'audio'), [n, d] = String(v.avg_frame_rate ?? '0/1').split('/').map(Number);
  return { duration: +j.format.duration, width: v.width ?? 0, height: v.height ?? 0, fps: d ? n / d : 0, frames: +(v.nb_frames ?? 0), hasAudio: !!a, videoCodec: v.codec_name ?? '', audioCodec: a?.codec_name ?? '', pixFmt: v.pix_fmt ?? '' };
}

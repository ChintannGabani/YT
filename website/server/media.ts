// Pictures and sound curves for the page, made with FFmpeg and kept in the cache folder.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { CACHE } from './config.ts';
import { Problem, hold, isMoving, move, sha } from './util.ts';
import type { Media } from '../shared/types.ts';

const known: Record<string, string | null> = {};
/** Looks in PATH and in the folder of WinGet, the same way as the engine. */
export function findTool(name: 'ffmpeg' | 'ffprobe'): string | null {
  if (known[name]) return known[name]; const exe = process.platform === 'win32' ? `${name}.exe` : name, winget = path.join(process.env.LOCALAPPDATA ?? '', 'Microsoft', 'WinGet');
  const dirs = [...(process.env.PATH ?? '').split(path.delimiter).map(d => d.replace(/"/g, '')).filter(Boolean), path.join(winget, 'Links')];
  for (const d of dirs) if (fs.existsSync(path.join(d, exe))) return (known[name] = path.join(d, exe));
  const packs = path.join(winget, 'Packages');
  if (fs.existsSync(packs)) for (const d of fs.readdirSync(packs)) if (d.startsWith('Gyan.FFmpeg')) for (const v of fs.readdirSync(path.join(packs, d))) { const p = path.join(packs, d, v, 'bin', exe); if (fs.existsSync(p)) return (known[name] = p); }
  return null;
}

// at most two at a time, so the page never slows down a video that is being made
let running = 0; const queue: (() => void)[] = [];
const enter = () => new Promise<void>(ok => { if (running < 2) { running++; ok(); } else queue.push(() => { running++; ok(); }); });
const leave = () => { running--; queue.shift()?.(); };
async function run(tool: 'ffmpeg' | 'ffprobe', args: string[], seconds = 90): Promise<Buffer> {
  const exe = findTool(tool); if (!exe) throw new Problem(`${tool} was not found on this computer.`, 503); await enter();
  const src = args.includes('-i') ? args[args.indexOf('-i') + 1] : args.at(-1)!; let free = () => {};
  try {
    if (isMoving(src)) throw new Problem('This file is being moved.', 409);
    return await new Promise<Buffer>((ok, no) => {
      const p = spawn(exe, args, { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true }), out: Buffer[] = []; let err = ''; free = hold(src, () => { p.kill(); });
      try { if (p.pid) os.setPriority(p.pid, os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* not important */ }
      const t = setTimeout(() => p.kill(), seconds * 1000); p.stdout.on('data', d => out.push(d)); p.stderr.on('data', d => { err = (err + d).slice(-2000); });
      p.on('error', no); p.on('close', code => { clearTimeout(t); if (code === 0) ok(Buffer.concat(out)); else no(new Problem(`This file cannot be shown: ${err.trim().split('\n').pop() || `${tool} stopped`}`, 422)); });
    });
  } finally { free(); leave(); }
}

export async function probe(file: string): Promise<Media> {
  const j = JSON.parse((await run('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], 20)).toString()) as { streams?: Record<string, string & number>[]; format?: { duration?: string } };
  const v = j.streams?.find(s => s.codec_type === 'video' && s.codec_name !== 'mjpeg') ?? j.streams?.find(s => s.codec_type === 'video'), a = j.streams?.find(s => s.codec_type === 'audio'), [n, d] = String(v?.avg_frame_rate ?? '0/1').split('/').map(Number);
  return { duration: Number(j.format?.duration ?? 0) || 0, width: v?.width ?? 0, height: v?.height ?? 0, fps: v && d ? Math.round((n / d) * 100) / 100 : 0, audio: !!a, video: !!v, codec: v?.codec_name ?? a?.codec_name ?? '' };
}

// one job per result, also when the page asks for the same picture many times at once
const making = new Map<string, Promise<string>>();
async function cached(kind: string, key: string, ext: string, make: (out: string) => Promise<void>): Promise<string> {
  const name = sha(key, 24), file = path.join(CACHE, kind, name.slice(0, 2), `${name}.${ext}`); if (fs.existsSync(file)) return file;
  const busy = making.get(file); if (busy) return busy;
  const p = (async () => { fs.mkdirSync(path.dirname(file), { recursive: true }); const tmp = `${file}.part.${ext}`; try { await make(tmp); await move(tmp, file); } finally { fs.rmSync(tmp, { force: true }); } return file; })();
  making.set(file, p); try { return await p; } finally { making.delete(file); }
}
const stampOf = (file: string) => { const s = fs.statSync(file); return `${file}|${s.size}|${Math.round(s.mtimeMs)}`; };

/** A small picture. From a video, one big picture is taken first and the small ones are made from it, which is much faster. */
export const thumb = async (file: string, width: number, at: number | null): Promise<string> => (at !== null && width < 1280 ? one(await one(file, 1280, at), width, null) : one(file, width, at));
const one = (file: string, width: number, at: number | null) => cached('pictures', `${stampOf(file)}|${width}|${at}`, 'jpg', async out => {
  const scale = `scale='min(${width},iw)':-2:flags=lanczos,format=yuvj420p`;
  await run('ffmpeg', ['-v', 'error', '-y', ...(at !== null ? ['-ss', String(at)] : []), '-i', file, '-frames:v', '1', '-vf', scale, '-q:v', '3', out], 40);
  if (!fs.existsSync(out)) await run('ffmpeg', ['-v', 'error', '-y', '-i', file, '-frames:v', '1', '-vf', scale, '-q:v', '3', out], 40);     // "at" was after the end
});

/** The loudness of a file as 800 numbers from 0 to 100, for the sound curve. */
export async function peaks(file: string): Promise<number[]> {
  const f = await cached('sound', `${stampOf(file)}|800`, 'json', async out => {
    const b = await run('ffmpeg', ['-v', 'error', '-i', file, '-vn', '-ac', '1', '-ar', '4000', '-f', 's16le', '-'], 120), n = Math.floor(b.length / 2), N = 800, v = new Array<number>(N).fill(0);
    for (let i = 0; i < n; i++) { const k = Math.min(N - 1, Math.floor((i * N) / n)), x = Math.abs(b.readInt16LE(i * 2)); if (x > v[k]) v[k] = x; }
    const top = Math.max(1, ...v); fs.writeFileSync(out, JSON.stringify(v.map(x => Math.round((x / top) * 100))));
  });
  return JSON.parse(fs.readFileSync(f, 'utf8')) as number[];
}

export interface Strip { count: number; every: number; cols: number; rows: number; width: number; height: number }
/** Many small pictures of a video on one sheet: shown when the mouse moves over the time line. */
export async function strip(file: string, m: Media): Promise<{ file: string; info: Strip }> {
  const count = Math.max(1, Math.min(100, Math.ceil(m.duration / Math.max(0.5, m.duration / 100)))), every = m.duration / count, cols = 10, rows = Math.ceil(count / cols), width = m.height > m.width ? 90 : 160, height = Math.round((width * m.height) / Math.max(1, m.width) / 2) * 2;
  const f = await cached('strips', `${stampOf(file)}|${count}|${width}`, 'jpg', async out => { await run('ffmpeg', ['-v', 'error', '-y', ...(m.duration > 240 ? ['-skip_frame', 'nokey'] : []), '-i', file, '-an', '-vf', `fps=${(1 / every).toFixed(6)}:start_time=0,scale=${width}:${height},tile=${cols}x${rows}`, '-frames:v', '1', '-q:v', '5', out], 240); });
  return { file: f, info: { count, every, cols, rows, width, height } };
}

/** One picture of the video in full size, for example as a thumbnail. */
export const frame = async (file: string, at: number, out: string) => { fs.mkdirSync(path.dirname(out), { recursive: true }); await run('ffmpeg', ['-v', 'error', '-y', '-ss', at.toFixed(3), '-i', file, '-frames:v', '1', '-q:v', '2', out], 40); if (!fs.existsSync(out)) throw new Problem('There is no picture at this second.'); };

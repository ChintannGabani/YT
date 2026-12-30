// The inspector: measures a finished video file and says what is wrong with it.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import type { Film } from './film.ts';
import type { Quality, Timeline } from './types.ts';
import { loudnessOf, type AudioReport } from './audio/mix.ts';
import { SIZE } from './camera.ts';
import { movement } from './moving.ts';
import { ffmpeg, probe, pythonPath } from './tools.ts';
import { ROOT, StudioError, fmtTime, log, readJson, writeJson } from './util.ts';

export interface Check { name: string; ok: boolean; level: 'error' | 'warn'; text: string }
export interface QcReport { file: string; quality: Quality; checks: Check[]; passed: boolean; time: string }

export async function inspect(film: Film, tl: Timeline, file: string, quality: Quality, audio: AudioReport | null, size: Quality = quality): Promise<QcReport> {
  const checks: Check[] = [], add = (name: string, ok: boolean, text: string, level: 'error' | 'warn' = 'error') => checks.push({ name, ok, level, text });
  const p = probe(file), [W, H] = SIZE[tl.format][size];
  add('size', p.width === W && p.height === H, `${p.width}x${p.height}`); add('frames', p.frames === tl.frames, `${p.frames} of ${tl.frames} frames`); add('frame rate', Math.abs(p.fps - tl.fps) < 0.01, `${p.fps} per second`); add('format', p.videoCodec === 'h264' && p.pixFmt === 'yuv420p' && (!p.hasAudio || p.audioCodec === 'aac'), `${p.videoCodec}, ${p.pixFmt}, ${p.audioCodec || 'no sound'}`); add('sound track', p.hasAudio, p.hasAudio ? 'present' : 'missing'); add('length', Math.abs(p.duration - tl.duration) < 0.15, `${p.duration.toFixed(2)} s, planned ${tl.duration.toFixed(2)} s`);
  const vf = `blackdetect=d=0.7:pix_th=0.04,freezedetect=n=-58dB:d=3`, txt = await ffmpeg(['-i', file, '-vf', vf, ...(p.hasAudio ? ['-af', 'ebur128=peak=true,silencedetect=n=-50dB:d=2.5'] : []), '-f', 'null', '-'], { quiet: false });
  const edges = tl.shots.flatMap(s => [...(s.fadeIn ? [s.start] : []), ...(s.fadeOut ? [s.start + s.dur] : [])]), black = [...txt.matchAll(/black_start:([\d.]+) black_end:([\d.]+)/g)].map(m => [+m[1], +m[2]]).filter(([a, b]) => !edges.some(e => e >= a - 0.7 && e <= b + 0.7) || b - a > 2);
  add('black picture', !black.length, black.length ? `black at ${black.map(([a]) => fmtTime(a)).join(', ')}` : 'none'); const frozen = [...txt.matchAll(/freeze_start: ([\d.]+)/g)].map(m => +m[1]); add('frozen picture', !frozen.length, frozen.length ? `nothing moves from ${frozen.map(fmtTime).join(', ')}` : 'none', 'warn');
  // ---- does the picture live, or does only the camera slide over a still picture?
  const live = await movement(file), often = Math.round(live.still * 100), weak = live.still > 0.25 || live.usual < 0.025, where = live.pauses.slice(0, 6).map(([a, b]) => `${fmtTime(a)} to ${fmtTime(b)}`).join(', ');
  add('living picture', !weak && !where, `${weak ? `almost nothing moves in ${often}% of the film. Give people something to do in every line` : 'something moves nearly all the time'}${where ? `; the picture stands still from ${where}` : ''} (usual moment: ${(live.usual * 100).toFixed(1)}% of the picture moves)`, 'warn');
  if (p.hasAudio) {
    const s = txt.slice(txt.lastIndexOf('Summary:')), I = parseFloat(/I:\s+(-?[\d.]+)/.exec(s)?.[1] ?? '-70'), tp = parseFloat(/Peak:\s+(-?[\d.]+)/.exec(s)?.[1] ?? '0'), quiet = [...txt.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => Math.max(0, +m[1]));
    const goal = loudnessOf(film, tl); add('loudness', Math.abs(I - goal) < 1.2, `${I} LUFS, target ${goal}`); add('peak', tp < -0.8, `${tp} dB`); add('silence', !quiet.length, quiet.length ? `no sound at ${quiet.map(fmtTime).join(', ')}` : 'no long gaps', 'warn');
    if (!tl.draft && audio?.clarity !== null && audio) add('voice is clear', audio.clarity! >= 8, `voice is ${audio.clarity} dB above music and effects${audio.clarity! < 8 ? ' (want 8 or more: lower musicVolume or the sound effects)' : ''}`, 'warn');
  }
  add('real voice', !tl.draft, tl.draft ? 'draft without voice' : `${tl.lines.length} lines`, quality === 'final' ? 'error' : 'warn');
  const report: QcReport = { file: path.basename(file), quality, checks, passed: checks.every(c => c.ok || c.level === 'warn'), time: new Date().toISOString() };
  writeJson(path.join(film.paths.reports, `qc-${film.tag}-${quality}.json`), report); return report;
}
export function printReport(r: QcReport) { for (const c of r.checks) (c.ok ? log.ok : c.level === 'error' ? log.error : log.warn)(`${c.name}: ${c.text}`); }

export interface Heard { id: string; error: number; heard: string; /** Words of the script that were not heard at their place. */ off?: string[] }
/** Speech recognition listens to the final mix; unclear lines are usually pronunciation problems. */
export async function listen(film: Film, tl: Timeline, audio: AudioReport): Promise<Heard[]> {
  const f = path.join(film.paths.build, 'listen-jobs.json'); writeJson(f, { audio: audio.file, lines: tl.lines.map(l => ({ id: l.id, text: l.text, start: l.start, end: l.end })) });
  return new Promise((ok, no) => { const p = spawn(pythonPath(), [path.join(ROOT, 'voice', 'listen.py'), f], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, PYTHONUTF8: '1' } }); let out = '', err = ''; p.stdout.setEncoding('utf8'); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { err += d; }); p.on('error', no); p.on('close', c => { if (c) return no(new StudioError(`Listening failed: ${err.slice(-800)}`)); const r = out.split('\n').filter(x => x.startsWith('{')).map(x => JSON.parse(x) as Heard); writeJson(path.join(film.paths.reports, 'listen.json'), r); ok(r); }); });
}
export const lastQc = (film: Film, tl: Timeline, q: Quality): QcReport | null => { const f = path.join(film.paths.reports, `qc-${film.tag}-${q}.json`); return fs.existsSync(f) ? readJson<QcReport>(f) : null; };

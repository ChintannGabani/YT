// Turns a timeline into a video file: shots are drawn in parallel, kept in a cache, then joined with the sound.
import { fork, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type { Film } from './film.ts';
import { ownWorld, type Drawing, type Quality, type Timeline } from './types.ts';
import { hasNear } from './near.ts';
import { ffmpeg, rename } from './tools.ts';
import { ROOT, StudioError, ensureDir, fmtDur, log, writeJson } from './util.ts';

/** How many drawing processes this computer can carry without slowing down everything else. The 3D drawings (clay, toon) and the painted look take long, so they get more of them, but these processes step back when another program needs the processor (worker.ts). */
export function workerCount(shots: number, drawing: Drawing = 'soft'): number { const clay = ownWorld(drawing), cpus = os.cpus().length, byCpu = Math.max(1, Math.min(4, clay ? cpus - 1 : Math.floor(cpus / 2) - 1)), byRam = Math.max(1, Math.floor(os.freemem() / (clay ? 8e8 : 6.5e8))); return Math.max(1, Math.min(byCpu, byRam, shots)); }

const segment = (film: Film, tl: Timeline, i: number, q: Quality) => path.join(film.paths.cache, 'video', `${tl.shots[i].hash}-${q}${q === 'final' ? `-g${film.settings.grain}` : ''}.mp4`);

export interface RenderResult { file: string; seconds: number; drawn: number; reused: number }
export async function renderVideo(film: Film, tl: Timeline, quality: Quality, audio: string | null, outFile: string, only?: string[]): Promise<RenderResult> {
  const t0 = Date.now(), list = tl.shots.filter(s => !only || only.includes(s.id)); if (!list.length) throw new StudioError(`No shot called ${only?.join(', ')}. Shots: ${tl.shots.map(s => s.id).join(', ')}`);
  ensureDir(path.join(film.paths.cache, 'video')); ensureDir(path.dirname(outFile));
  const todo = list.filter(s => !fs.existsSync(segment(film, tl, s.index, quality))).sort((a, b) => b.frames - a.frames), reused = list.length - todo.length;
  if (todo.length) {
    const total = todo.reduce((s, x) => s + x.frames, 0), n = workerCount(todo.length, hasNear(film) ? 'paint' : film.drawing), tlFile = path.join(film.paths.build, `timeline-render-${process.pid}.json`); writeJson(tlFile, tl);
    log.step(`Picture: drawing ${todo.length} of ${list.length} shots (${total} frames) with ${n} process${n > 1 ? 'es' : ''}${reused ? `; ${reused} unchanged shots reused` : ''}`);
    const kids: ChildProcess[] = []; let done = 0, lastPrint = 0; const q = [...todo], started = Date.now();
    try {
      await Promise.all(Array.from({ length: n }, () => new Promise<void>((resolve, reject) => {
        const k = fork(path.join(ROOT, 'src', 'worker.ts'), [], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); kids.push(k); let finished = false;
        const next = () => { const s = q.shift(); if (s) k.send({ type: 'shot', index: s.index, out: segment(film, tl, s.index, quality) }); else { finished = true; k.send({ type: 'end' }); resolve(); } };
        k.on('message', (m: { type: string; n?: number; error?: string }) => {
          if (m.type === 'ready' || m.type === 'done') next();
          if (m.type === 'frames') { done += m.n!; const now = Date.now(); if (now - lastPrint > 5000 && done > 24) { lastPrint = now; const el = (now - started) / 1000; log.dim(`  ${Math.round(100 * done / total)}%  ${done}/${total} frames, about ${fmtDur((total - done) * el / done)} left`); } }
          if (m.type === 'error') reject(new StudioError(`Drawing failed: ${m.error}`));
        });
        k.on('exit', c => { if (!finished) reject(new StudioError(`A drawing process stopped early (${c}). Run the same command again: finished shots are kept.`)); });
        k.send({ type: 'init', init: { film: film.name, format: tl.format, drawing: film.drawing, quality, timeline: tlFile, grain: film.settings.grain, threads: ownWorld(film.drawing) ? 1 : n > 1 ? 2 : 4 } });
      })));
    } finally { for (const k of kids) if (k.exitCode === null && k.connected) k.kill(); fs.rmSync(tlFile, { force: true }); }
  } else log.ok(`Picture: all ${list.length} shots reused`);
  // ---- join
  const cat = path.join(film.paths.build, `join-${process.pid}.txt`); fs.writeFileSync(cat, list.map(s => `file '${segment(film, tl, s.index, quality).replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n'));
  const part = list.length < tl.shots.length, ss = list[0].start, len = list.reduce((s, x) => s + x.dur, 0), together = !part || list.every((s, i) => !i || s.index === list[i - 1].index + 1), tmp = outFile.replace(/\.mp4$/, '.part.mp4'), withSound = audio && together;
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', cat, ...(withSound ? ['-ss', ss.toFixed(4), '-t', len.toFixed(4), '-i', audio] : []), '-map', '0:v', ...(withSound ? ['-map', '1:a', '-c:a', 'aac', '-b:a', quality === 'final' ? '320k' : '160k'] : []), '-c:v', 'copy', '-movflags', '+faststart', '-metadata', `title=${film.spec.title}`, tmp]);
  fs.rmSync(cat, { force: true });
  return { file: putInPlace(tmp, outFile), seconds: (Date.now() - t0) / 1000, drawn: todo.length, reused };
}

/** Gives the finished video its name. Windows locks a video that is open in a player: then the new one is saved next to it, so no work is lost. */
export function putInPlace(tmp: string, outFile: string): string {
  const spare = outFile.replace(/\.mp4$/, '-new.mp4');
  try { rename(tmp, outFile); fs.rmSync(spare, { force: true }); return outFile; } catch (e) {
    if (!['EPERM', 'EBUSY', 'EACCES'].includes((e as NodeJS.ErrnoException).code ?? '') || !fs.existsSync(tmp)) { if (fs.existsSync(tmp)) throw e; return outFile; }
  }
  if (!fs.existsSync(outFile)) throw new StudioError(`Another program (often the virus scanner) keeps the new video "${path.basename(tmp)}" open. Wait a minute and run the same command again: all drawn shots are kept.`);
  try { rename(tmp, spare); } catch { throw new StudioError(`The old video is open in a video player. Close the player and run the same command again: all drawn shots are kept.`); }
  log.warn(`The old video is open in a video player, so the new one is saved as "${path.basename(spare)}". Close the player and run the same command again to get the normal name.`); return spare;
}

/** Removes cached shots that no current version of the film uses. */
export function cleanCache(film: Film, tls: Timeline[]): number {
  const keep = new Set(tls.flatMap(t => t.shots.map(s => s.hash))), dir = path.join(film.paths.cache, 'video'); let n = 0; if (!fs.existsSync(dir)) return 0;
  for (const f of fs.readdirSync(dir)) if (!keep.has(f.split('-')[0])) { n += fs.statSync(path.join(dir, f)).size; fs.rmSync(path.join(dir, f)); }
  return n;
}

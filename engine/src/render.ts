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
export function workerCount(shots: number, drawing: Drawing = 'soft'): number { const clay = ownWorld(drawing), cpus = os.cpus().length, byCpu = Math.max(1, Math.min(4, clay ? cpus - 1 : Math.floor(cpus / 2) - 1)), byRam = Math.max(1, Math.floor(os.freemem() / (clay ? 1.5e9 : 6.5e8))); return Math.max(1, Math.min(byCpu, byRam, shots)); }
/** How much memory one drawing process may hold. The canvas library does not give everything back after a shot: on 31 December 2026 three processes grew to 15 GB in a film of 15 minutes, and Linux closed the browser, VS Code and the website. So a process that holds more than this ends after its shot, and a new one goes on. */
export const memoryFor = (n: number, free = os.freemem()): number => Math.max(1.3e9, Math.min(2e9, (free * 0.7) / n));

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; } };
/** Only one film is drawn at a time on this computer: two need twice the memory and are not faster. The second one waits. Gives back what ends the turn. */
export async function myTurn(film: string, file = path.join(ROOT, 'tmp', 'drawing.json'), nap = 1000): Promise<() => void> {
  ensureDir(path.dirname(file)); let told = false;
  for (;;) {
    try { fs.writeFileSync(file, JSON.stringify({ pid: process.pid, film }), { flag: 'wx' }); break; } catch (e) { if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e; }
    let who: { pid: number; film: string } | null = null, age = 0; try { age = Date.now() - fs.statSync(file).mtimeMs; who = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* it was given back in this moment, or is being written */ }
    if (age > 90_000 || (who && !alive(who.pid))) { fs.rmSync(file, { force: true }); continue; }   // that program was closed in the middle
    if (!told && who) { told = true; log.step(`Picture: "${who.film}" is being drawn now, so "${film}" waits for it. Two films at the same time fill the memory. This goes on by itself`); }
    await new Promise(ok => setTimeout(ok, nap));
  }
  const beat = setInterval(() => { const now = new Date(); try { fs.utimesSync(file, now, now); } catch { /* gone */ } }, 15_000); beat.unref();
  return () => { clearInterval(beat); fs.rmSync(file, { force: true }); };
}

const segment = (film: Film, tl: Timeline, i: number, q: Quality) => path.join(film.paths.cache, 'video', `${tl.shots[i].hash}-${q}${q === 'final' ? `-g${film.settings.grain}` : ''}.mp4`);

export interface RenderResult { file: string; seconds: number; drawn: number; reused: number }
export async function renderVideo(film: Film, tl: Timeline, quality: Quality, audio: string | null, outFile: string, only?: string[]): Promise<RenderResult> {
  const t0 = Date.now(), list = tl.shots.filter(s => !only || only.includes(s.id)); if (!list.length) throw new StudioError(`No shot called ${only?.join(', ')}. Shots: ${tl.shots.map(s => s.id).join(', ')}`);
  ensureDir(path.join(film.paths.cache, 'video')); ensureDir(path.dirname(outFile));
  const todo = list.filter(s => !fs.existsSync(segment(film, tl, s.index, quality))).sort((a, b) => b.frames - a.frames), reused = list.length - todo.length;
  if (todo.length) {
    const over = await myTurn(film.name);
    try {
    const total = todo.reduce((s, x) => s + x.frames, 0), n = workerCount(todo.length, hasNear(film) ? 'paint' : film.drawing), most = memoryFor(n), tlFile = path.join(film.paths.build, `timeline-render-${process.pid}.json`); writeJson(tlFile, tl);
    log.step(`Picture: drawing ${todo.length} of ${list.length} shots (${total} frames) with ${n} process${n > 1 ? 'es' : ''}${reused ? `; ${reused} unchanged shots reused` : ''}`);
    const kids: ChildProcess[] = []; let done = 0, lastPrint = 0; const q = [...todo], started = Date.now();
    try {
      /** One process, from its first shot to its last. True: there are more shots, and this one held too much memory. */
      const one = () => new Promise<boolean>((resolve, reject) => {
        const k = fork(path.join(ROOT, 'src', 'worker.ts'), [], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'] }); kids.push(k); let finished = false;
        const next = (memory = 0) => { const s = memory > most ? undefined : q.shift(); if (s) k.send({ type: 'shot', index: s.index, out: segment(film, tl, s.index, quality) }); else { finished = true; k.send({ type: 'end' }); } };
        k.on('message', (m: { type: string; n?: number; memory?: number; error?: string }) => {
          if (m.type === 'ready' || m.type === 'done') next(m.memory);
          if (m.type === 'frames') { done += m.n!; const now = Date.now(); if (now - lastPrint > 5000 && done > 24) { lastPrint = now; const el = (now - started) / 1000; log.dim(`  ${Math.round(100 * done / total)}%  ${done}/${total} frames, about ${fmtDur((total - done) * el / done)} left`); } }
          if (m.type === 'error') reject(new StudioError(`Drawing failed: ${m.error}`));
        });
        k.on('exit', (c, signal) => { if (finished) resolve(q.length > 0); else reject(new StudioError(`A drawing process stopped early (${signal === 'SIGKILL' ? 'the memory of the computer was full. Close some programs' : c ?? signal}). Run the same command again: finished shots are kept.`)); });
        k.send({ type: 'init', init: { film: film.name, format: tl.format, drawing: film.drawing, quality, timeline: tlFile, grain: film.settings.grain, threads: ownWorld(film.drawing) ? 1 : n > 1 ? 2 : 4 } });
      });
      await Promise.all(Array.from({ length: n }, async () => { while (await one()) { /* a fresh process takes the next shots */ } }));
    } finally { for (const k of kids) if (k.exitCode === null && k.connected) k.kill(); fs.rmSync(tlFile, { force: true }); }
    } finally { over(); }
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

// One drawing process. The main program starts a few of these; each draws whole shots and pipes them to FFmpeg.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import { ownWorld, type Drawing, type Format, type Quality, type Timeline } from './types.ts';
import { loadFilm } from './film.ts';
import { makeRenderer, type Painter } from './drawing.ts';
import { mouthSource } from './voice.ts';
import { forgetful } from './forget.ts';
import { findTool, rename } from './tools.ts';
import { readJson } from './util.ts';

interface Init { film: string; format: Format; drawing: Drawing; quality: Quality; timeline: string; grain: number; threads: number }
let r: Painter | null = null, tl: Timeline, init: Init, forget = () => {};

async function drawShot(index: number, out: string) {
  const s = tl.shots[index], tmp = `${out}.part.mp4`, fine = init.quality === 'final';
  const enc = spawn(findTool('ffmpeg'), ['-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${r!.W}x${r!.H}`, '-r', String(tl.fps), '-i', '-', '-vf', `${fine && init.grain ? `noise=c0s=${init.grain}:c0f=t+u:all_seed=${index + 7},` : ''}scale=out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    '-c:v', 'libx264', '-preset', fine ? 'medium' : 'veryfast', '-crf', fine ? '17' : '25', '-threads', String(init.threads), '-bf', '2', '-g', String(tl.fps * 2), '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv', '-video_track_timescale', '90000', tmp], { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true });
  let err = ''; enc.stderr.on('data', d => { err += d; }); enc.stdin.on('error', () => {});
  const done = new Promise<void>((ok, no) => enc.on('close', c => (c === 0 ? ok() : no(new Error(`FFmpeg stopped while saving shot "${s.id}": ${err.slice(-500)}`)))));
  for (let i = 0; i < s.frames; i++) {
    const buf = Buffer.from(r!.render(s.startFrame + i).data()); forget();
    if (!enc.stdin.write(buf)) await Promise.race([new Promise<void>(ok => enc.stdin.once('drain', () => ok())), done]);
    if (i % 12 === 11 || i === s.frames - 1) process.send!({ type: 'frames', n: i % 12 === 11 ? 12 : (s.frames % 12) });
  }
  enc.stdin.end(); await done; rename(tmp, out);   // the final name appears only when the shot is complete
}

process.on('message', async (m: { type: string; init?: Init; index?: number; out?: string }) => {
  try {
    if (m.type === 'init') { init = m.init!; if (ownWorld(init.drawing)) try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* not allowed here: then it runs like the others */ } tl = readJson<Timeline>(init.timeline); r = makeRenderer(loadFilm(init.film, { format: init.format, drawing: init.drawing }), tl, init.quality, mouthSource()); forget = forgetful(r); process.send!({ type: 'ready' }); }
    if (m.type === 'shot') { await drawShot(m.index!, m.out!); process.send!({ type: 'done', index: m.index, memory: process.memoryUsage().rss }); }
    if (m.type === 'end') process.exit(0);
  } catch (e) { process.send!({ type: 'error', error: (e as Error).message, stack: (e as Error).stack }); }
});
process.on('disconnect', () => process.exit(0));

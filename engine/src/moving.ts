// How much of the picture moves? A film in which only a camera slides over a still picture looks cheap, so the inspector counts it.
// It looks at the finished film eight times a second, very small and without colour. The movement of the camera is taken out first:
// only what moves by itself counts, for example people, a flame, leaves or fog.
import { spawn } from 'node:child_process';
import { findTool } from './tools.ts';
import { StudioError } from './util.ts';

const WIDE = 240,
  HIGH = 136,
  PER_SECOND = 8;
/** Two points are different when their light differs by so much (0 to 255). */
const DIFFERENT = 14;

/** More than this part of the picture is new: that was a cut to another shot, not a movement. */
const CUT = 0.45;

/** Less than this part moves: the picture stands still. */
const STILL = 0.01;

/** The edge is left out, and below it the line with the captions. */
const EDGE = 12,
  CAPTION = 14;

export interface Movement {
  /** Part of the time (0 to 1) in which almost nothing moves. */ still: number;
  /** The usual moment: which part of the picture moves (0 to 1). */ usual: number;
  /** From second to second: every moment in which nothing moves for a while. */ pauses: [from: number, to: number][];
}

/** The film as small grey pictures. */
function smallPictures(file: string): Promise<Uint8Array[]> {
  const size = WIDE * HIGH,
    scale = `fps=${PER_SECOND},scale=${WIDE}:${HIGH}:force_original_aspect_ratio=increase,crop=${WIDE}:${HIGH},format=gray`;
  return new Promise((resolve, reject) => {
    const p = spawn(findTool('ffmpeg'), ['-v', 'error', '-nostdin', '-i', file, '-vf', scale, '-f', 'rawvideo', '-'], {
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });
    const parts: Buffer[] = [];
    let error = '';
    p.stdout.on('data', d => parts.push(d));
    p.stderr.on('data', d => {
      error += d;
    });
    p.on('error', reject);
    p.on('close', code => {
      if (code) {
        reject(new StudioError(`FFmpeg could not read the film: ${error.slice(-300)}`));
        return;
      }
      const all = Buffer.concat(parts);
      resolve(Array.from({ length: Math.floor(all.length / size) }, (_, i) => new Uint8Array(all.buffer, all.byteOffset + i * size, size)));
    });
  });
}

/** The mean difference of two pictures when the second one is pushed by (dx, dy). Only every third point is looked at. */
function difference(a: Uint8Array, b: Uint8Array, dx: number, dy: number): number {
  let sum = 0,
    n = 0;
  for (let y = EDGE; y < HIGH - EDGE; y += 3)
    for (let x = EDGE; x < WIDE - EDGE; x += 3) {
      sum += Math.abs(a[y * WIDE + x] - b[(y + dy) * WIDE + x + dx]);
      n++;
    }
  return sum / n;
}

/** How far the camera went between two pictures. It starts at (0, 0) and goes on to the better neighbour until there is none. */
function cameraStep(a: Uint8Array, b: Uint8Array): [number, number] {
  let best: [number, number] = [0, 0],
    least = difference(a, b, 0, 0);
  for (const step of [4, 2, 1])
    for (let found = true; found; ) {
      found = false;
      const [x, y] = best;
      for (const [dx, dy] of [
        [step, 0],
        [-step, 0],
        [0, step],
        [0, -step],
      ]) {
        const q: [number, number] = [x + dx, y + dy];
        if (Math.abs(q[0]) > EDGE || Math.abs(q[1]) > EDGE) continue;
        const d = difference(a, b, ...q);
        if (d < least) {
          least = d;
          best = q;
          found = true;
        }
      }
    }
  return best;
}

/** Which part of the picture is different, after the step of the camera is taken out. */
function moved(a: Uint8Array, b: Uint8Array): number {
  const [dx, dy] = cameraStep(a, b);
  let changed = 0,
    n = 0;
  for (let y = EDGE; y < HIGH - EDGE - CAPTION; y++)
    for (let x = EDGE; x < WIDE - EDGE; x++) {
      if (Math.abs(a[y * WIDE + x] - b[(y + dy) * WIDE + x + dx]) > DIFFERENT) changed++;
      n++;
    }
  return changed / n;
}

/** Measures a finished film. "pause" = so many seconds without movement are worth a note. */
export async function movement(file: string, pause = 2): Promise<Movement> {
  const pictures = await smallPictures(file),
    parts = pictures.slice(1).map((p, i) => moved(pictures[i], p)),
    own = parts.filter(v => v < CUT).sort((a, b) => a - b),
    pauses: [number, number][] = [];
  let from = -1;
  [...parts, 1].forEach((v, i) => {
    if (v < STILL) {
      if (from < 0) from = i;
      return;
    }
    if (from >= 0 && (i - from) / PER_SECOND >= pause) pauses.push([from / PER_SECOND, i / PER_SECOND]);
    from = -1;
  });
  return { still: own.length ? own.filter(v => v < STILL).length / own.length : 1, usual: own[own.length >> 1] ?? 0, pauses };
}

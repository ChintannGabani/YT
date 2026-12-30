// Makes a small recording for the engine from a BVH file:
//   node library/paint/import-move.ts <file.bvh> <name> <from second> <to second> "<title>" [--walk | --once] [--turn degrees]
// --walk: finds one round of steps between the two times that repeats without a jump, and turns the way to the viewer.
// --once: a movement that happens one time and then stays at its end (picks something up, sits down).
// Without both the person is turned so that the chest looks to the viewer (in the middle of the time), and the end flows into the start.
import fs from 'node:fs';
import path from 'node:path';
import { lerp, smooth } from '../../src/util.ts';
import { JOINTS, MOVES, type MoveFile } from './moves.ts';

const UNIT = 0.056444,
  RAD = Math.PI / 180,
  FPS = 30; // length of the CMU recordings in metres
type M3 = number[];
interface Node {
  name: string;
  up: Node | null;
  off: number[];
  ch: string[];
  at: number;
}

const mul = (a: M3, b: M3): M3 => {
  const o = new Array<number>(9);
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c];
  return o;
};

const rot = (axis: string, d: number): M3 => {
  const c = Math.cos(d * RAD),
    s = Math.sin(d * RAD);
  return axis === 'X' ? [1, 0, 0, 0, c, -s, 0, s, c] : axis === 'Y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1];
};

const app = (m: M3, v: number[]) => [0, 3, 6].map(i => m[i] * v[0] + m[i + 1] * v[1] + m[i + 2] * v[2]);

/** Reads a BVH file. Gives the place of our joints for a second, in metres: [joint][x, y, z]. */
export function readBvh(file: string) {
  const L = fs.readFileSync(file, 'utf8').split(/\r?\n/),
    nodes: Node[] = [],
    stack: (Node | null)[] = [];
  let i = 0,
    cur: Node | null = null,
    n = 0;
  for (; !/^MOTION/.test(L[i]); i++) {
    const w = L[i].trim().split(/\s+/),
      born = (name: string) => {
        const q: Node = { name, up: cur, off: [0, 0, 0], ch: [], at: 0 };
        nodes.push(q);
        stack.push(cur);
        cur = q;
      };
    if (w[0] === 'ROOT' || w[0] === 'JOINT') born(w[1]);
    else if (w[0] === 'End') born(`${cur!.name}End`);
    else if (w[0] === 'OFFSET') cur!.off = w.slice(1, 4).map(Number);
    else if (w[0] === 'CHANNELS') {
      cur!.ch = w.slice(2);
      cur!.at = n;
      n += cur!.ch.length;
    } else if (w[0] === '}') cur = stack.pop() ?? null;
  }
  const count = +L[i + 1].split(':')[1],
    step = +L[i + 2].split(':')[1],
    first = i + 3;
  const at = (sec: number): number[][] => {
    const v = L[first + Math.max(1, Math.min(count - 1, Math.round(sec / step)))].trim().split(/\s+/).map(Number),
      R = new Map<Node, M3>(),
      P = new Map<Node, number[]>(),
      out: Record<string, number[]> = {};
    for (const q of nodes) {
      let r: M3 = [1, 0, 0, 0, 1, 0, 0, 0, 1],
        p = [...q.off];
      q.ch.forEach((c, k) => {
        const x = v[q.at + k];
        if (c.endsWith('position')) p['XYZ'.indexOf(c[0])] = x + (q.up ? q.off['XYZ'.indexOf(c[0])] : 0);
        else r = mul(r, rot(c[0], x));
      });
      if (q.up) {
        const t = app(R.get(q.up)!, p),
          b = P.get(q.up)!;
        p = b.map((x, k) => x + t[k]);
        r = mul(R.get(q.up)!, r);
      }
      R.set(q, r);
      P.set(q, p);
      out[q.name] = p.map(x => x * UNIT);
    }
    return JOINTS.map(j => out[j]);
  };
  return { seconds: count * step, at };
}

const L_ARM = JOINTS.indexOf('LeftArm'),
  R_ARM = JOINTS.indexOf('RightArm');
const facing = (p: number[][]) => {
  const x = p[L_ARM][0] - p[R_ARM][0],
    z = p[L_ARM][2] - p[R_ARM][2];
  return Math.atan2(-z, x);
}; // 0 = looks to z +

const turned = (p: number[][], a: number, x0: number, z0: number) => {
  const c = Math.cos(-a),
    s = Math.sin(-a);
  return p.map(q => {
    const x = q[0] - x0,
      z = q[2] - z0;
    return [x * c + z * s, q[1], -x * s + z * c];
  });
};

/** How different two moments are when both stand on the same place. */
const apart = (a: number[][], b: number[][]) =>
  a.reduce((s, p, j) => s + Math.hypot(p[0] - a[0][0] - b[j][0] + b[0][0], p[1] - b[j][1], p[2] - a[0][2] - b[j][2] + b[0][2]), 0) /
  a.length;

function run() {
  const args = process.argv.slice(2),
    walk = args.includes('--walk'),
    once = args.includes('--once'),
    ti = args.indexOf('--turn'),
    extra = ti >= 0 ? +args[ti + 1] * RAD : 0,
    [file, name, from, to, title] = args.filter((a, i) => !a.startsWith('--') && (ti < 0 || i !== ti + 1));
  if (!file || !name || !to) {
    console.log('node library/paint/import-move.ts <file.bvh> <name> <from> <to> "<title>" [--walk] [--turn degrees]');
    return;
  }
  const b = readBvh(file),
    get = (t: number) => b.at(t),
    dt = 1 / FPS,
    soft = once ? 0 : walk ? 5 : 14;
  let a0 = +from,
    a1 = Math.min(+to, b.seconds - 0.05),
    P: number[][][];
  if (walk) {
    // one round of both feet: the pair of moments that is most alike, 0.8 to 2.4 seconds and at least 0.6 metres apart
    let best = [a0, a1, 1e9];
    for (let s = a0; s < a1 - 0.8; s += dt * 2)
      for (let e = s + 0.8; e < Math.min(a1, s + 2.4); e += dt) {
        const p = get(s),
          q = get(e);
        if (Math.hypot(q[0][0] - p[0][0], q[0][2] - p[0][2]) < 0.6) continue;
        const d = apart(p, q);
        if (d < best[2] - 0.0004) best = [s, e, d];
      }
    [a0, a1] = best;
    const p = get(a0)[0],
      q = get(a1)[0],
      way = Math.atan2(q[0] - p[0], q[2] - p[2]);
    P = frames(a0 - soft * dt, a1).map(f => turned(f, way + extra, p[0], p[2]));
    console.log(`round ${a0.toFixed(2)} to ${a1.toFixed(2)} s, difference ${(best[2] * 1000).toFixed(0)} mm`);
  } else {
    const m = get((a0 + a1) / 2),
      p = get(a0)[0],
      a = facing(m);
    P = frames(a0 - soft * dt, a1).map(f => turned(f, a + extra, p[0], p[2]));
  }
  function frames(s: number, e: number) {
    const n = Math.round((e - s) / dt);
    return Array.from({ length: n }, (_, i) => get(Math.max(0.02, s + i * dt)));
  }
  // the last pictures flow into the moments before the first one, so the end meets the start
  const n = P.length - soft,
    travel = walk ? P[P.length - 1][0][2] + (P[P.length - 1][0][2] - P[P.length - 2][0][2]) - P[soft][0][2] : 0,
    drift = walk ? travel : once ? 0 : P[P.length - 1][0][2] - P[soft][0][2],
    side = once ? 0 : P[P.length - 1][0][0] - P[soft][0][0],
    out = new Int16Array(n * JOINTS.length * 3);
  for (let i = 0; i < n; i++) {
    const u = i / n,
      k = i >= n - soft ? smooth((i - (n - soft) + 1) / (soft + 1)) : 0,
      now = P[i + soft],
      pre = k > 0 ? P[i + soft - n] : null;
    now.forEach((p, j) => {
      const q = [p[0] - side * u, p[1], p[2] - (walk ? 0 : drift * u)],
        z = pre ? [pre[j][0] - side * (u - 1), pre[j][1], pre[j][2] + (walk ? travel : -drift * (u - 1))] : q;
      for (let c = 0; c < 3; c++) out[(i * JOINTS.length + j) * 3 + c] = Math.round(lerp(q[c], z[c], k) * 1000);
    });
  }
  const x0 = out[0],
    z0 = out[2];
  for (let i = 0; i < out.length; i += 3) {
    out[i] -= x0;
    out[i + 2] -= z0;
  }
  const f: MoveFile = {
    title: title ?? name,
    source: `CMU ${path.basename(file, '.bvh')}, ${a0.toFixed(2)} to ${a1.toFixed(2)} s`,
    fps: FPS,
    frames: n,
    ...(walk ? { travel: +travel.toFixed(4) } : {}),
    ...(once ? { once: true } : {}),
    data: Buffer.from(out.buffer).toString('base64'),
  };
  fs.mkdirSync(MOVES, { recursive: true });
  fs.writeFileSync(path.join(MOVES, `${name}.json`), JSON.stringify(f) + '\n');
  console.log(`${name}: ${(n / FPS).toFixed(1)} s${walk ? `, ${travel.toFixed(2)} m for one round` : ''}`);
}
if (process.argv[1]?.endsWith('import-move.ts')) run();

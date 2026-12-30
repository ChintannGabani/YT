// Reads a recorded human movement (BVH) and gives the place of every joint, in metres.
import { readFileSync } from 'node:fs';
const D = Math.PI / 180, UNIT = 0.056444;                                                   // CMU length -> metres
const mul = (a, b) => { const o = new Array(9); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o[r * 3 + c] = a[r * 3] * b[c] + a[r * 3 + 1] * b[3 + c] + a[r * 3 + 2] * b[6 + c]; return o; };
const rot = (ax, d) => { const c = Math.cos(d * D), s = Math.sin(d * D); return ax === 'X' ? [1, 0, 0, 0, c, -s, 0, s, c] : ax === 'Y' ? [c, 0, s, 0, 1, 0, -s, 0, c] : [c, -s, 0, s, c, 0, 0, 0, 1]; };
const app = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
export function load(file) {
  const L = readFileSync(file, 'utf8').split(/\r?\n/), nodes = []; let i = 0, cur = null, n = 0; const stack = [];
  for (; !/^MOTION/.test(L[i]); i++) {
    const w = L[i].trim().split(/\s+/);
    if (w[0] === 'ROOT' || w[0] === 'JOINT') { const q = { name: w[1], up: cur, off: [0, 0, 0], ch: [], at: 0 }; nodes.push(q); stack.push(cur); cur = q; }
    else if (w[0] === 'End') { const q = { name: cur.name + 'End', up: cur, off: [0, 0, 0], ch: [], at: 0 }; nodes.push(q); stack.push(cur); cur = q; }
    else if (w[0] === 'OFFSET') cur.off = w.slice(1, 4).map(Number); else if (w[0] === 'CHANNELS') { cur.ch = w.slice(2); cur.at = n; n += cur.ch.length; } else if (w[0] === '}') cur = stack.pop();
  }
  const count = +L[i + 1].split(':')[1], step = +L[i + 2].split(':')[1], rows = []; for (let k = 0; k < count; k++) rows.push(L[i + 3 + k].trim().split(/\s+/).map(Number));
  const at = f => {
    const v = rows[Math.max(1, Math.min(count - 1, Math.round(f)))], out = {}, R = new Map(), P = new Map();
    for (const q of nodes) {
      let r = [1, 0, 0, 0, 1, 0, 0, 0, 1], p = [...q.off]; q.ch.forEach((c, k) => { const x = v[q.at + k]; if (c.endsWith('position')) p['XYZ'.indexOf(c[0])] = x + (q.up ? q.off['XYZ'.indexOf(c[0])] : 0); else r = mul(r, rot(c[0], x)); });
      if (q.up) { const m = R.get(q.up), b = P.get(q.up), t = app(m, p); p = [b[0] + t[0], b[1] + t[1], b[2] + t[2]]; r = mul(m, r); } R.set(q, r); P.set(q, p); out[q.name] = p.map(x => x * UNIT); out[q.name + '~'] = r;
    } return out;
  };
  return { count, fps: 1 / step, dur: count * step, sec: t => at(t / step), names: nodes.map(q => q.name) };
}

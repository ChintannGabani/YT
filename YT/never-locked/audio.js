'use strict';
// Original score and sound effects, synthesised from scratch: no samples, nothing to license.
// Everything is written into a circular buffer, so tails wrap from the end to the start and the loop is seamless.
const fs = require('fs');
const { FPS, N, T, KNOCKS, catPath } = require('./timeline');
const SR = 48000, LEN = Math.round((N / FPS) * SR), TAU = Math.PI * 2;
const dry = [new Float64Array(LEN), new Float64Array(LEN)], wet = [new Float64Array(LEN), new Float64Array(LEN)];
const sec = f => f / FPS, hz = m => 440 * Math.pow(2, (m - 69) / 12), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
let seed = 20261223; const noise = () => { seed = (seed * 48271) % 2147483647; return seed / 1073741823.5 - 1; };

function put(t0, dur, fn, { gain = 1, pan = 0, send = 0.2 } = {}) {
  const n = Math.round(dur * SR), s0 = Math.round(t0 * SR), gl = gain * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = gain * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2;
  for (let i = 0; i < n; i++) { const v = fn(i / SR), k = (((s0 + i) % LEN) + LEN) % LEN; dry[0][k] += v * gl; dry[1][k] += v * gr; wet[0][k] += v * gl * send; wet[1][k] += v * gr * send; }
}
function filter(type, f0, q = 0.7) {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0, n = 0;
  return (x, t) => {
    if (n++ % 32 === 0) { const w = TAU * clamp(typeof f0 === 'function' ? f0(t) : f0, 20, SR * 0.45) / SR, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; if (type === 'lp') { b0 = b2 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; } else if (type === 'hp') { b0 = b2 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; } else { b0 = al / a0; b1 = 0; b2 = -b0; } a1 = -2 * c / a0; a2 = (1 - al) / a0; }
    const y = b0 * x + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; return y;
  };
}
// a set of ringing modes, struck once: [frequency, level, decay seconds]
function modes(list) { const st = list.map(([f, a, d]) => { const w = TAU * f / SR, r = Math.exp(-1 / (d * SR)); return { c: 2 * r * Math.cos(w), r2: r * r, y1: a * Math.sin(w), y2: 0 }; }); return () => { let v = 0; for (const s of st) { v += s.y1; const y = s.c * s.y1 - s.r2 * s.y2; s.y2 = s.y1; s.y1 = y; } return v; }; }

function piano(t0, midi, vel = 0.5, { pan = 0, send = 0.4, dur = 3 } = {}) {
  const f = hz(midi), list = []; for (let k = 1; k <= 12; k++) { const fk = k * f * Math.sqrt(1 + 0.00035 * k * k); if (fk > 9000) break; const a = Math.pow(k, -1.3 - 0.9 * (1 - vel)) * (0.35 + Math.abs(Math.sin(Math.PI * k / 7.3))), d = 1.7 * Math.pow(220 / f, 0.35) / (1 + 0.45 * (k - 1)); for (const c of [-1.1, 1.2]) list.push([fk * Math.pow(2, c / 1200), a * 0.5, d]); }
  const m = modes(list), lp = filter('lp', 1100); put(t0, dur, t => (m() * (1 - Math.exp(-t / 0.0022)) + lp(noise(), t) * 0.5 * Math.exp(-t / 0.011)) * smooth((dur - t) / 0.35), { gain: 0.2 * vel, pan, send });
}
const pluck = (t0, midi, vel, pan = 0) => { const f = hz(midi), m = modes([[f, 1, 0.16], [2 * f, 0.35, 0.09], [3.01 * f, 0.16, 0.05], [4.02 * f, 0.07, 0.03]]); put(t0, 0.7, t => m() * (1 - Math.exp(-t / 0.0015)), { gain: 0.17 * vel, pan, send: 0.35 }); };
function pad(t0, dur, notes, { gain = 0.05, att = 0.6, rel = 0.8, bright = 1.8 } = {}) {
  for (const m of notes) for (const [cents, pan] of [[-6, -0.65], [0.5, 0], [6, 0.65]]) { const f = hz(m) * Math.pow(2, cents / 1200), ph = Math.abs(noise()) * TAU; put(t0, dur, t => { let v = 0; for (let k = 1; k <= 5; k++) v += Math.sin(TAU * f * k * t + ph * k) * Math.pow(k, -bright); return v * smooth(t / att) * smooth((dur - t) / rel) * (1 + 0.12 * Math.sin(TAU * 0.6 * t + ph)); }, { gain: gain * Math.pow(60 / Math.max(36, m), 0.4), pan, send: 0.45 }); }
}
function wind(t0, dur, freq, q, env, gain, pan = 0, send = 0.3) { const a = filter('bp', freq, q), b = filter('bp', freq, q); put(t0, dur, t => b(a(noise(), t), t) * env(t / dur), { gain, pan, send }); }
function bell(t0, vel, pan) { const j = 1 + 0.02 * noise(), m = modes([[4180 * j, 1, 0.09], [6730 * j, 0.7, 0.07], [9150 * j, 0.4, 0.045], [2890 * j, 0.25, 0.06]]); put(t0, 0.4, m, { gain: 0.035 * vel, pan, send: 0.5 }); }
function knock(t0, vel, pitch, pan, send = 0.35) { const m = modes([[196 * pitch, 1, 0.055], [318 * pitch, 0.8, 0.045], [487 * pitch, 0.5, 0.035], [792 * pitch, 0.35, 0.022], [1460 * pitch, 0.2, 0.012]]), lp = filter('lp', 2600); put(t0, 0.5, t => m() + lp(noise(), t) * 0.7 * Math.exp(-t / 0.004), { gain: 0.34 * vel, pan, send }); }

// ---- 0.0  light collapses, door slams
wind(-0.02, 0.34, t => 2600 - 6500 * t, 0.8, u => Math.pow(1 - u, 0.6) * smooth(u / 0.08), 0.5);
{ const t0 = sec(T.slam); let ph = 0; put(t0, 1.5, t => { ph += TAU * (41 + 70 * Math.exp(-t / 0.04)) / SR; return Math.sin(ph) * Math.exp(-t / 0.27); }, { gain: 0.95, send: 0.16 });
  const m = modes([[116, 1, 0.15], [183, 0.8, 0.12], [267, 0.6, 0.09], [402, 0.45, 0.06], [655, 0.3, 0.04]]), lp = filter('lp', t => 3200 * Math.exp(-t / 0.05) + 260); put(t0, 0.9, t => m() * 0.8 + lp(noise(), t) * 1.5 * Math.exp(-t / 0.05), { gain: 0.5, send: 0.55 });
  put(t0 + 0.028, 0.2, modes([[1890, 1, 0.02], [3120, 0.7, 0.016], [4730, 0.4, 0.01]]), { gain: 0.09, pan: -0.2, send: 0.4 }); }
// ---- 0.7  three knocks. nothing.
KNOCKS.forEach((k, i) => knock(sec(k), 0.95 - 0.1 * i, 1 - 0.015 * i, 0.1));
// dark bed: A minor
pad(1.3, sec(T.lapseEnd) - 1.26, [33, 40, 45, 48], { gain: 0.024, att: 0.9, rel: 0.12, bright: 1.7 });
piano(1.3, 69, 0.42, { pan: -0.15 }); piano(1.55, 72, 0.4, { pan: 0.1 });
// ---- 1.8  years go by: clock and piano speed up together
{ const start = sec(T.shot2) + 0.02, stop = sec(T.lapseEnd), notes = [57, 64, 69, 72, 53, 60, 65, 69, 60, 67, 72, 76, 64, 68, 71, 76, 80], n = notes.length, r = Math.pow(0.24, 1 / (n - 1)); let sum = 0; for (let i = 0; i < n; i++) sum += Math.pow(r, i); const first = (stop - start) / sum; let t = start;
  notes.forEach((m, i) => { const step = first * Math.pow(r, i), u = i / (n - 1); piano(t, m, 0.44 + 0.36 * u, { pan: (i % 4 - 1.5) * 0.22, dur: 1.6 }); if (i % 4 === 0) piano(t, m - 12, 0.32 + 0.2 * u, { dur: 2 }); 
    for (const [q, hi] of step > 0.2 ? [[0, 1], [0.5, 0]] : [[0, i % 2]]) { const k = modes(hi ? [[2350, 1, 0.011], [3580, 0.6, 0.008], [1180, 0.4, 0.016]] : [[1720, 1, 0.013], [2660, 0.5, 0.009], [860, 0.4, 0.018]]); put(t + q * step, 0.12, k, { gain: 0.11 + 0.07 * u, pan: hi ? 0.25 : -0.25, send: 0.25 }); }
    t += step; });
  wind(start + 0.5, stop - start - 0.5, tt => 260 + 2300 * Math.pow(tt / 2.3, 2.2), 1.3, u => Math.pow(u, 2.2) * smooth((1 - u) / 0.015), 0.42, 0, 0.35); }
// ---- 4.6  silence, one long breath out
wind(sec(T.lapseEnd) + 0.1, 0.5, t => 900 - 700 * t, 0.9, u => Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.6), 0.075, -0.25, 0.3);
// ---- 5.0  the cat: soft paws, collar bell, tiptoe melody
{ const tune = [64, 67, 69, 67, 71, 69, 72, 74, 76]; let last = Math.floor(catPath(T.catIn).stride * 2), i = 0;
  for (let f = T.catIn; f < T.catAt; f += 0.05) { const s = Math.floor(catPath(f).stride * 2); if (s > last) { last = s; const t = sec(f), pan = clamp(-0.7 + 1.0 * (f - T.catIn) / (T.catAt - T.catIn), -0.7, 0.3), lp = filter('lp', 420); put(t, 0.09, tt => lp(noise(), tt) * Math.exp(-tt / 0.016), { gain: 0.5, pan, send: 0.15 }); bell(t + 0.012, 0.9, pan); bell(t + 0.05, 0.45, pan); pluck(t, tune[i++ % tune.length], 0.8, pan * 0.5); } } }
pluck(sec(197), 72, 0.75, 0.05); pluck(sec(200.5), 76, 0.8, 0.1); bell(sec(199), 1, 0.1);
// ---- 6.8  one tap. click. creak.
knock(sec(T.push), 0.62, 1.32, 0.12, 0.3); put(sec(T.push) + 0.035, 0.25, modes([[2210, 1, 0.018], [3640, 0.8, 0.014], [5230, 0.4, 0.009], [980, 0.5, 0.02]]), { gain: 0.12, pan: 0.1, send: 0.45 });
{ let ph = 0, imp = 0; const res = [[430, 7], [760, 9], [1190, 10], [1830, 11]].map(([f, q]) => filter('bp', t => f * (1 + 0.16 * Math.sin(TAU * 0.9 * t)), q)); const dur = 0.86;
  put(sec(T.push) + 0.07, dur, t => { const u = t / dur, rate = 30 + 46 * Math.sin(Math.PI * Math.pow(u, 0.8)) + 9 * Math.sin(TAU * 5.3 * t); ph += rate / SR; if (ph >= 1) { ph -= 1; imp = 1 + 0.5 * noise(); } else imp *= 0.72; const x = imp + 0.03 * noise(); return (res[0](x, t) + 0.9 * res[1](x, t) + 0.75 * res[2](x, t) + 0.5 * res[3](x, t)) * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.8); }, { gain: 2.4, pan: 0.15, send: 0.4 }); }
// ---- 7.2  light finds his face: everything breathes in
pad(sec(T.close) - 0.1, 0.72, [43, 55, 59, 62, 67], { gain: 0.035, att: 0.55, rel: 0.12, bright: 1.6 });
wind(sec(T.close) - 0.05, sec(T.wide - T.close) + 0.05, t => 1800 + 7000 * t, 0.7, u => Math.pow(u, 2.6), 0.4, 0, 0.5);
// ---- 7.6  the door swings open: C major
{ const t0 = sec(T.wide); pad(t0 - 0.03, 1.5, [36, 48, 55, 59, 62, 64, 67], { gain: 0.032, att: 0.09, rel: 0.55, bright: 1.5 }); pad(t0 + 1.27, 1.12, [41, 53, 57, 60, 64, 69], { gain: 0.032, att: 0.25, rel: 0.45, bright: 1.5 });
  put(t0, 1.6, t => Math.sin(TAU * 65.4 * t) * Math.exp(-t / 0.6) * smooth(t / 0.012), { gain: 0.32, send: 0.1 }); const hp = filter('hp', 5200); put(t0, 1.6, t => hp(noise(), t) * Math.exp(-t / 0.42) * smooth(t / 0.02), { gain: 0.05, send: 0.6 });
  [[36, 0.6], [48, 0.62], [55, 0.55], [64, 0.6], [67, 0.55]].forEach(([m, v], i) => piano(t0 + i * 0.012, m, v, { pan: -0.3 + i * 0.15, dur: 2.4 }));
  [[0, 76, 0.62], [0.2, 79, 0.58], [0.38, 83, 0.55], [sec(245) - t0, 86, 0.62], [sec(251) - t0, 84, 0.74], [sec(251) - t0, 72, 0.6], [1.27, 81, 0.5], [1.27, 41, 0.5], [1.5, 79, 0.46], [1.74, 76, 0.42]].forEach(([d, m, v]) => piano(t0 + d, m, v, { pan: 0.12, send: 0.55, dur: 2 }));
  for (let i = 0; i < 9; i++) { const m = [88, 91, 95, 96, 98, 100, 103][Math.floor(Math.abs(noise()) * 7)]; put(t0 + 0.1 + i * 0.15, 0.6, modes([[hz(m), 1, 0.16], [hz(m) * 2.01, 0.25, 0.07]]), { gain: 0.016, pan: noise() * 0.8, send: 0.9 }); } }
// birds outside
[[8.42, 3400, 0.4], [8.55, 3900, 0.45], [8.98, 3100, 0.55], [9.08, 3600, 0.6], [9.17, 4200, 0.5]].forEach(([t0, f, pan]) => { let ph = 0; put(t0, 0.085, t => { const u = t / 0.085; ph += TAU * (f + 900 * Math.sin(Math.PI * u) - 500 * u) / SR; return Math.sin(ph) * Math.pow(Math.sin(Math.PI * u), 1.5); }, { gain: 0.028, pan, send: 0.7 }); });
// ---- 9.4  light rushes in, back to the start
wind(sec(T.flood) - 0.05, sec(N - T.flood) + 0.05, t => 500 + 5200 * Math.pow(t / 0.6, 2), 0.7, u => Math.pow(u, 2.4), 0.62, 0, 0.35);

// ---- room: feedback delay network, run twice round the loop so the tail is already there at frame 0
const out = [new Float64Array(LEN), new Float64Array(LEN)];
{ const D = [1423, 1777, 2003, 2311, 2609, 2953, 3331, 3761], g = D.map(d => Math.pow(10, -3 * d / (SR * 2.1))), buf = D.map(d => new Float64Array(d)), pos = D.map(() => 0), lp = D.map(() => 0), hpL = filter('hp', 190), hpR = filter('hp', 190), PRE = Math.round(0.016 * SR);
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < LEN; i++) { const k = (i - PRE + LEN) % LEN, inL = hpL(wet[0][k], 0), inR = hpR(wet[1][k], 0); let sum = 0; for (let j = 0; j < 8; j++) { lp[j] += 0.42 * (buf[j][pos[j]] - lp[j]); sum += lp[j]; } sum *= 0.25; let l = 0, r = 0; for (let j = 0; j < 8; j++) { const v = lp[j]; if (j % 2) r += j % 4 === 1 ? v : -v; else l += j % 4 === 0 ? v : -v; buf[j][pos[j]] = (j % 2 ? inR : inL) + (v - sum) * g[j]; pos[j] = (pos[j] + 1) % D[j]; } if (pass) { out[0][i] = l * 0.55; out[1][i] = r * 0.55; } } }
let peak = 0; for (let c = 0; c < 2; c++) for (let i = 0; i < LEN; i++) { const v = Math.tanh((dry[c][i] + out[c][i]) * 1.05); out[c][i] = v; peak = Math.max(peak, Math.abs(v)); }
const file = process.argv[2] || 'audio.wav', data = Buffer.alloc(LEN * 8), k = 0.89 / peak; for (let i = 0; i < LEN; i++) { data.writeFloatLE(out[0][i] * k, i * 8); data.writeFloatLE(out[1][i] * k, i * 8 + 4); }
const h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + data.length, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(3, 20); h.writeUInt16LE(2, 22); h.writeUInt32LE(SR, 24); h.writeUInt32LE(SR * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(32, 34); h.write('data', 36); h.writeUInt32LE(data.length, 40);
fs.writeFileSync(file, Buffer.concat([h, data])); console.log(`${file}: ${(LEN / SR).toFixed(2)} s, peak before scaling ${peak.toFixed(3)}`);

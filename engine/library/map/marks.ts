// The marks of the detective on the map: walking trails, pins, evidence numbers, red circles, thread, name tags, speech bubbles.
// They stay the same size in the picture when the camera flies in, so words can always be read.
import type { Ctx } from '../../src/draw.ts';
import { linear, radial } from '../../src/draw.ts';
import { TAU, backOut, clamp, css, hashStr, lerp, mixc, rng, shade, smooth } from '../../src/util.ts';
import { flat, onFloor, type P2 } from './iso.ts';
import type { Brush } from './kit.ts';
import type { Mark } from './scene.ts';
import { along } from './scene.ts';
import type { Cam } from './stage.ts';

export interface Skin { red: string; amber: string; paper: string; ink: string; yellow: string; navy: string; brass: string }
export const SKIN: Skin = { red: '#d8342f', amber: '#ffb45e', paper: '#f0e2c2', ink: '#1c130d', yellow: '#f4c430', navy: '#0b1420', brass: '#c79a4b' };
export interface MarkView { t: number; cam: Cam; u: number; big: number; skin: Skin; who: (id: string) => { x: number; y: number; z: number; top: number } | null }   // u = one pixel of a 1080 picture in sheet metres

const inn = (m: Mark, t: number, d = 0.35) => (m.t0 < -0.5 ? 1 : clamp((t - m.t0) / d)), out = (m: Mark, t: number, d = 0.25) => (m.t1 > 1e5 ? 1 : clamp((m.t1 - t) / d));
const live = (m: Mark, t: number) => t >= m.t0 && t < m.t1;
/** Colours that can be told apart on the map, one for each person. */
export const TRAILS = ['#ffd257', '#ff6b5a', '#63d3ff', '#8df08a', '#ff9be0', '#ffffff'];

// ------------------------------------------------------------------ on the ground
export function floorMarks(c: Ctx, D: Brush, marks: Mark[], v: MarkView) {
  let n = 0; for (const m of marks) { if (m.kind === 'trail') n++; if (!live(m, v.t)) continue; const a = out(m, v.t); c.save(); c.globalAlpha = a;
    if (m.kind === 'trail') trail(c, m, v, m.a.color ?? TRAILS[(n - 1) % TRAILS.length]);
    else if (m.kind === 'circle') ring(c, m, v); else if (m.kind === 'cross') cross(c, m, v); else if (m.kind === 'arrow') arrow(c, m, v); else if (m.kind === 'ripple') ripple(c, m, v); else if (m.kind === 'steps') steps(c, m, v);
    else if (m.kind === 'pin' || m.kind === 'marker' || m.kind === 'flag') { const [x, y] = place(m, v); onFloor(c, x, y, m.z ?? 0); const r = 16 * v.u * inn(m, v.t); c.fillStyle = radial(c, r * 0.6, r * 0.2, 0, r * 2.4, [[0, 'rgba(8,4,10,0.6)'], [1, 'rgba(8,4,10,0)']]); c.fillRect(-r * 3, -r * 3, r * 6, r * 6); }
    c.restore(); }
  void D;
}
const place = (m: Mark, v: MarkView): P2 => { const p = m.who ? v.who(m.who) : null; return p ? [p.x, p.y] : m.at ?? [0, 0]; };

function trail(c: Ctx, m: Mark, v: MarkView, col: string) {
  const g = m.t0 < -0.5 && m.t0 + (m.grow ?? 1) < v.t ? 1 : clamp((v.t - m.t0) / (m.grow ?? 1)), len = m.len! * (m.who ? walked(g) : smooth(g)), gap = clamp(15 * v.u * 1.7, 0.18, 0.75), r = clamp(5.2 * v.u, 0.045, 0.2), n = Math.floor(len / gap);
  onFloor(c, 0, 0, 0.012); const dots = (dx: number, k: number, fill: string) => { c.fillStyle = fill; for (let i = 0; i <= n; i++) { const [x, y] = along(m.path!, i * gap), age = clamp((len - i * gap) / (gap * 1.5)), q = r * k * (0.6 + 0.4 * age); c.beginPath(); c.arc(x + dx, y + dx, q, 0, TAU); c.fill(); } };
  dots(r * 0.35, 1.35, 'rgba(6,3,10,0.45)'); dots(0, 1.32, css(shade(col, 0.28))); dots(0, 1, col); dots(-r * 0.2, 0.42, 'rgba(255,255,255,0.75)');
  const [sx, sy] = m.path![0]; c.strokeStyle = css(shade(col, 0.28)); c.lineWidth = r * 1.6; c.beginPath(); c.arc(sx, sy, r * 2.7, 0, TAU); c.stroke(); c.strokeStyle = col; c.lineWidth = r * 0.9; c.stroke();
  if (!m.who && g > 0.05) { const [x, y] = along(m.path!, len), [bx, by] = along(m.path!, Math.max(0, len - 0.3)), a = Math.atan2(y - by, x - bx), k = r * 4.2; c.translate(x, y); c.rotate(a); for (const [q, f] of [[1.28, css(shade(col, 0.28))], [1, col]] as [number, string][]) { c.fillStyle = f; c.beginPath(); c.moveTo(k * q, 0); c.lineTo(-k * 0.55 * q, -k * 0.75 * q); c.lineTo(-k * 0.22 * q, 0); c.lineTo(-k * 0.55 * q, k * 0.75 * q); c.closePath(); c.fill(); } }
}
/** People start and stop softly; the trail does the same. */
const walked = (g: number) => { const r = 0.1; return g < r ? g * g / (2 * r * (1 - r)) : g > 1 - r ? 1 - (1 - g) ** 2 / (2 * r * (1 - r)) : (g - r / 2) / (1 - r); };

/** A circle by hand with a thick red pencil. */
function ring(c: Ctx, m: Mark, v: MarkView) {
  const [x, y] = place(m, v), R = Number(m.a.size ?? 0) || clamp(70 * v.u, 0.75, 3.2), k = smooth(inn(m, v.t, 0.55)), r = rng(hashStr(m.key)), col = m.a.color ?? v.skin.red, turns = 1.9, n = 84, w0 = r() * TAU; onFloor(c, x, y, (m.z ?? 0) + 0.015); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [dx, lw, st] of [[R * 0.03, 9, 'rgba(8,2,6,0.4)'], [0, 7, css(shade(col, 0.62))], [0, 5, col]] as [number, number, string][]) { c.strokeStyle = st; c.lineWidth = lw * v.u; c.beginPath(); for (let i = 0; i <= n * k; i++) { const q = i / n, a = w0 + q * turns * TAU, rr = R * (0.93 + 0.1 * Math.sin(a * 0.5 + 1) + 0.05 * q + 0.018 * Math.sin(a * 5)); const px = Math.cos(a) * rr + dx, py = Math.sin(a) * rr * 0.96 + dx; if (i) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke(); }
}
function cross(c: Ctx, m: Mark, v: MarkView) { const [x, y] = place(m, v), R = Number(m.a.size ?? 0) || clamp(34 * v.u, 0.4, 1.6), k = inn(m, v.t, 0.4), col = m.a.color ?? v.skin.red; onFloor(c, x, y, (m.z ?? 0) + 0.015); c.lineCap = 'round'; for (const [d, lw, st] of [[R * 0.06, 11, 'rgba(8,2,6,0.4)'], [0, 8.5, css(shade(col, 0.6))], [0, 6, col]] as [number, number, string][]) { c.strokeStyle = st; c.lineWidth = lw * v.u; const a = clamp(k * 2), b = clamp(k * 2 - 1); c.beginPath(); c.moveTo(-R + d, -R * 0.92 + d); c.quadraticCurveTo(0, R * 0.08, -R + 2 * R * a + d, -R * 0.92 + 1.9 * R * a + d); if (b > 0) { c.moveTo(R + d, -R * 0.96 + d); c.quadraticCurveTo(-R * 0.05, 0, R - 2 * R * b + d, -R * 0.96 + 1.92 * R * b + d); } c.stroke(); } }
function arrow(c: Ctx, m: Mark, v: MarkView) { const [a, b] = m.path!, k = smooth(clamp((v.t - m.t0) / 0.6)) || (m.t0 < -0.5 ? 1 : 0), col = m.a.color ?? v.skin.red, dx = b[0] - a[0], dy = b[1] - a[1], cx = (a[0] + b[0]) / 2 - dy * 0.22, cy = (a[1] + b[1]) / 2 + dx * 0.22, at = (q: number): P2 => [(1 - q) ** 2 * a[0] + 2 * q * (1 - q) * cx + q * q * b[0], (1 - q) ** 2 * a[1] + 2 * q * (1 - q) * cy + q * q * b[1]], W = 11 * v.u; onFloor(c, 0, 0, 0.02); c.lineCap = 'round'; c.lineJoin = 'round';
  for (const [d, w, st] of [[W * 0.5, 1.4, 'rgba(8,2,6,0.4)'], [0, 1.45, css(shade(col, 0.45))], [0, 1, col]] as [number, number, string][]) { c.strokeStyle = st; c.fillStyle = st; c.lineWidth = W * w; c.beginPath(); for (let i = 0; i <= 24; i++) { const p = at(i / 24 * k * 0.94); if (i) c.lineTo(p[0] + d, p[1] + d); else c.moveTo(p[0] + d, p[1] + d); } c.stroke(); if (k > 0.1) { const e = at(k), f = at(Math.max(0, k - 0.12)), g = Math.atan2(e[1] - f[1], e[0] - f[0]), s = W * (2.6 + (w - 1)); c.save(); c.translate(e[0] + d, e[1] + d); c.rotate(g); c.beginPath(); c.moveTo(s * 0.5, 0); c.lineTo(-s, -s * 0.85); c.lineTo(-s, s * 0.85); c.closePath(); c.fill(); c.restore(); } } }
function ripple(c: Ctx, m: Mark, v: MarkView) { const [x, y] = place(m, v), col = m.a.color ?? v.skin.amber; onFloor(c, x, y, (m.z ?? 0) + 0.015); for (let i = 0; i < 3; i++) { const q = ((v.t - m.t0) * 0.75 + i / 3) % 1, R = clamp(90 * v.u, 0.8, 4) * q; c.strokeStyle = css(col, (1 - q) * 0.9); c.lineWidth = 5 * v.u * (1 - q * 0.6); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.stroke(); } }
function steps(c: Ctx, m: Mark, v: MarkView) { const p = m.path ?? [place(m, v), place(m, v)]; void p; const [x, y] = place(m, v), k = clamp(0.32, 9 * v.u, 0.6), g = inn(m, v.t, 1.2); onFloor(c, x, y, 0.012); c.rotate(((Number(m.a.face) || 0) * Math.PI) / 180); for (let i = 0; i < 6 * g; i++) { c.save(); c.translate((i % 2 ? 0.5 : -0.5) * k * 0.55, -i * k * 0.95); for (const [d, st] of [[0.03, 'rgba(255,240,210,0.35)'], [0, m.a.color ?? 'rgba(34,16,10,0.85)']] as [number, string][]) { c.fillStyle = st; c.beginPath(); c.ellipse(d, d, k * 0.17, k * 0.27, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(d, d + k * 0.38, k * 0.12, k * 0.13, 0, 0, TAU); c.fill(); } c.restore(); } }

// ------------------------------------------------------------------ standing above the map
export function aboveMarks(c: Ctx, D: Brush, marks: Mark[], v: MarkView) {
  // a lit circle: everything else gets dark
  for (const m of marks) if (m.kind === 'spot' && live(m, v.t)) { const [x, y] = place(m, v), [fx, fy] = flat(x, y, m.z ?? 0), R = Number(m.a.size ?? 0) || 2.2, k = smooth(inn(m, v.t, 0.5)) * out(m, v.t, 0.4), w = v.cam.w, q = lerp(3, 1, smooth(inn(m, v.t, 0.6))); c.save(); c.translate(fx, fy - 0.35); c.scale(1, 0.78); c.fillStyle = radial(c, 0, 0, R * 0.72 * q, R * 1.25 * q, [[0, 'rgba(6,5,14,0)'], [1, `rgba(6,5,14,${0.74 * k})`]]); c.fillRect(-w * 2, -w * 2, w * 4, w * 4); c.restore(); }
  for (const m of marks) if (m.kind === 'thread' && live(m, v.t)) thread(c, m, v);
  const up = marks.filter(m => ['pin', 'marker', 'flag', 'tag', 'bubble', 'question'].includes(m.kind) && live(m, v.t)).map(m => { const p = m.who ? v.who(m.who) : null; if (m.who && !p) return null; const [x, y] = p ? [p.x, p.y] : m.at!; return { m, x, y, z: p ? (m.kind === 'tag' || m.kind === 'bubble' || m.kind === 'question' ? p.top : p.z) : m.z ?? 0 }; }).filter(q => !!q).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const q of up) { const [x, y] = flat(q.x, q.y, q.z), m = q.m, a = out(m, v.t); c.save(); c.translate(x, y); c.scale(v.u, v.u); c.globalAlpha = a; const k = backOut(inn(m, v.t, 0.38), 1.9) * (m.t1 > 1e5 ? 1 : 0.6 + 0.4 * a);
    if (m.kind === 'pin') pin(c, D, m, v, k); else if (m.kind === 'marker') marker(c, D, m, v, k); else if (m.kind === 'flag') flag(c, D, m, v, k); else if (m.kind === 'tag') tag(c, D, m, v, k); else if (m.kind === 'question') question(c, D, m, v, k); else bubble(c, D, m, v, k); c.restore(); }
}

/** Text size and width in picture pixels. */
export function measure(c: Ctx, s: string, size: number, font: string) { c.font = `${size}px ${font}`; return c.measureText(s).width; }
function say(c: Ctx, s: string, x: number, y: number, size: number, font: string, col: string, align: 'left' | 'center' | 'right' = 'center') { c.font = `${size}px ${font}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); }
/** A strip of paper with uneven ends and a soft shadow. */
export function strip(c: Ctx, x: number, y: number, w: number, h: number, col: string, seed = 1, torn = 5) { const r = rng(seed), pts: P2[] = [[x, y + r() * 2]]; const n = 5; pts.push([x + w, y - r() * 2]); for (let i = 1; i < n; i++) pts.push([x + w + (i % 2 ? torn : 0) * r(), y + h * i / n]); pts.push([x + w, y + h + r() * 2], [x, y + h - r() * 2]); for (let i = n - 1; i > 0; i--) pts.push([x - (i % 2 ? torn : 0) * r(), y + h * i / n]); c.save(); c.shadowColor = 'rgba(5,2,8,0.6)'; c.shadowBlur = 14; c.shadowOffsetY = 5; c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = col; c.fill(); c.restore(); c.fillStyle = linear(c, 0, y, 0, y + h, [[0, 'rgba(255,255,245,0.35)'], [0.4, 'rgba(255,255,255,0)'], [1, 'rgba(90,50,20,0.22)']]); c.fill(); }

function pin(c: Ctx, D: Brush, m: Mark, v: MarkView, k: number) {
  const h = 74 * v.big, r = 17 * v.big, col = m.a.color ?? v.skin.red, drop = (1 - clamp(inn(m, v.t, 0.3))) * -160; void D; c.translate(0, drop); c.strokeStyle = '#d5dade'; c.lineWidth = 4.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h + r); c.stroke(); c.strokeStyle = 'rgba(30,30,40,0.5)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(1.6, 0); c.lineTo(1.6, -h + r); c.stroke();
  c.fillStyle = radial(c, -r * 0.35, -h - r * 0.4, 0, r * 1.7, [[0, css(mixc(col, '#ffffff', 0.65))], [0.35, col], [1, css(shade(col, 0.42))]]); c.beginPath(); c.arc(0, -h, r, 0, TAU); c.fill(); c.strokeStyle = css(shade(col, 0.32)); c.lineWidth = 2; c.stroke();
  if (m.a.text) label(c, m.a.text, 0, -h - r - 14, k, v, m.a.sub);
}
function label(c: Ctx, text: string, x: number, y: number, k: number, v: MarkView, sub?: string, col = v.skin.paper, ink = v.skin.ink) { const s = 40 * v.big, w = Math.max(measure(c, text, s, 'StudioLabel'), sub ? measure(c, sub, s * 0.66, 'StudioLabel') : 0) + 40, h = s * (sub ? 1.95 : 1.26); c.save(); c.translate(x, y); c.scale(Math.max(0.01, k), Math.max(0.01, k)); c.rotate(((hashStr(text) % 7) - 3) * 0.006); strip(c, -w / 2, -h, w, h, col, hashStr(text)); say(c, text, 0, -h + s * 0.68, s, 'StudioLabel', ink); if (sub) say(c, sub, 0, -h + s * 1.46, s * 0.66, 'StudioLabel', css(mixc(ink, v.skin.red, 0.55))); c.restore(); }
function marker(c: Ctx, D: Brush, m: Mark, v: MarkView, k: number) {
  void D; const s = 62 * v.big * Math.max(0.01, k), col = m.a.color ?? v.skin.yellow, n = String(m.a.value ?? '1'); c.save(); c.shadowColor = 'rgba(5,2,8,0.6)'; c.shadowBlur = 12; c.shadowOffsetY = 4; c.fillStyle = css(shade(col, 0.6)); c.beginPath(); c.moveTo(s * 0.44, -s * 1.12); c.lineTo(s * 0.86, -s * 0.16); c.lineTo(s * 0.56, 0); c.closePath(); c.fill(); c.restore(); c.fillStyle = linear(c, 0, -s * 1.15, 0, 0, [[0, css(mixc(col, '#fffbe0', 0.4))], [0.3, col], [1, css(shade(col, 0.82))]]); c.beginPath(); c.moveTo(-s * 0.44, -s * 1.12); c.lineTo(s * 0.44, -s * 1.12); c.lineTo(s * 0.56, 0); c.lineTo(-s * 0.56, 0); c.closePath(); c.fill(); c.strokeStyle = '#3a2a08'; c.lineWidth = 2.6; c.lineJoin = 'round'; c.stroke();
  say(c, n, 0, -s * 0.52, s * 0.98, 'StudioLabel', '#1c1408'); if (m.a.text) label(c, m.a.text, 0, -s * 1.24, k, v);
}
function flag(c: Ctx, D: Brush, m: Mark, v: MarkView, k: number) { void D; const h = 58 * v.big * clamp(k, 0, 1.1); c.strokeStyle = '#5a3a20'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -h); c.stroke(); c.strokeStyle = 'rgba(255,220,170,0.5)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-1, 0); c.lineTo(-1, -h); c.stroke(); label(c, m.a.text ?? '', 0, -h + 10, k, v, m.a.sub, m.a.color ?? v.skin.paper); }
function tag(c: Ctx, D: Brush, m: Mark, v: MarkView, k: number) { void D; const y = -26 * v.big; c.fillStyle = m.a.color ?? v.skin.red; c.beginPath(); c.moveTo(-11, y - 2); c.lineTo(11, y - 2); c.lineTo(0, y + 14); c.closePath(); c.fill(); label(c, m.a.text ?? '', 0, y, k, v, m.a.sub, m.a.color ?? v.skin.red, '#fff6e2'); }
function question(c: Ctx, D: Brush, m: Mark, v: MarkView, k: number) { void D; const s = Number(m.a.size ?? 0) * 40 || 130 * v.big, b = Math.sin(v.t * 2.6) * 6, x = m.a.text ?? '?'; c.translate(0, -s * 0.62 + b); c.scale(Math.max(0.01, k), Math.max(0.01, k)); c.rotate(Math.sin(v.t * 1.7) * 0.06); c.font = `${s}px StudioDisplay`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.shadowColor = 'rgba(5,2,8,0.7)'; c.shadowBlur = 20; c.strokeStyle = '#2a0d08'; c.lineWidth = s * 0.13; c.strokeText(x, 0, 0); c.shadowColor = 'transparent'; c.fillStyle = linear(c, 0, -s * 0.5, 0, s * 0.5, [[0, '#ffe9a6'], [0.5, m.a.color ?? v.skin.yellow], [1, '#e07a2a']]); c.fillText(x, 0, 0); }
function bubble(c: Ctx, D: Brush, m: Mark, v: MarkView, k: number) {
  void D; const think = m.a.style === 'think', text = m.a.text ?? m.a.icon ?? '…', s = 42 * v.big, words = text.split(' '), lines: string[] = []; let row = ''; for (const w of words) { if (row && measure(c, `${row} ${w}`, s, 'StudioLabel') > 330 * v.big) { lines.push(row); row = w; } else row = row ? `${row} ${w}` : w; } lines.push(row); const w = Math.max(s * 1.5, ...lines.map(l => measure(c, l, s, 'StudioLabel'))) + s * 1.05, h = lines.length * s * 1.14 + s * 0.55, y = -40 * v.big;
  c.scale(Math.max(0.01, k), Math.max(0.01, k)); const shape = (g: number) => { c.beginPath(); c.roundRect(-w / 2 - g, y - h - g, w + 2 * g, h + 2 * g, Math.min(h / 2, s * 0.62) + g); if (!think) { c.moveTo(-15 - g, y - 4); c.lineTo(3, y + 28 + g * 1.6); c.lineTo(17 + g, y - 4); } }; c.save(); c.shadowColor = 'rgba(5,2,8,0.55)'; c.shadowBlur = 16; c.shadowOffsetY = 6; shape(3.2); c.fillStyle = '#2a1a14'; c.fill(); c.restore(); shape(0); c.fillStyle = m.a.color ?? '#fffaf0'; c.fill(); if (think) for (const [x, q, r] of [[4, 12, 8], [0, 28, 5]]) { c.beginPath(); c.arc(x, y + q, r + 3, 0, TAU); c.fillStyle = '#2a1a14'; c.fill(); c.beginPath(); c.arc(x, y + q, r, 0, TAU); c.fillStyle = '#fffaf0'; c.fill(); }
  lines.forEach((l, i) => say(c, l, 0, y - h + s * 0.86 + i * s * 1.14, s, 'StudioLabel', '#26160f'));
}
/** Red thread between two pins, like on the wall of a detective. */
function thread(c: Ctx, m: Mark, v: MarkView) { const [a, b] = m.path!, hh = 60 * v.u * v.big, A = flat(...a), B = flat(...b), k = smooth(m.t0 < -0.5 ? 1 : clamp((v.t - m.t0) / 0.7)), col = m.a.color ?? v.skin.red, sag = Math.hypot(A[0] - B[0], A[1] - B[1]) * 0.07, al = out(m, v.t); c.save(); c.globalAlpha = al; const at = (q: number, lift: number): P2 => [lerp(A[0], B[0], q), lerp(A[1], B[1], q) - lift + 4 * q * (1 - q) * sag]; c.lineCap = 'round'; for (const [lift, w, st] of [[0, 5, 'rgba(6,2,8,0.35)'], [hh, 6.5, css(shade(col, 0.45))], [hh, 4, col]] as [number, number, string][]) { c.strokeStyle = st; c.lineWidth = w * v.u; c.beginPath(); for (let i = 0; i <= 30 * k; i++) { const p = at(i / 30, lift); if (i) c.lineTo(...p); else c.moveTo(...p); } c.stroke(); }
  for (const [p, on] of [[A, 1], [B, k > 0.98 ? 1 : 0]] as [P2, number][]) if (on) { const r = 12 * v.u * v.big; c.strokeStyle = '#cfd4d8'; c.lineWidth = 3.4 * v.u; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0], p[1] - hh); c.stroke(); c.fillStyle = radial(c, p[0] - r * 0.3, p[1] - hh - r * 0.4, 0, r * 1.6, [[0, '#ffd9cf'], [0.4, col], [1, css(shade(col, 0.4))]]); c.beginPath(); c.arc(p[0], p[1] - hh, r, 0, TAU); c.fill(); } c.restore(); }

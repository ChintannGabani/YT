// Virtual camera: framing on actors, slow moves, gentle hand-held drift, shake. Works for wide and vertical video.
import type { CameraSpec, Format, TimedShot } from './types.ts';
import type { Ground, Plan } from './motion.ts';
import { kneelAt, placeAt } from './motion.ts';
import { kneelDrop } from '../library/characters/model.ts';
import { MOODS } from '../library/characters/acting.ts';
import { clamp, fbm, hashStr, lerp, smooth } from './util.ts';

export interface View { cx: number; cy: number; vh: number; vw: number }   // centre and size of what the camera sees, in stage units
export const ASPECT: Record<Format, number> = { wide: 16 / 9, short: 9 / 16 };
export const SIZE = { wide: { final: [1920, 1080], preview: [960, 540] }, short: { final: [1080, 1920], preview: [540, 960] } } as const;

/** Smoothed actor position, so the camera follows a walk softly instead of copying every step. */
function anchor(p: Plan, g: Ground, t: number) {
  let x = 0, z = 0; const n = 7; for (let i = 0; i < n; i++) { const q = placeAt(p, g, Math.max(0, t - 0.6 + i * 0.2)); x += q.x / n; z += q.z / n; }
  const b = p.puppet.b, s = g.s(z), y = g.y(z);
  let sit = p.bases[0].sit ? 1 : 0, seat = p.bases[0].seat; for (const e of p.bases) { sit = lerp(sit, e.sit ? 1 : 0, smooth((t - e.t + 0.2) / 0.9)); if (e.sit) seat = e.seat; }
  const worn = p.puppet.dna.extras ?? [], hat = worn.includes('turban') || worn.includes('crown') ? 0.5 : worn.includes('cap') ? 0.34 : p.puppet.dna.hair.style === 'jata' ? 0.55 : 0;   // leave room for what is on the head
  const h = (b.height + hat * b.headRy - sit * (b.hipRest - seat - b.legW * 0.6) - kneelAt(p, t) * kneelDrop(b)) * s;
  const umb = p.holds.filter(q => q.t <= t).slice(-2).some(q => q.prop === 'umbrella') ? 175 * s * (b.headRy / 85) : 0;
  return { x: clamp(x, 60, 1860), y, h, head: b.headRy * s, s, umb };
}

export function cameraAt(shot: TimedShot, plans: Plan[], g: Ground, t: number, format: Format, handheldBase: number): View {
  const spec: CameraSpec = shot.spec.camera ?? {}, asp = ASPECT[format], framing = spec.framing ?? 'wide', maxVh = format === 'short' ? 1400 : 1080;
  const ids = typeof spec.focus === 'string' ? [spec.focus] : Array.isArray(spec.focus) ? spec.focus : [];
  let who = plans.filter(p => ids.includes(p.id));
  if (!who.length && !(spec.focus && typeof spec.focus === 'object') && (framing !== 'wide' || format === 'short')) who = plans.filter(p => p.vis[0].v);
  const T = spec.move === 'follow' || framing !== 'wide' || format === 'short' ? t : 0;
  let cx = 960, cy = 540, vh = maxVh;
  if (spec.focus && typeof spec.focus === 'object' && !Array.isArray(spec.focus)) { cx = spec.focus.x * 1920; cy = spec.focus.y * 1080; }
  if (who.length) {
    const A = who.map(p => anchor(p, g, T)), xs = A.map(a => a.x), x0 = Math.min(...xs), x1 = Math.max(...xs), big = A.reduce((m, a) => (a.h > m.h ? a : m)), tall = framing === 'full' ? 1 : framing === 'medium' ? 0.35 : 0, top = Math.min(...A.map(a => a.y - a.h - a.umb * tall)), over = Math.max(...A.map(a => a.umb));
    const need = (x1 - x0 + big.head * (format === 'short' ? (who.length > 1 ? 3.3 : 2.9) : 4.4)) / asp;
    cx = (x0 + x1) / 2;
    if (framing === 'full') { vh = Math.max(big.h * 1.34, need, (big.y - top) * 1.2); cy = over ? (top + big.y) / 2 + vh * 0.03 : big.y - big.h * 0.52; }
    else if (framing === 'medium') { vh = Math.max(big.h * 0.8, need); const tallAll = big.y - top; cy = vh > tallAll * 1.06 ? (top + big.y) / 2 + vh * 0.02 : top + vh * 0.42; }
    else if (framing === 'close') { vh = Math.max(big.head * 4.6, need); cy = top + vh * 0.43; }
    else if (framing === 'extreme') { vh = Math.max(big.head * 2.9, need); cy = top + vh * 0.36; }
    else if (spec.move !== 'follow' && format === 'wide') cx = 960;
    // leave space in front of the face
    if (who.length === 1 && framing !== 'wide' && framing !== 'extreme') cx += who[0].facing0 * vh * asp * (format === 'short' ? 0.03 : 0.1);
    // a sad or crying body leans forward, so the face is no longer above the feet: move with it, or a tight vertical picture cuts the face
    if (who.length === 1 && framing !== 'wide' && framing !== 'full') cx += who[0].facing0 * (MOODS[who[0].moods.filter(m => m.t <= shot.dur / 2).at(-1)?.mood ?? 'neutral']?.body?.lean ?? 0) * 4 * A[0].head;
  }
  const u = clamp(t / shot.dur), e = u * 0.5 + smooth(u) * 0.5, k = spec.amount ?? 1;
  const mv = spec.move ?? 'drift';
  if (mv === 'push-in') vh *= lerp(1, 1 - 0.13 * k, e); if (mv === 'pull-out') vh *= lerp(1 - 0.13 * k, 1, e);
  if (mv === 'pan-left') cx += lerp(0.12, -0.12, e) * k * vh; if (mv === 'pan-right') cx += lerp(-0.12, 0.12, e) * k * vh;
  if (mv === 'tilt-up') cy += lerp(0.12, -0.12, e) * k * vh; if (mv === 'tilt-down') cy += lerp(-0.12, 0.12, e) * k * vh;
  if (mv === 'drift') { vh *= lerp(1, 0.965, e * k); cx += (hashStr(shot.id) % 2 ? 1 : -1) * lerp(-0.012, 0.012, e) * vh * k; }
  const hh = (spec.handheld ?? 1) * handheldBase * vh / 1080, sd = hashStr(shot.id) % 97;
  cx += fbm(t * 0.45, sd) * 7 * hh; cy += fbm(t * 0.4, sd + 5) * 5 * hh;
  for (const a of shot.actions) if (a.do === 'shake' && t >= a.t) { const d = Math.exp(-(t - a.t) / (a.dur ?? 0.35)) * 22 * (Number(a.value) || 1) * vh / 1080; cx += fbm((t - a.t) * 16, 41) * d; cy += fbm((t - a.t) * 17, 43) * d; }
  vh = Math.min(vh, format === 'short' ? 1500 : 1080); const vw = vh * asp;
  return { cx: clamp(cx, -400 + vw / 2, 2320 - vw / 2), cy: clamp(cy, -240 + vh / 2, 1320 - vh / 2), vh, vw };
}

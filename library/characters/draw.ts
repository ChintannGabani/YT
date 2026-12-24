// Draws a character from its DNA and the current rig. Soft flat shapes, no outlines: the channel's look.
// Character-local space: origin on the floor between the feet, y down, facing +x (the caller mirrors for left).
import type { Ctx } from '../../engine/draw.ts';
import { blob, curve, ellipse, limb, line, linear, spline } from '../../engine/draw.ts';
import type { CharacterDNA } from '../../engine/types.ts';
import { TAU, clamp, css, lerp, mixc, shade } from '../../engine/util.ts';
import type { Body, Colors, HandShape, P, Rig, Skeleton } from './model.ts';
import { solve } from './model.ts';
import { PROPS, propScale } from '../props/index.ts';

interface Outfit { top: string; hem: number; sleeves: 'long' | 'elbow' | 'short' | 'none'; collar: 'shirt' | 'round' | 'band' | 'v' | 'none'; lower: string; placket: boolean; drape: '' | 'pallu' | 'dupatta'; flare: number }

export function outfitOf(dna: CharacterDNA, b: Body): Outfit {
  const s = dna.outfit.style, kid = b.child;
  const o: Outfit = ({
    shirt: { top: 'shirt', hem: 0.16, sleeves: 'long', collar: 'shirt', lower: kid ? 'shorts' : 'pants', placket: true, drape: '', flare: 1 },
    uniform: { top: 'shirt', hem: 0.16, sleeves: 'short', collar: 'shirt', lower: kid ? 'shorts' : 'pants', placket: true, drape: '', flare: 1 },
    tshirt: { top: 'tshirt', hem: 0.14, sleeves: 'short', collar: 'round', lower: kid ? 'shorts' : 'pants', placket: false, drape: '', flare: 1 },
    kurta: { top: 'kurta', hem: 0.78, sleeves: 'long', collar: 'band', lower: 'pajama', placket: true, drape: '', flare: 1.18 },
    kameez: { top: 'kameez', hem: 0.9, sleeves: 'elbow', collar: 'round', lower: 'salwar', placket: false, drape: 'dupatta', flare: 1.22 },
    saree: { top: 'blouse', hem: -1, sleeves: 'short', collar: 'round', lower: 'saree', placket: false, drape: 'pallu', flare: 1 },
    sweater: { top: 'sweater', hem: 0.16, sleeves: 'long', collar: 'v', lower: 'pants', placket: false, drape: '', flare: 1 },
    frock: { top: 'frock', hem: 0.62, sleeves: 'short', collar: 'round', lower: 'none', placket: false, drape: '', flare: 1.55 },
    vest: { top: 'vest', hem: 0.1, sleeves: 'none', collar: 'round', lower: 'pajama', placket: false, drape: '', flare: 1 },
  } as Record<string, Outfit>)[s] ?? { top: 'shirt', hem: 0.16, sleeves: 'long', collar: 'shirt', lower: 'pants', placket: true, drape: '', flare: 1 };
  if (dna.outfit.sleeves) o.sleeves = dna.outfit.sleeves;
  if (dna.outfit.lower) o.lower = dna.outfit.lower;
  if (dna.extras?.includes('no-dupatta')) o.drape = '';
  if (dna.extras?.includes('dupatta') && !o.drape) o.drape = 'dupatta';
  return o;
}

export const OUTFIT_STYLES = ['shirt', 'uniform', 'tshirt', 'kurta', 'kameez', 'saree', 'sweater', 'frock', 'vest'];
export const HAIR_STYLES = ['short', 'side-part', 'spiky', 'curly', 'bald', 'long', 'braid', 'bun', 'ponytail', 'pigtails'];

/** Everything needed to draw one character; cached per character. */
export interface Puppet { dna: CharacterDNA; b: Body; col: Colors; fit: Outfit }

export function drawCharacter(c: Ctx, p: Puppet, r: Rig, t: number, wet: boolean): Skeleton {
  const { b } = p, s = solve(b, r);
  drawBehind(c, p, r, s);
  for (const side of ['far', 'near'] as const) drawLeg(c, p, r, s, side);
  if (p.fit.lower === 'saree') drawSkirt(c, p, r, s);
  if (!r.farArmFront) drawArm(c, p, r, s, 'far', t, wet);
  drawNeck(c, p, s);
  drawTorso(c, p, r, s);
  drawHead(c, p, r, s, t);
  if (r.farArmFront) drawArm(c, p, r, s, 'far', t, wet);
  if (!r.arms.near.hide) { const a = s.shoulder.near, e = s.elbow.near, d = b.armW * 0.42; c.save(); c.globalCompositeOperation = 'source-atop'; limb(c, 'rgba(30,15,25,0.13)', a.x + d, a.y + d * 1.4, b.armW, e.x + d, e.y + d, b.armW * 0.86); c.restore(); }
  drawArm(c, p, r, s, 'near', t, wet);
  return s;
}

// ------------------------------------------------------------------ helpers
const toWorld = (s: Skeleton, lean: number) => (x: number, y: number): [number, number] => [s.hip.x + x * Math.cos(lean) - y * Math.sin(lean), s.hip.y + x * Math.sin(lean) + y * Math.cos(lean)];
const has = (p: Puppet, x: string) => !!p.dna.extras?.includes(x);
function headFrame(c: Ctx, s: Skeleton, r: Rig) { c.translate(s.head.x, s.head.y); c.rotate(s.headRot + r.head.roll); }

// ------------------------------------------------------------------ behind the body: long hair, braid, pallu end, bag
function drawBehind(c: Ctx, p: Puppet, r: Rig, s: Skeleton) {
  const { b, col, dna } = p, rx = b.headRx, ry = b.headRy, u = ry / 85, st = dna.hair.style;
  c.save(); headFrame(c, s, r);
  const back = (x: number, y: number, w: number, h: number) => blob(c, col.hair, x, y, w, h);
  if (st === 'bald') back(-rx * 0.45, -0.02 * ry, rx * 0.62, ry * 0.5);
  else back(-rx * 0.12, -0.32 * ry, rx * 1.1, ry * 0.85);
  if (st === 'long') {
    spline(c, [[-rx * 1.05, -0.5 * ry], [-rx * 1.22, 0.6 * ry], [-rx * 1.18, 1.75 * ry], [-rx * 0.6, 2.35 * ry], [-rx * 0.1, 2.15 * ry], [rx * 0.55, 2.3 * ry], [rx * 1.05, 1.6 * ry], [rx * 1.08, 0.3 * ry], [rx * 0.9, -0.6 * ry]]);
    c.fillStyle = col.hairDk; c.fill();
  }
  if (st === 'braid' || st === 'pigtails') {
    const braid = (x0: number, n: number) => {
      for (let i = 0; i < n; i++) { const y = ry * (0.35 + i * 0.33), x = x0 + Math.sin(i * 0.8 + r.sway) * 3 * u; blob(c, i % 2 ? col.hair : col.hairDk, x, y, rx * 0.2 * (1 - i * 0.03), ry * 0.2, i % 2 ? 0.4 : -0.4); }
      blob(c, col.second, x0, ry * (0.35 + n * 0.33), rx * 0.16, ry * 0.08);
    };
    if (st === 'braid') braid(-rx * 0.72, 8); else { braid(-rx * 0.95, 5); braid(rx * 0.8, 5); }
  }
  if (st === 'bun') {
    blob(c, col.hairDk, -rx * 0.92, -0.42 * ry, rx * 0.4, ry * 0.36);
    if (has(p, 'gajra')) for (let i = 0; i < 9; i++) { const a = -1.2 + i * 0.32; blob(c, '#fbf7ee', -rx * 0.92 + Math.cos(a) * rx * 0.44, -0.42 * ry + Math.sin(a) * ry * 0.38, 4.5 * u); }
  }
  if (st === 'ponytail') { const sw = r.sway * 6 * u; spline(c, [[-rx * 0.9, -0.55 * ry], [-rx * 1.35 + sw, 0.2 * ry], [-rx * 1.3 + sw, 1.25 * ry], [-rx * 1.05 + sw, 1.35 * ry], [-rx * 0.95, 0.3 * ry], [-rx * 0.7, -0.4 * ry]]); c.fillStyle = col.hairDk; c.fill(); }
  c.restore();
  const T = b.torso, sh = b.shW, w = toWorld(s, r.lean), st2 = s.turnShift;
  if (p.fit.drape === 'pallu' || p.fit.drape === 'dupatta') {
    const color = p.fit.drape === 'pallu' ? col.mainDk : col.secondDk;
    spline(c, [w(st2 + sh * 0.7, -T), w(st2 + sh * 1.05, -T * 0.9), w(st2 + sh * 1.12 + r.sway * 8, -T * 0.25), w(st2 + sh * 1.0 + r.sway * 10, T * 0.25), w(st2 + sh * 0.55, T * 0.2), w(st2 + sh * 0.45, -T * 0.7)]);
    c.fillStyle = color; c.fill();
  }
  if (has(p, 'bag')) {
    const [bx, by] = w(st2 - sh * 1.02, -T * 0.55);
    c.fillStyle = '#c0443b'; c.beginPath(); c.roundRect(bx - 34 * u, by - 46 * u, 62 * u, 98 * u, 16 * u); c.fill();
    c.fillStyle = '#9a332c'; c.beginPath(); c.roundRect(bx - 30 * u, by + 10 * u, 54 * u, 34 * u, 9 * u); c.fill();
  }
}

// ------------------------------------------------------------------ legs and feet
function drawLeg(c: Ctx, p: Puppet, r: Rig, s: Skeleton, side: 'near' | 'far') {
  const { b, col, fit, dna } = p, dk = side === 'far' ? 0.84 : 1, hj = s.hipJ[side], kn = s.knee[side], an = s.ankle[side];
  const skin = css(shade(col.skin, dk)), pants = css(shade(col.pants, dk)), u = b.headRy / 85;
  const lw = b.legW, kw = b.kneeW, aw = b.ankleW;
  const seg = (color: string, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number) => limb(c, color, x1, y1, r1, x2, y2, r2);
  const at = (a: P, q: P, k: number): P => ({ x: lerp(a.x, q.x, k), y: lerp(a.y, q.y, k) });
  const lower = fit.lower;
  if (lower === 'pants' || lower === 'pajama' || lower === 'salwar') {
    const wide = lower === 'salwar' ? 1.32 : lower === 'pajama' ? 1.14 : 1;
    const color = lower === 'pajama' && !dna.outfit.pants ? css(shade('#ece6da', dk)) : pants;
    seg(color, hj.x, hj.y, lw * wide, kn.x, kn.y, kw * wide * 1.05);
    const cuff = at(kn, an, lower === 'salwar' ? 0.9 : 0.97);
    seg(color, kn.x, kn.y, kw * wide * 1.05, cuff.x, cuff.y, aw * (lower === 'salwar' ? 1.05 : lower === 'pajama' ? 1.45 : 1.3));
    seg(skin, cuff.x, cuff.y, aw * 0.9, an.x, an.y, aw * 0.85);
    if (lower === 'salwar') line(c, css(shade(color === pants ? col.pants : '#ece6da', dk * 0.8)), 4 * u, [cuff.x - aw, cuff.y, cuff.x + aw, cuff.y]);
    curve(c, 'rgba(0,0,0,0.1)', 3 * u, kn.x - kw * 0.6, kn.y - 4, kn.x, kn.y + 6, kn.x + kw * 0.7, kn.y - 2);
  } else if (lower === 'shorts' || lower === 'dhoti') {
    seg(skin, hj.x, hj.y, lw * 0.92, kn.x, kn.y, kw * 0.92); seg(skin, kn.x, kn.y, kw * 0.92, an.x, an.y, aw);
    const end = lower === 'dhoti' ? at(kn, an, 0.55) : at(hj, kn, 0.82), color = lower === 'dhoti' ? css(shade('#f1ede2', dk)) : pants;
    seg(color, hj.x, hj.y, lw * 1.2, lower === 'dhoti' ? kn.x : end.x, lower === 'dhoti' ? kn.y : end.y, kw * 1.35);
    if (lower === 'dhoti') seg(color, kn.x, kn.y, kw * 1.35, end.x, end.y, kw * 1.25);
  } else {
    seg(skin, hj.x, hj.y, lw * 0.9, kn.x, kn.y, kw * 0.9); seg(skin, kn.x, kn.y, kw * 0.9, an.x, an.y, aw);
  }
  drawFoot(c, p, an, clamp(-(r.legs[side].a + r.legs[side].b) * 0.45, -0.5, 0.5) * (r.sit > 0.5 ? 0 : 1), dk);
}

function drawFoot(c: Ctx, p: Puppet, an: P, ang: number, dk: number) {
  const { b, col, dna } = p, L = b.footL, H = b.footH, kind = dna.feet ?? 'chappal';
  c.save(); c.translate(an.x, an.y); c.rotate(ang);
  const foot = () => spline(c, [[-L * 0.32, -H * 0.6], [L * 0.2, -H * 0.95], [L * 0.85, -H * 0.2], [L * 0.92, H * 0.55], [L * 0.2, H * 0.75], [-L * 0.32, H * 0.6]]);
  if (kind === 'shoes') {
    spline(c, [[-L * 0.36, -H * 0.9], [L * 0.25, -H * 1.25], [L * 0.95, -H * 0.15], [L * 0.98, H * 0.7], [L * 0.2, H * 0.85], [-L * 0.38, H * 0.75]]);
    c.fillStyle = css(shade(col.shoe, dk)); c.fill();
    line(c, css(shade(col.shoe, dk * 1.5)), 2.5, [-L * 0.36, H * 0.62, L * 0.95, H * 0.62]);
  } else {
    if (kind === 'chappal') { c.fillStyle = css(shade(col.shoe, dk)); c.beginPath(); c.roundRect(-L * 0.42, H * 0.45, L * 1.42, H * 0.45, H * 0.2); c.fill(); }
    foot(); c.fillStyle = css(shade(col.skin, dk)); c.fill();
    if (kind === 'chappal') line(c, css(shade(col.shoe, dk * 0.85)), H * 0.42, [L * 0.25, -H * 0.85, L * 0.42, H * 0.35]);
  }
  c.restore();
}

// ------------------------------------------------------------------ saree skirt (hangs from the waist to the feet)
function drawSkirt(c: Ctx, p: Puppet, r: Rig, s: Skeleton) {
  const { b, col } = p, T = b.torso, st = s.turnShift, w = toWorld(s, r.lean), u = b.headRy / 85;
  const xs = [s.ankle.near.x, s.ankle.far.x], hemY = Math.max(s.ankle.near.y, s.ankle.far.y) + b.footH * 0.3;
  const left = Math.min(...xs) - b.footL * 0.55, right = Math.max(...xs) + b.footL * 0.95, sw = r.sway * 10 * u;
  const kl = Math.min(s.knee.near.x, s.knee.far.x) - b.kneeW * 1.35, kr = Math.max(s.knee.near.x, s.knee.far.x) + b.kneeW * 1.35, ky = (s.hip.y + hemY) / 2 + (r.sit > 0.3 ? 20 : 0) * u;
  const pts: [number, number][] = [w(st * 0.7 - b.waistW * 1.05, -T * 0.22), w(st * 0.5 - b.hipW * 1.12, T * 0.02), [Math.min(left + 6 * u, kl) + sw, ky], [left + sw, hemY], [(left + right) / 2 + sw, hemY + 4 * u], [right + sw, hemY], [Math.max(right - 6 * u, kr) + sw, ky], w(st * 0.5 + b.hipW * 1.15 + b.belly * 0.5, T * 0.02), w(st * 0.7 + b.waistW * 1.05 + b.belly, -T * 0.22)];
  spline(c, pts); c.fillStyle = linear(c, left, 0, right, 0, [[0, col.mainLt], [0.5, col.main], [1, col.mainDk]]); c.fill();
  c.save(); spline(c, pts); c.clip();
  const [tx, ty] = w(st * 0.55 + b.hipW * 0.2, -T * 0.1);
  for (let i = -3; i <= 3; i++) curve(c, 'rgba(0,0,0,0.12)', 3 * u, tx + i * 6 * u, ty, tx + i * 9 * u + sw * 0.5, (ty + hemY) / 2, tx + i * 14 * u + sw, hemY);
  c.fillStyle = col.second; c.fillRect(left - 40, hemY - 16 * u, right - left + 80, 14 * u);
  c.restore();
}

// ------------------------------------------------------------------ neck and torso
function drawNeck(c: Ctx, p: Puppet, s: Skeleton) {
  const { b, col } = p;
  limb(c, col.skin, s.shoulderC.x, s.shoulderC.y + b.neckW * 0.4, b.neckW, s.neckTop.x, s.neckTop.y - b.neckW * 0.5, b.neckW * 0.95);
}

function drawTorso(c: Ctx, p: Puppet, r: Rig, s: Skeleton) {
  const { b, col, fit, dna } = p, u = b.headRy / 85, T = b.torso + r.shrug * b.torso * 0.07 + r.breath * b.torso * 0.012;
  const st = s.turnShift, sq = 1 - 0.22 * r.turn, sh = b.shW * sq, wa = b.waistW * sq, hp = b.hipW * sq * 1.04, aw = b.armW, nw = b.neckW;
  const blouse = fit.top === 'blouse', hemY = blouse ? -T * 0.36 : fit.hem * b.thigh, fl = fit.flare, sw = r.sway * 9 * u * clamp(fit.hem);
  const belly = b.belly * (1 - 0.3 * r.turn);
  c.save(); c.translate(s.hip.x, s.hip.y); c.rotate(r.lean);
  const shape = (hy: number): [number, number][] => [
    [st - nw * 1.2, -T - aw * 0.12], [st - sh * 0.55, -T - aw * 0.24], [st - sh - aw * 0.32, -T + aw * 0.8], [st * 0.9 - sh * 0.96, -T * 0.7],
    [st * 0.75 - wa, -T * 0.4], [st * 0.55 - hp, Math.min(hy - 2, -T * 0.06)], [st * 0.4 - hp * fl + sw, hy], [st * 0.4 + sw, hy + 4 * u], [st * 0.4 + hp * fl + belly * 0.4 + sw, hy],
    [st * 0.55 + hp + belly * 0.6, Math.min(hy - 2, -T * 0.06)], [st * 0.75 + wa + belly, -T * 0.4], [st * 0.9 + sh * 0.92, -T * 0.7], [st + sh * 0.92 + aw * 0.28, -T + aw * 0.8], [st + sh * 0.5, -T - aw * 0.24], [st + nw * 1.2, -T - aw * 0.12],
  ];
  if (blouse) { spline(c, shape(-T * 0.12)); c.fillStyle = col.skin; c.fill(); }
  const pts = shape(hemY);
  spline(c, pts);
  c.fillStyle = blouse ? linear(c, st - sh, 0, st + sh, 0, [[0, col.second], [1, col.secondDk]]) : linear(c, st - sh, 0, st + sh, 0, [[0, col.mainLt], [0.45, col.main], [1, col.mainDk]]); c.fill();
  c.save(); spline(c, pts); c.clip();
  const pat = dna.outfit.pattern ?? 'plain', pc = css(mixc(col.main, col.second, 0.7), 0.55);
  if (pat === 'stripes' || pat === 'checks') for (let x = -sh * 1.6; x < sh * 1.6; x += 15 * u) line(c, pc, 4 * u, [st + x, -T - 30, st + x + 6, hemY + 30]);
  if (pat === 'checks') for (let y = -T - 20; y < hemY + 30; y += 15 * u) line(c, pc, 4 * u, [st - sh * 1.6, y, st + sh * 1.6, y]);
  if (pat === 'dots') for (let y = -T; y < hemY + 20; y += 18 * u) for (let x = -sh * 1.6; x < sh * 1.6; x += 18 * u) blob(c, pc, st + x + ((y / (18 * u)) % 2 ? 9 * u : 0), y, 3.2 * u);
  // folds where the cloth bends
  curve(c, 'rgba(0,0,0,0.1)', 4 * u, st - sh * 0.82, -T * 0.66, st - sh * 0.6, -T * 0.52, st - wa * 0.75, -T * 0.4);
  curve(c, 'rgba(0,0,0,0.1)', 4 * u, st + sh * 0.7, -T * 0.66, st + sh * 0.55, -T * 0.52, st + wa * 0.7, -T * 0.42);
  if (fit.hem > 0.4) { line(c, 'rgba(0,0,0,0.16)', 3 * u, [st * 0.45 - hp * 0.98, T * 0.0, st * 0.4 - hp * fl * 0.98 + sw, hemY]); line(c, 'rgba(0,0,0,0.16)', 3 * u, [st * 0.45 + hp * 0.98 + belly * 0.4, T * 0.0, st * 0.4 + hp * fl * 0.98 + sw, hemY]); }
  if (fit.top === 'frock') { c.fillStyle = col.second; c.fillRect(st - sh * 2, -T * 0.42, sh * 4, 8 * u); }
  c.restore();
  // collar and buttons
  const cx = st * 1.05;
  if (fit.collar === 'shirt') {
    for (const k of [-1, 1]) { c.fillStyle = k < 0 ? col.mainLt : col.main; c.beginPath(); c.moveTo(cx + k * nw * 1.1, -T - aw * 0.15); c.lineTo(cx + k * nw * 0.15, -T + T * 0.14); c.lineTo(cx + k * nw * 1.45, -T + T * 0.08); c.closePath(); c.fill(); }
  } else if (fit.collar === 'band') {
    curve(c, col.mainDk, 9 * u, cx - nw * 1.05, -T - aw * 0.1, cx, -T + 6 * u, cx + nw * 1.05, -T - aw * 0.1);
  } else if (fit.collar === 'v') {
    c.fillStyle = col.second; c.beginPath(); c.moveTo(cx - nw * 1.05, -T - aw * 0.1); c.lineTo(cx, -T + T * 0.28); c.lineTo(cx + nw * 1.05, -T - aw * 0.1); c.closePath(); c.fill();
    line(c, col.mainDk, 7 * u, [cx - nw * 1.2, -T - aw * 0.1, cx, -T + T * 0.3, cx + nw * 1.2, -T - aw * 0.1]);
  } else if (fit.collar === 'round') {
    curve(c, 'rgba(0,0,0,0.18)', 4 * u, cx - nw * 1.1, -T - aw * 0.08, cx, -T + 10 * u, cx + nw * 1.1, -T - aw * 0.08);
  }
  if (fit.placket) {
    const len = fit.top === 'kurta' ? T * 0.42 : T + Math.min(hemY, 0) * 0 - T * 0.05;
    line(c, 'rgba(0,0,0,0.13)', 3 * u, [cx + 4 * u, -T + 6 * u, cx + 4 * u, -T + len]);
    for (let i = 0; i < (fit.top === 'kurta' ? 3 : 5); i++) blob(c, fit.top === 'kurta' ? col.second : col.mainLt, cx + 9 * u, -T + 20 * u + i * (fit.top === 'kurta' ? 22 : 30) * u, 3.4 * u);
  }
  if (fit.lower === 'pants' && fit.hem < 0.2 && fit.top !== 'tshirt' && fit.top !== 'sweater') { c.fillStyle = 'rgba(40,30,25,0.55)'; c.fillRect(st * 0.45 - hp, hemY - 9 * u, hp * 2 + belly * 0.5, 7 * u); }
  c.restore();
  // drapes and straps over the chest
  const w = toWorld(s, r.lean);
  if (fit.drape === 'pallu') {
    const edge = [w(st * 0.6 - wa * 1.12, -T * 0.1), w(st * 0.7 - wa * 0.95, -T * 0.34), w(st - sh * 0.2, -T * 0.66), w(st + nw * 0.7, -T - aw * 0.26)] as [number, number][];
    spline(c, [...edge, w(st + sh * 0.62, -T - aw * 0.3), w(st + sh * 1.0 + aw * 0.1, -T + aw * 0.7), w(st + sh * 0.86, -T * 0.68), w(st * 0.75 + wa * 1.0 + belly, -T * 0.38), w(st * 0.55 + hp * 1.05 + belly * 0.6, -T * 0.02), w(st * 0.5, T * 0.03)], true, 0.13);
    c.fillStyle = linear(c, s.hip.x - sh, 0, s.hip.x + sh, 0, [[0, col.mainLt], [0.5, col.main], [1, col.mainDk]]); c.fill();
    for (const k of [0.35, 0.65]) { const [x0, y0] = w(st + nw + sh * 0.5 * k, -T), [xm, ym] = w(st + sh * (0.1 + k * 0.4), -T * 0.55), [x1, y1] = w(st * 0.6 - wa * 0.6 + wa * k * 1.1, -T * 0.1); curve(c, 'rgba(0,0,0,0.11)', 3.4 * u, x0, y0, xm, ym, x1, y1); }
    spline(c, edge, false, 0.13); c.strokeStyle = col.second; c.lineWidth = 8 * u; c.lineCap = 'round'; c.stroke();
  } else if (fit.drape === 'dupatta') {
    spline(c, [w(st - sh * 0.92, -T + aw * 0.2), w(st - sh * 0.3, -T * 0.55), w(st + sh * 0.35, -T * 0.52), w(st + sh * 0.9, -T + aw * 0.2)], false);
    c.strokeStyle = col.second; c.lineWidth = 22 * u; c.lineCap = 'round'; c.stroke();
  }
  if (has(p, 'shawl')) {
    const sc = dna.outfit.second ?? '#8a6d55';
    spline(c, [w(st - sh - aw * 1.1, -T + aw * 0.4), w(st - nw, -T - aw * 0.6), w(st + nw, -T - aw * 0.6), w(st + sh + aw * 1.05, -T + aw * 0.4), w(st + sh * 1.1, -T * 0.5), w(st, -T * 0.42), w(st - sh * 1.15, -T * 0.5)]);
    c.fillStyle = css(sc); c.fill();
    spline(c, [w(st + sh * 1.1, -T * 0.5), w(st, -T * 0.42), w(st - sh * 1.15, -T * 0.5)], false); c.strokeStyle = css(shade(sc, 0.7)); c.lineWidth = 5 * u; c.stroke();
  }
  if (has(p, 'bag')) for (const k of [-0.62, 0.42]) { const [x0, y0] = w(st + sh * k, -T - aw * 0.1), [x1, y1] = w(st + sh * k * 1.1, -T * 0.42); line(c, '#8d2f28', 9 * u, [x0, y0, x1, y1]); }
}

// ------------------------------------------------------------------ arms, hands and held props
function drawArm(c: Ctx, p: Puppet, r: Rig, s: Skeleton, side: 'near' | 'far', t: number, wet: boolean) {
  const { b, col, fit } = p, L = r.arms[side];
  const behind = side === 'far' && !r.farArmFront, dk = behind ? 0.84 : side === 'far' ? 0.94 : 1, u = b.headRy / 85;
  const sh = s.shoulder[side], el = s.elbow[side], hd = s.hand[side], fa = s.handAng[side];
  const skin = css(shade(col.skin, dk)), cloth = css(shade(fit.top === 'blouse' ? col.second : col.main, dk));
  const aw = b.armW, ew = aw * 0.86, ww = b.wristW;
  const prop = r.props[side], def = prop ? PROPS[prop] : undefined;
  const pc = { hx: hd.x + Math.sin(fa) * b.handR * 0.8, hy: hd.y + Math.cos(fa) * b.handR * 0.8, ang: fa, u: propScale(b.headRy), t, wet };
  if (L.hide) { if (def) def.draw(c, pc); return; }
  const along = (a: P, q: P, k: number): P => ({ x: lerp(a.x, q.x, k), y: lerp(a.y, q.y, k) });
  if (fit.sleeves !== 'long') { limb(c, skin, sh.x, sh.y, aw * 0.9, el.x, el.y, ew * 0.88); limb(c, skin, el.x, el.y, ew * 0.88, hd.x, hd.y, ww); }
  if (fit.sleeves === 'long') { limb(c, cloth, sh.x, sh.y, aw, el.x, el.y, ew); const cuff = along(el, hd, 0.9); limb(c, cloth, el.x, el.y, ew, cuff.x, cuff.y, ww * 1.15); limb(c, skin, cuff.x, cuff.y, ww * 0.9, hd.x, hd.y, ww * 0.85); line(c, css(shade(col.main, dk * 0.78)), 3 * u, [cuff.x - Math.cos(fa) * ww * 1.1, cuff.y + Math.sin(fa) * ww * 1.1, cuff.x + Math.cos(fa) * ww * 1.1, cuff.y - Math.sin(fa) * ww * 1.1]); }
  else if (fit.sleeves === 'elbow') { limb(c, cloth, sh.x, sh.y, aw * 1.04, el.x, el.y, ew * 1.08); const e2 = along(el, hd, 0.22); limb(c, cloth, el.x, el.y, ew * 1.08, e2.x, e2.y, ew * 1.04); }
  else if (fit.sleeves === 'short') { const e2 = along(sh, el, 0.52); limb(c, cloth, sh.x, sh.y, aw * 1.08, e2.x, e2.y, aw * 1.0); }
  if (def?.behindHand) def.draw(c, pc);
  drawHand(c, hd, fa, L.hand ?? 'relaxed', skin, css(shade(col.skin, dk * 0.8)), b.handR);
  if (def && !def.behindHand) def.draw(c, pc);
}

function drawHand(c: Ctx, h: P, ang: number, shape: HandShape, skin: string, dark: string, R: number) {
  c.save(); c.translate(h.x, h.y);
  if (shape === 'pray') { blob(c, skin, R * 0.1, -R * 0.85, R * 0.55, R * 1.3); line(c, dark, R * 0.12, [R * 0.1, -R * 1.9, R * 0.1, R * 0.2]); c.restore(); return; }
  c.rotate(-ang);
  if (shape === 'fist' || shape === 'hold') {
    blob(c, skin, 0, R * 0.72, R * 0.9, R * 0.86);
    for (let i = -1; i <= 1; i++) curve(c, dark, R * 0.1, i * R * 0.32 - R * 0.12, R * 1.2, i * R * 0.32, R * 1.38, i * R * 0.32 + R * 0.12, R * 1.2);
    blob(c, skin, R * 0.6, R * 0.45, R * 0.32, R * 0.5, -0.4);
  } else if (shape === 'point') {
    blob(c, skin, 0, R * 0.72, R * 0.85, R * 0.82);
    limb(c, skin, R * 0.25, R * 1.0, R * 0.24, R * 0.32, R * 2.25, R * 0.2);
    blob(c, skin, R * 0.62, R * 0.45, R * 0.3, R * 0.48, -0.4);
  } else if (shape === 'open') {
    blob(c, skin, 0, R * 0.82, R * 0.8, R * 1.04);
    for (let i = 0; i < 4; i++) { const a = -0.28 + i * 0.19; limb(c, skin, Math.sin(a) * R * 0.5, R * 1.3, R * 0.2, Math.sin(a) * R * 1.0, R * 2.0 - Math.abs(i - 1.5) * R * 0.2, R * 0.17); }
    limb(c, skin, R * 0.55, R * 0.5, R * 0.26, R * 1.05, R * 1.0, R * 0.2);
  } else {
    blob(c, skin, 0, R * 0.78, R * 0.78, R * 1.0);
    blob(c, skin, R * 0.58, R * 0.5, R * 0.28, R * 0.5, -0.5);
    curve(c, dark, R * 0.1, -R * 0.3, R * 1.3, 0, R * 1.5, R * 0.3, R * 1.35);
  }
  c.restore();
}

// ------------------------------------------------------------------ head
function facePath(c: Ctx, rx: number, ry: number, fx: number) {
  const j = fx * 0.4;
  c.beginPath(); c.moveTo(-rx, -0.1 * ry);
  c.bezierCurveTo(-rx, -0.8 * ry, -0.56 * rx, -1.03 * ry, 0, -1.03 * ry);
  c.bezierCurveTo(0.56 * rx, -1.03 * ry, rx, -0.8 * ry, rx, -0.1 * ry);
  c.bezierCurveTo(rx, 0.52 * ry, 0.58 * rx + j, 0.95 * ry, j, 0.95 * ry);
  c.bezierCurveTo(-0.58 * rx + j, 0.95 * ry, -rx, 0.52 * ry, -rx, -0.1 * ry);
  c.closePath();
}

function drawHead(c: Ctx, p: Puppet, r: Rig, s: Skeleton, t: number) {
  const { b, col, dna } = p, rx = b.headRx, ry = b.headRy, u = ry / 85, F = r.face;
  const tn = clamp(r.head.turn, 0, 1), fx = tn * rx * 0.26, kid = b.child ? 1.12 : 1, elder = b.elder || has(p, 'wrinkles');
  c.save(); headFrame(c, s, r);
  // chin shadow on the neck
  blob(c, 'rgba(60,30,20,0.22)', fx * 0.3, ry * 0.92, rx * 0.42, ry * 0.16);
  // ears
  blob(c, col.skinDk, -rx * 0.97 + fx * 0.25, ry * 0.05, rx * 0.17, ry * 0.24); blob(c, col.blush, -rx * 0.98 + fx * 0.25, ry * 0.06, rx * 0.08, ry * 0.13);
  if (tn < 0.4) { blob(c, col.skinDk, rx * 0.97 + fx * 0.2, ry * 0.05, rx * 0.17 * (1 - tn * 2), ry * 0.24); }
  // face
  facePath(c, rx, ry, fx); c.fillStyle = col.skin; c.fill();
  c.save(); facePath(c, rx, ry, fx); c.clip();
  c.fillStyle = linear(c, rx * 0.05, 0, rx, 0, [[0, 'rgba(70,35,25,0)'], [1, `rgba(70,35,25,${0.12 + 0.26 * tn})`]]); c.fillRect(-rx, -ry * 1.1, rx * 2, ry * 2.2);
  c.fillStyle = linear(c, 0, ry * 0.3, 0, ry, [[0, 'rgba(70,35,25,0)'], [1, 'rgba(70,35,25,0.1)']]); c.fillRect(-rx, -ry, rx * 2, ry * 2);
  if (dna.facialHair === 'stubble') { c.fillStyle = linear(c, 0, ry * 0.15, 0, ry * 0.7, [[0, 'rgba(40,30,30,0)'], [1, 'rgba(40,30,30,0.2)']]); c.fillRect(-rx, ry * 0.1, rx * 2, ry); }
  c.restore();
  // cheeks
  c.save(); c.globalAlpha = 0.18 + 0.3 * F.cheek; blob(c, col.blush, -rx * 0.52 + fx * 0.75, ry * 0.3, rx * 0.2, ry * 0.12); blob(c, col.blush, rx * 0.56 + fx * 0.6, ry * 0.3, rx * 0.18 * (1 - tn * 0.4), ry * 0.12); c.restore();
  if (elder) {
    const wl = 'rgba(90,50,40,0.32)';
    curve(c, wl, 2.6 * u, -rx * 0.42 + fx, -ry * 0.62, fx, -ry * 0.68, rx * 0.42 + fx, -ry * 0.62);
    curve(c, wl, 2.6 * u, -rx * 0.3 + fx, -ry * 0.52, fx, -ry * 0.57, rx * 0.3 + fx, -ry * 0.52);
    curve(c, wl, 2.6 * u, -rx * 0.28 + fx * 1.3, ry * 0.3, -rx * 0.34 + fx * 1.3, ry * 0.45, -rx * 0.3 + fx * 1.3, ry * 0.58);
    curve(c, wl, 2.6 * u, rx * 0.3 + fx * 1.3, ry * 0.3, rx * 0.36 + fx * 1.3, ry * 0.45, rx * 0.32 + fx * 1.3, ry * 0.58);
  }
  // eyes
  const ey = -0.05 * ry, lash = dna.age === 'elder' ? '#3d2f2a' : css(shade(dna.hair.color, 0.6));
  const eyeX = (sd: number) => sd * rx * 0.37 * (sd > 0 ? 1 - 0.3 * tn : 1 - 0.05 * tn) + fx;
  for (const sd of [-1, 1]) {
    const far = sd > 0, k = far ? 1 - 0.32 * tn : 1 - 0.06 * tn, ex = eyeX(sd);
    const erx = rx * 0.185 * kid * k, ery = ry * 0.205 * kid * F.eyeOpen, lid = clamp(F.lid);
    if (elder) curve(c, 'rgba(90,50,40,0.28)', 2.4 * u, ex - erx * 0.9, ey + ery * 1.15, ex, ey + ery * 1.45, ex + erx * 0.9, ey + ery * 1.15);
    if (lid > 0.9) { curve(c, lash, 4.4 * u, ex - erx * 1.05, ey + ery * 0.05, ex, ey + ery * 0.62, ex + erx * 1.05, ey + ery * 0.05); continue; }
    const lidC = css(mixc(dna.skin, shade(dna.skin, 0.82), 0.45));
    c.save(); ellipse(c, ex, ey, erx, ery); c.fillStyle = lid > 0.1 ? lidC : '#fbf7ef'; c.fill(); c.clip(); c.fillStyle = '#fbf7ef'; c.fillRect(ex - erx * 1.5, ey - ery + ery * 2 * lid - 1, erx * 3, ery * 2 + 2);
    const ir = erx * 0.66, px = ex + F.lookX * erx * 0.44, py = ey + F.lookY * ery * 0.36;
    blob(c, col.eye, px, py, ir, ir * 1.04); blob(c, '#140c09', px, py, ir * 0.5 * F.pupil, ir * 0.52 * F.pupil); blob(c, 'rgba(255,255,255,0.95)', px + ir * 0.34, py - ir * 0.4, ir * 0.25);
    if (lid > 0.02) { c.fillStyle = lidC; c.fillRect(ex - erx * 1.5, ey - ery - 2, erx * 3, 2 + ery * 2 * lid); }
    if (F.squint > 0.02) blob(c, col.skin, ex, ey + ery * (2.15 - F.squint * 0.95), erx * 1.7, ery * 1.15);
    c.restore();
    const ly = ey - ery + ery * 2 * lid, hw = erx * Math.sqrt(Math.max(0, 1 - Math.pow((ly - ey) / ery, 2)));
    if (lid > 0.1) line(c, lash, 3.8 * u, [ex - hw * 1.05, ly, ex + hw * 1.05, ly]);
    else curve(c, lash, 3.6 * u, ex - erx * 1.05, ey - ery * 0.15, ex, ey - ery * 1.22, ex + erx * 1.05, ey - ery * 0.2);
    if (b.fem) line(c, lash, 3 * u, [ex + sd * erx * 0.95, ey - ery * 0.4, ex + sd * erx * 1.3, ey - ery * 0.62]);
    if (F.tear > 0.05 && !far) for (let i = 0; i < 2; i++) { const ph = (t * 0.5 + i * 0.5) % 1; blob(c, `rgba(200,225,255,${0.85 * F.tear * (1 - ph)})`, ex - erx * 0.2, ey + ery + ph * ry * 0.45, 3.6 * u, 5.2 * u); }
  }
  // nose
  const nx = fx * 1.55;
  curve(c, 'rgba(110,60,45,0.25)', 2.6 * u, nx + rx * 0.06, -ry * 0.05, nx + rx * 0.13 + fx * 0.15, ry * 0.12, nx + rx * 0.03, ry * 0.2);
  blob(c, col.skinDk, nx, ry * 0.2, rx * 0.12, ry * 0.08); blob(c, 'rgba(255,240,225,0.45)', nx - 3 * u, ry * 0.17, rx * 0.05, ry * 0.03);
  // mouth
  const mx = fx * 1.38, my = ry * 0.5, open = clamp(F.mouthOpen, 0, 1.2), sm = clamp(F.smile, -1, 1), rnd0 = clamp(F.mouthRound);
  const mw = rx * (0.15 + 0.12 * F.mouthW - 0.07 * rnd0 + 0.06 * Math.max(sm, 0)) * (1 - 0.14 * tn);
  if (open < 0.06 && sm < 0.55) {
    curve(c, col.lip, 4.6 * u, mx - mw, my - sm * 6 * u, mx, my + sm * 12 * u + 2 * u, mx + mw, my - sm * 6 * u);
  } else {
    const h = ry * (0.03 + 0.2 * open) * (1 + 0.35 * rnd0) + (sm > 0.55 && open < 0.06 ? ry * 0.1 * sm : 0);
    const top = my - sm * 5 * u;
    c.save(); c.beginPath(); c.moveTo(mx - mw, top); c.quadraticCurveTo(mx, my - h * 0.45 - sm * 3 * u, mx + mw, top); c.quadraticCurveTo(mx, my + h * 1.5 + sm * 4 * u, mx - mw, top); c.closePath();
    c.fillStyle = col.mouth; c.fill(); c.clip();
    if (rnd0 < 0.6 && (open > 0.22 || sm > 0.55)) { c.fillStyle = '#f7f2ea'; c.fillRect(mx - mw, my - h * 0.6 - 10 * u, mw * 2, h * 0.3 + 10 * u); }
    blob(c, '#c4555a', mx, my + h * 1.05, mw * 0.7, h * 0.55);
    c.restore();
  }
  // facial hair
  if (dna.facialHair === 'mustache' || dna.facialHair === 'beard') {
    const hx = mx, hy = my - ry * 0.1, w = rx * 0.38;
    c.fillStyle = col.hair; c.beginPath(); c.moveTo(hx, hy - 6 * u);
    c.bezierCurveTo(hx + w * 0.6, hy - 12 * u, hx + w, hy - 2 * u, hx + w * 1.05, hy + 10 * u); c.bezierCurveTo(hx + w * 0.6, hy + 4 * u, hx + w * 0.3, hy + 4 * u, hx, hy + 2 * u);
    c.bezierCurveTo(hx - w * 0.3, hy + 4 * u, hx - w * 0.6, hy + 4 * u, hx - w * 1.05, hy + 10 * u); c.bezierCurveTo(hx - w, hy - 2 * u, hx - w * 0.6, hy - 12 * u, hx, hy - 6 * u); c.fill();
  }
  if (dna.facialHair === 'beard') {
    c.fillStyle = col.hair; c.beginPath(); c.moveTo(-rx * 0.98, -0.05 * ry);
    c.bezierCurveTo(-rx * 1.0, 0.75 * ry, -rx * 0.45 + fx * 0.4, 1.2 * ry, fx * 0.45, 1.22 * ry); c.bezierCurveTo(rx * 0.45 + fx * 0.4, 1.2 * ry, rx * 1.0, 0.75 * ry, rx * 0.98, -0.05 * ry);
    c.bezierCurveTo(rx * 0.85, 0.35 * ry, rx * 0.5, 0.42 * ry, mx + rx * 0.3, my + ry * 0.05); c.quadraticCurveTo(mx, my + ry * 0.22 + open * ry * 0.2, mx - rx * 0.3, my + ry * 0.05);
    c.bezierCurveTo(-rx * 0.5, 0.42 * ry, -rx * 0.85, 0.35 * ry, -rx * 0.98, -0.05 * ry); c.fill();
    for (let i = -2; i <= 2; i++) curve(c, col.hairHi, 2.4 * u, i * rx * 0.2 + fx * 0.4, ry * 0.75, i * rx * 0.22 + fx * 0.45, ry * 0.95, i * rx * 0.14 + fx * 0.45, ry * 1.1);
  }
  drawHairFront(c, p, rx, ry, fx, u);
  // brows (over the hair, so expressions always read)
  for (const sd of [-1, 1]) {
    const far = sd > 0, ex = eyeX(sd), erx = rx * 0.185 * kid * (far ? 1 - 0.32 * tn : 1), ery = ry * 0.205 * kid;
    const by = ey - ery * 1.3 - ry * 0.12 + F.browY * 0.8 * u - (F.eyeOpen - 1) * ry * 0.16;
    const inner = ex - sd * erx * 0.95, outer = ex + sd * erx * 1.05, iy = by - F.browTilt * ry * 0.075, oy = by + F.browTilt * ry * 0.03 + 2 * u;
    curve(c, dna.age === 'elder' ? col.hair : col.hairDk, (b.fem ? 5.5 : 7.5) * u, outer, oy, ex, by - ry * 0.035, inner, iy);
  }
  // accessories
  if (has(p, 'bindi')) blob(c, '#c8213a', fx * 1.1, -ry * 0.4, 4.6 * u);
  if (has(p, 'tilak')) line(c, '#e0562b', 5 * u, [fx * 1.1, -ry * 0.62, fx * 1.1, -ry * 0.36]);
  if (has(p, 'nose-ring')) { c.strokeStyle = '#e9b949'; c.lineWidth = 2.4 * u; c.beginPath(); c.arc(nx - rx * 0.1, ry * 0.27, 6 * u, 0, TAU); c.stroke(); }
  if (has(p, 'earrings')) { blob(c, '#e9b949', -rx * 0.97 + fx * 0.25, ry * 0.32, 5 * u, 7 * u); blob(c, '#f6d36b', -rx * 0.97 + fx * 0.25, ry * 0.44, 4 * u); }
  if (has(p, 'glasses')) {
    c.strokeStyle = '#3a2f2a'; c.lineWidth = 3.4 * u;
    for (const sd of [-1, 1]) { const ex = eyeX(sd), erx = rx * 0.27 * (sd > 0 ? 1 - 0.32 * tn : 1); c.beginPath(); c.ellipse(ex, ey, erx, ry * 0.24, 0, 0, TAU); c.stroke(); }
    curve(c, '#3a2f2a', 3.4 * u, eyeX(-1) + rx * 0.26, ey - 2 * u, fx, ey - 8 * u, eyeX(1) - rx * 0.2, ey - 2 * u);
    c.fillStyle = 'rgba(255,255,255,0.08)'; ellipse(c, eyeX(-1), ey, rx * 0.25, ry * 0.22); c.fill();
  }
  if (has(p, 'topi')) {
    c.fillStyle = '#f4f1e8'; c.beginPath(); c.moveTo(-rx * 1.0, -0.5 * ry); c.lineTo(-rx * 0.85, -1.08 * ry); c.quadraticCurveTo(0, -1.28 * ry, rx * 0.85, -1.08 * ry); c.lineTo(rx * 1.0, -0.55 * ry); c.quadraticCurveTo(0, -0.7 * ry, -rx * 1.0, -0.5 * ry); c.fill();
    line(c, 'rgba(0,0,0,0.12)', 3 * u, [-rx * 0.9, -0.62 * ry, rx * 0.9, -0.66 * ry]);
  }
  c.restore();
}

function drawHairFront(c: Ctx, p: Puppet, rx: number, ry: number, fx: number, u: number) {
  const { col, dna } = p, st = dna.hair.style;
  if (st === 'bald') {
    blob(c, col.hair, -rx * 0.95, -0.12 * ry, rx * 0.16, ry * 0.32); if (fx < rx * 0.15) blob(c, col.hair, rx * 0.95, -0.12 * ry, rx * 0.14, ry * 0.3);
    blob(c, 'rgba(255,255,255,0.22)', -rx * 0.25 + fx, -0.82 * ry, rx * 0.28, ry * 0.1, -0.2);
    return;
  }
  const top = -1.13 * ry, parted = ['long', 'braid', 'bun', 'ponytail', 'pigtails'].includes(st);
  c.fillStyle = col.hair; c.beginPath();
  const side = parted ? 0.05 * ry : -0.1 * ry;
  c.moveTo(-rx * 1.05, side);
  if (st === 'curly') {
    for (let i = 0; i <= 8; i++) { const a = Math.PI * (1 + i / 8), x = Math.cos(a) * rx * 1.08 + fx * 0.2, y = Math.sin(a) * ry * 1.08 - 0.05 * ry; c.arc(x, y, rx * 0.2, a - 1.2, a + 1.2); }
  } else if (st === 'spiky') {
    c.bezierCurveTo(-rx * 1.18, -0.7 * ry, -rx * 0.8, top, -rx * 0.35, top - 0.05 * ry);
    for (let i = 0; i < 4; i++) { const x0 = -rx * 0.35 + i * rx * 0.3; c.lineTo(x0 + rx * 0.12, top - 0.2 * ry * (i % 2 ? 0.6 : 1)); c.lineTo(x0 + rx * 0.3, top + 0.02 * ry); }
    c.bezierCurveTo(rx * 0.9, top, rx * 1.18, -0.7 * ry, rx * 1.05, side);
  } else {
    c.bezierCurveTo(-rx * 1.18, -0.72 * ry, -rx * 0.72, top, fx * 0.3, top);
    c.bezierCurveTo(rx * 0.78, top, rx * 1.18, -0.72 * ry, rx * 1.05, side);
  }
  if (parted) {
    const px = fx * 0.6 - rx * 0.12;
    c.bezierCurveTo(rx * 0.98, -0.45 * ry, rx * 0.6, -0.78 * ry, px + rx * 0.05, -0.86 * ry);
    c.bezierCurveTo(-rx * 0.5, -0.78 * ry, -rx * 0.98, -0.45 * ry, -rx * 1.05, side);
  } else {
    const n = 5, fy = st === 'side-part' ? -0.57 : -0.6, x0 = rx * 0.98, x1 = -rx * 0.98;
    c.quadraticCurveTo(rx * 1.0, -0.36 * ry, x0, -0.48 * ry);
    for (let i = 0; i < n; i++) {
      const xa = lerp(x0, x1, i / n), xb = lerp(x0, x1, (i + 1) / n), slant = st === 'side-part' ? (i / n) * 0.16 : 0;
      c.quadraticCurveTo((xa + xb) / 2 + fx * 0.3, (fy + 0.1 - slant) * ry, xb + fx * 0.25 * (1 - i / n), (fy - 0.06 - slant) * ry + (i === n - 1 ? 0.12 * ry : 0));
    }
  }
  c.closePath(); c.fill();
  curve(c, col.hairHi, 3.4 * u, -rx * 0.62, -0.85 * ry, -rx * 0.25, -1.04 * ry, rx * 0.1, -1.02 * ry);
  if (st === 'long') {
    c.fillStyle = col.hair;
    spline(c, [[-rx * 1.06, -0.3 * ry], [-rx * 1.12, 0.6 * ry], [-rx * 1.05, 1.45 * ry], [-rx * 0.82, 1.5 * ry], [-rx * 0.86, 0.5 * ry], [-rx * 0.88, -0.25 * ry]]); c.fill();
  }
}

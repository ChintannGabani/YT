// People in the ink style. The same acting, clothes and hair names as the soft style, but grown-up proportions
// (smaller head, longer limbs, big hands) and brush lines, black shadow and hatching instead of soft colour.
// Character-local space as everywhere: origin on the floor between the feet, y down, facing +x (the caller mirrors for left).
import { PROPS, propScale } from '../props/index.ts';
import type { CharacterDNA } from '../../src/types.ts';
import { TAU, clamp, css, hex, lerp, mixc, shade } from '../../src/util.ts';
import { bodyOf, solve, type Body, type HandShape, type P, type Rig, type Skeleton } from '../characters/model.ts';
import type { Puppet } from '../characters/draw.ts';
import type { InkPalette } from './palette.ts';
import { Pen, curve, ring, type Line, type Pt } from './pen.ts';

/** Body sizes for the ink style. The total height stays the same, so staging, seats and cameras still fit. */
export function inkBody(dna: CharacterDNA): Body {
  const o = bodyOf(dna), { child, fem, elder } = o, w = { slim: 0.9, average: 1, heavy: 1.24 }[dna.build ?? 'average'], k = (dna.height ?? 1) * (elder ? 0.96 : 1) * (fem && !child ? 0.95 : 1);
  const b: Body = child
    ? { fem, child, elder, headRx: 41, headRy: 49, neck: 13, neckW: 10, torso: 116, shW: 38, waistW: 29, hipW: 31, belly: 3, upper: 74, fore: 69, armW: 10, wristW: 7, handR: 15, thigh: 98, shin: 94, legW: 15.5, kneeW: 12, ankleW: 8, footL: 40, footH: 11, hipRest: 0, height: 0 }
    : { fem, child, elder, headRx: 46, headRy: 58, neck: 17, neckW: 18, torso: 180, shW: 68, waistW: 47, hipW: 43, belly: 0, upper: 108, fore: 100, armW: 20, wristW: 12, handR: 23, thigh: 138, shin: 132, legW: 27, kneeW: 20, ankleW: 13, footL: 60, footH: 16, hipRest: 0, height: 0 };
  if (fem) { b.shW *= child ? 0.96 : 0.84; b.hipW *= child ? 1.04 : 1.16; b.waistW *= child ? 0.96 : 0.84; b.armW *= child ? 0.92 : 0.82; b.legW *= 0.94; b.neckW *= child ? 0.9 : 0.74; b.handR *= child ? 0.92 : 0.86; }
  for (const key of ['shW', 'waistW', 'hipW', 'armW', 'legW', 'kneeW', 'neckW'] as const) b[key] *= w;
  b.belly += dna.build === 'heavy' ? (child ? 9 : 24) : 0; if (elder) { b.belly += 6; b.shW *= 0.94; }
  for (const key of ['headRx', 'headRy', 'neck', 'neckW', 'torso', 'shW', 'waistW', 'hipW', 'belly', 'upper', 'fore', 'armW', 'wristW', 'handR', 'thigh', 'shin', 'legW', 'kneeW', 'ankleW', 'footL', 'footH'] as const) b[key] *= key.startsWith('head') ? Math.sqrt(k) : k;
  b.hipRest = b.thigh + b.shin + b.footH; b.height = b.hipRest + b.torso + b.neck + b.headRy * 1.75; return b;
}

interface Tones { skin: string; skinLt: string; main: string; mainLt: string; second: string; secondLt: string; pants: string; pantsLt: string; accent: string; accentLt: string; hair: string; hairHi: string; shoe: string; leather: string; gold: string; cloth: string; paper: string; rim: string; hot: string }
export interface InkMan { p: Puppet; r: Rig; s: Skeleton; pen: Pen; T: Tones; t: number }

const has = (p: Puppet, x: string) => !!p.dna.extras?.includes(x);
function tonesOf(p: Puppet, pal: InkPalette): Tones {
  const d = p.dna, c = p.col, t = pal.tone, lt = (x: string, k = 0.34) => css(mixc(t(x), pal.rim, k)), grey = hex(d.hair.color).reduce((a, b) => a + b, 0) > 380;
  return {
    skin: t(css(mixc(d.skin, '#e08a4a', 0.18))), skinLt: lt(d.skin, 0.5), main: t(c.main), mainLt: lt(c.main), second: t(c.second), secondLt: lt(c.second), pants: t(d.outfit.pants ?? (['pajama', 'dhoti'].includes(p.fit.lower) ? '#ece6da' : c.pants)), pantsLt: lt(d.outfit.pants ?? c.pants),
    accent: t(c.accent), accentLt: lt(c.accent), hair: grey ? t('#e9e2d2') : pal.K, hairHi: grey ? pal.K : css(mixc(t('#6a5a62'), pal.rim, 0.22)), shoe: t(css(mixc(c.shoe, '#5a3420', 0.4))), leather: t('#9a5228'), gold: t('#f3b843'), cloth: t('#f1ead8'), paper: pal.paper, rim: pal.rim, hot: pal.hot,
  };
}

/** A stretched-up arm would leave the picture, because arms are longer here: bend the elbow and keep the hand's direction. */
function bent(r: Rig): Rig {
  const fix = (l: Rig['arms']['near']) => { const k = clamp((l.a - 1.9) / 0.4); return k > 0 && l.b > -0.3 && l.b < 1 ? { ...l, a: lerp(l.a, 0.85, k), b: l.b + (l.a - lerp(l.a, 0.85, k)) } : l; }; return { ...r, arms: { near: fix(r.arms.near), far: fix(r.arms.far) } };
}

export function drawInkCharacter(pen: Pen, p: Puppet, r0: Rig, t: number, pal: InkPalette): Skeleton {
  const r = bent(r0), s = solve(p.b, r), m: InkMan = { p, r, s, pen, T: tonesOf(p, pal), t };
  if (r.only === 'far') { arm(m, 'far'); return s; }
  const farBack = !r.farArmFront && r.arms.far.a < -0.12, skirt = p.fit.lower === 'saree' || p.fit.lower === 'lehenga';
  backHair(m); if (farBack) arm(m, 'far');
  for (const side of ['far', 'near'] as const) leg(m, side);
  if (skirt) longSkirt(m); if (!r.farArmFront && !farBack) arm(m, 'far');
  neck(m); torso(m); if (has(p, 'satchel')) satchel(m); head(m);
  if (r.farArmFront) arm(m, 'far'); arm(m, 'near'); if (p.dna.hair.style === 'pigtails') braid(m, lerp(-0.7, -0.44, clamp(r.head.turn / 0.8)), 0.44, 6, 'near'); return s;   // this plait falls forward over the shoulder
}

// ------------------------------------------------------------------ helpers
const v2 = (q: P): [number, number] => [q.x, q.y];
/** Points in torso space (x across, y up the spine as negative) to character space. */
const body = (m: InkMan) => { const c = Math.cos(m.r.lean), k = Math.sin(m.r.lean), h = m.s.hip; return (x: number, y: number): [number, number] => [h.x + x * c - y * k, h.y + x * k + y * c]; };
const turned = (m: InkMan, P: Pt[]): Pt[] => { const w = body(m); return P.map(q => { const [x, y] = w(q[0], q[1]); return q[2] ? [x, y, 1] : [x, y]; }); };
const unit = (m: InkMan) => m.p.b.torso / 180;

// ------------------------------------------------------------------ legs and feet
function leg(m: InkMan, side: 'near' | 'far') {
  const { p, r, s, pen, T } = m, { b, fit } = p, far = side === 'far', hj = s.hipJ[side], kn = s.knee[side], an = s.ankle[side], lower = fit.lower, dk = far ? 0.66 : 0.46;
  const cloth = far ? css(shade(T.pants, 0.72)) : T.pants, skin = far ? css(shade(T.skin, 0.74)) : T.skin, wide = lower === 'salwar' ? 1.3 : lower === 'pajama' ? 1.14 : lower === 'dhoti' ? 1.25 : 1;
  const at = (a: P, q: P, k: number): [number, number] => [lerp(a.x, q.x, k), lerp(a.y, q.y, k)], bare = lower === 'none' || lower === 'shorts' || lower === 'dhoti' || lower === 'saree' || lower === 'lehenga';
  foot(m, an, lerp(clamp(-(r.legs[side].a + r.legs[side].b) * 0.45, -0.5, 0.5) * (r.sit > 0.5 ? 0 : 1), Math.PI * 0.97, r.kneel ?? 0), far);
  if (bare) pen.limb(`calf-${side}`, [pen.tube(v2(kn), v2(an), b.kneeW * 0.92, b.ankleW * 0.9, 0.14)], { fill: skin, light: T.skinLt, dark: dk });
  if (lower === 'none' || lower === 'saree' || lower === 'lehenga') { pen.limb(`thigh-${side}`, [pen.tube(v2(hj), v2(kn), b.legW * 0.92, b.kneeW * 0.92)], { fill: skin, light: T.skinLt, dark: dk }); return; }
  if (lower === 'shorts') { pen.limb(`thigh-${side}`, [pen.tube(at(hj, kn, 0.5), v2(kn), b.legW * 0.86, b.kneeW * 0.92)], { fill: skin, dark: dk }); pen.limb(`short-${side}`, [pen.tube(v2(hj), at(hj, kn, 0.7), b.legW * 1.15, b.kneeW * 1.4, 0.04, 0, 0.3)], { fill: cloth, light: T.pantsLt, dark: dk }); return; }
  const cuff = at(kn, an, lower === 'dhoti' ? 0.5 : lower === 'salwar' ? 0.9 : 0.96), hem = b.ankleW * (lower === 'salwar' ? 1.1 : lower === 'pajama' ? 1.5 : lower === 'dhoti' ? 1.9 : 1.5);
  const A = pen.tube(v2(hj), v2(kn), b.legW * wide, b.kneeW * wide * 1.08), B = pen.tube(v2(kn), cuff, b.kneeW * wide * 1.08, hem, 0.05, 0, 0.28);
  pen.limb(`leg-${side}`, [A, B], { fill: cloth, light: far ? undefined : T.pantsLt, dark: dk });
  // creases where the cloth bends: behind the knee and over the foot
  pen.seed(`legfold-${side}`); const back = r.legs[side].b < 0 ? 1 : -1, sg = Math.sign(A.n(0)[0] || 1) * -back;
  if (pen.sees(A.pts)) { pen.stroke([A.at(0.9, sg * 0.95), A.at(0.93, sg * 0.4), A.at(0.96, sg * -0.1)], 6); pen.stroke([B.at(0.05, sg * 0.95), B.at(0.09, sg * 0.45), B.at(0.09, sg * 0.05)], 6); pen.stroke([B.at(0.86, -sg * 0.9), B.at(0.9, -sg * 0.3), B.at(0.88, sg * 0.3)], 5); if (!far) { pen.stroke([A.at(0.08, -sg * 0.3), A.at(0.3, -sg * 0.1), A.at(0.55, -sg * 0.2)], 5); } }
}

function foot(m: InkMan, an: P, ang: number, far: boolean) {
  const { p, pen, T } = m, { b, dna } = p, L = b.footL, H = b.footH, kind = dna.feet ?? 'chappal', c = Math.cos(ang), k = Math.sin(ang), g = (P: Pt[]): Pt[] => P.map(q => { const x = q[0] * L, y = q[1] * H; return [an.x + x * c - y * k, an.y + x * k + y * c, q[2]]; }) as Pt[], n = far ? 'far' : 'near', d = (x: string) => (far ? css(shade(x, 0.74)) : x);
  if (kind === 'shoes') { pen.shape(`shoe-${n}`, pen.curve(g([[-0.36, -1.3, 1], [0.12, -1.35, 1], [0.42, -0.8], [0.92, -0.25], [1.02, 0.6], [0.98, 0.95, 1], [-0.42, 0.95, 1], [-0.46, -0.2]])), { fill: css(shade(T.shoe, 0.62)), light: far ? undefined : T.leather, lw: H * 0.3, dark: H * 0.4, feather: H * 0.3 }); return; }
  if (kind === 'chappal') pen.shape(`sole-${n}`, pen.curve(g([[-0.44, 0.4, 1], [0.98, 0.35], [1.04, 0.7], [0.98, 1.0, 1], [-0.44, 1.0, 1]])), { fill: pen.K, line: 6 });
  pen.shape(`foot-${n}`, pen.curve(g([[-0.34, -1.1], [0.14, -1.15], [0.5, -0.5], [0.88, -0.1], [0.96, 0.35], [0.9, 0.6, 1], [-0.36, 0.6, 1], [-0.42, -0.2]])), { fill: d(T.skin), light: far ? undefined : T.skinLt, lw: H * 0.25, dark: H * 0.35, feather: H * 0.3, line: 7 });
  pen.seed(`strap-${n}`); if (kind === 'chappal') { pen.stroke(g([[0.18, -1.0], [0.42, -0.35], [0.46, 0.5]]), 13, pen.K, 0.05, 0.05); } for (const x of [0.76, 0.84]) pen.stroke(g([[x, 0.02], [x + 0.03, 0.5]]), 3.5);
}

// ------------------------------------------------------------------ long skirts
function longSkirt(m: InkMan) {
  const { p, r, s, pen, T } = m, { b, fit } = p, w = body(m), Tn = b.torso, st = s.turnShift, u = unit(m), hemY = Math.max(s.ankle.near.y, s.ankle.far.y) + b.footH * 0.3, xs = [s.ankle.near.x, s.ankle.far.x], wide = fit.lower === 'lehenga' ? b.hipW * 1.5 : 0, sw = r.sway * 2.5 * u;
  const l = Math.min(...xs) - b.footL * 0.5 - wide, q = Math.max(...xs) + b.footL * 0.85 + wide, kl = Math.min(s.knee.near.x, s.knee.far.x) - b.kneeW * 1.4, kr = Math.max(s.knee.near.x, s.knee.far.x) + b.kneeW * 1.4, ky = (s.hip.y + hemY) / 2, a = w(st * 0.7 - b.waistW, -Tn * 0.2), z = w(st * 0.75 + b.waistW + b.belly, -Tn * 0.2);
  const folds = [-0.7, -0.3, 0.1, 0.45, 0.8].map(k => curve([[lerp(a[0], z[0], 0.5 + k * 0.42), a[1] + 14 * u], [lerp(Math.min(l, kl), Math.max(q, kr), 0.5 + k * 0.4), ky], [lerp(l, q, 0.5 + k * 0.46) + sw, hemY]], false, pen.step));
  pen.shape('skirt', pen.curve([[a[0], a[1], 1], w(st * 0.5 - b.hipW * 1.14, Tn * 0.03), [Math.min(l + 6 * u, kl) + sw, ky], [l + sw, hemY, 1], [(l + q) / 2 + sw, hemY + 5 * u], [q + sw, hemY, 1], [Math.max(q - 6 * u, kr) + sw, ky], w(st * 0.5 + b.hipW * 1.17 + b.belly * 0.5, Tn * 0.03), [z[0], z[1], 1]]), {
    fill: T.main, light: T.mainLt, lw: 8 * u, dark: 20 * u, feather: 20 * u, folds, inside: () => { pen.fill([[l - 60, hemY - 20 * u], [q + 60, hemY - 20 * u], [q + 60, hemY - 5 * u], [l - 60, hemY - 5 * u]], T.second); pen.seed('border'); pen.outline([[l - 60, hemY - 21 * u], [q + 60, hemY - 21 * u]], 4, false); },
  });
}

// ------------------------------------------------------------------ neck and trunk
function neck(m: InkMan) {
  const { p, s, pen, T } = m, { b } = p, a: [number, number] = [s.shoulderC.x, s.shoulderC.y + b.neckW * 0.7], z: [number, number] = [s.neckTop.x + b.neckW * 0.12, s.neckTop.y - b.neckW * 0.9];
  const N = pen.tube(a, z, b.neckW * 1.12, b.neckW * 0.92, -0.05); pen.shape('neck', N.pts, { fill: T.skin, line: 7, inside: () => {
    // the head throws a hard shadow on the neck
    const h = b.headRy; pen.seed('neckshade'); pen.fill(pen.curve([[z[0] - h, z[1] - h], [z[0] + h, z[1] - h], [z[0] + b.neckW * 1.1, z[1] + b.neckW * 0.9], [z[0], z[1] + b.neckW * 1.5], [z[0] - b.neckW * 1.4, a[1]], [z[0] - h, a[1]]]), pen.K);
    for (let i = 0; i < 5; i++) { const x = z[0] - b.neckW * 0.8 + i * b.neckW * 0.42; pen.stroke([[x, z[1] + b.neckW * (1.3 - Math.abs(i - 2) * 0.12)], [x + 2, z[1] + b.neckW * (1.9 + pen.rnd() * 0.4)]], 6); }
  } });
}

function torso(m: InkMan) {
  const { p, r, s, pen, T } = m, { b, fit, dna } = p, u = unit(m), Tn = b.torso + r.shrug * b.torso * 0.07 + r.breath * b.torso * 0.012, st = s.turnShift, sq = 1 - 0.2 * r.turn, sh = b.shW * sq, wa = b.waistW * sq, hp = b.hipW * sq * 1.05, aw = b.armW, nw = b.neckW, bl = b.belly * (1 - 0.25 * r.turn);
  const blouse = fit.top === 'blouse', frock = fit.top === 'frock', tucked = fit.top === 'khaki' || dna.outfit.style === 'uniform', hem = blouse ? -Tn * 0.36 : tucked ? Tn * 0.06 : fit.hem * b.thigh, fl = fit.flare, sw = r.sway * 8 * u * clamp(fit.hem), cx = st * 1.1;
  const outline = (hy: number, flare = fl): Pt[] => {
    const long = hy > Tn * 0.2; return [
      [st - nw * 1.15, -Tn - aw * 0.2, 1], [st - sh * 0.62, -Tn + aw * 0.02], [st - sh * 1.0 - aw * 0.1, -Tn + aw * 0.95], [st * 0.95 - sh * 0.95, -Tn * 0.68], [st * 0.75 - wa, -Tn * 0.33], [st * 0.55 - hp, Math.min(hy - 3 * u, -Tn * 0.02)], ...(long ? [[st * 0.4 - hp * lerp(1, flare, 0.6) * 1.04, hy * 0.55] as Pt] : []),
      [st * 0.4 - hp * flare + sw, hy, 1], [st * 0.4 + sw, hy + 5 * u], [st * 0.4 + hp * flare + bl * 0.4 + sw, hy, 1], ...(long ? [[st * 0.4 + hp * lerp(1, flare, 0.6) * 1.04 + bl * 0.5, hy * 0.55] as Pt] : []),
      [st * 0.55 + hp + bl * 0.7, Math.min(hy - 3 * u, -Tn * 0.02)], [st * 0.75 + wa + bl, -Tn * 0.33], [st * 0.95 + sh * 0.93 + bl * 0.15, -Tn * 0.68], [st + sh * 0.96 + aw * 0.08, -Tn + aw * 0.95], [st + sh * 0.58, -Tn + aw * 0.02], [st + nw * 1.15, -Tn - aw * 0.2, 1],
    ];
  };
  const go = (P: Pt[]) => pen.curve(turned(m, P)), open = (P: Pt[]) => pen.curve(turned(m, P), false), S = (P: Pt[], w: number, col = pen.K, a?: number, z?: number) => pen.stroke(turned(m, P), w, col, a, z);
  if (blouse || fit.top === 'robe') pen.shape('skin', go(outline(-Tn * 0.05)), { fill: T.skin, light: T.skinLt, lw: 6 * u, dark: 16 * u, feather: 16 * u });
  // creases: from the armpits, and gathered above the belt or down the skirt
  const folds: Line[] = [open([[st - sh * 0.86, -Tn * 0.72], [st - sh * 0.5, -Tn * 0.6], [st - sh * 0.2, -Tn * 0.62]]), open([[st + sh * 0.84, -Tn * 0.74], [st + sh * 0.56, -Tn * 0.63], [st + sh * 0.34, -Tn * 0.64]]), open([[st * 0.8 - wa * 0.96, -Tn * 0.36], [st * 0.8 - wa * 0.4, -Tn * 0.27], [st * 0.8 - wa * 0.02, -Tn * 0.3]])];
  if (tucked) for (const k of [-0.72, -0.4, 0.36, 0.7]) folds.push(open([[st * 0.6 + hp * k, -Tn * 0.02], [st * 0.65 + hp * (k - 0.06), -Tn * 0.12], [st * 0.7 + hp * k * 0.9, -Tn * (0.2 + 0.05 * Math.abs(k))]])); if (hem > Tn * 0.2) for (const k of [-0.75, -0.4, -0.05, 0.35, 0.7]) folds.push(open([[st * 0.6 + hp * k * 0.75, frock ? -Tn * 0.26 : Tn * 0.02], [st * 0.5 + hp * k * lerp(1, fl, 0.55), hem * 0.5], [st * 0.4 + hp * fl * k * 1.05 + sw, hem * 0.99]]));
  const pat = dna.outfit.pattern ?? 'plain', main = blouse ? T.second : T.main, lt = blouse ? T.secondLt : T.mainLt;
  if (fit.top !== 'robe') pen.shape('trunk', go(outline(hem)), {
    fill: main, light: lt, lw: 7 * u, dark: 17 * u, feather: 20 * u, folds, inside: () => {
      const y0 = -Tn - 20, y1 = Math.max(hem, 0) + 20, X = sh * 1.7;
      if (pat === 'checks' || pat === 'stripes') { pen.seed('pat'); for (let x = -X; x < X; x += 19 * u) S([[st + x, y0], [st + x + 2 * u, (y0 + y1) / 2], [st + x, y1]], 7, T.second, 0.01, 0.01); if (pat === 'checks') for (let y = y0; y < y1; y += 19 * u) S([[st - X, y], [st, y + 5 * u], [st + X, y]], 7, T.second, 0.01, 0.01); }
      if (pat === 'dots' || pat === 'flowers') for (let i = 0, y = y0; y < y1; y += 17 * u, i++) for (let x = -X * 1.6 + (i % 2 ? 10 * u : 0); x < X * 1.6; x += 20 * u) pen.fill(ring(...turned(m, [[st + x, y]])[0].slice(0, 2) as [number, number], (pat === 'dots' ? 2.9 : 4.4) * u, undefined, 9), T.second);
      if (pat === 'border') pen.fill(go([[st - X * 2, hem - 20 * u, 1], [st + X * 2, hem - 20 * u, 1], [st + X * 2, hem - 6 * u, 1], [st - X * 2, hem - 6 * u, 1]]), T.second);
      // under the chin the collar is in shadow
      pen.fill(go([[cx - nw * 1.5, -Tn - 20], [cx + nw * 1.3, -Tn - 20], [cx + nw * 0.7, -Tn + 10 * u], [cx - nw * 0.4, -Tn + 16 * u], [cx - nw * 1.5, -Tn + 9 * u]]), pen.K);
    },
  });
  pen.seed('front');
  const shut = !frock && !blouse && fit.top !== 'robe' && fit.top !== 'tshirt' && fit.top !== 'sweater' && fit.top !== 'kameez';
  if (shut) { const end = fit.top === 'kurta' ? -Tn * 0.52 : tucked ? -Tn * 0.02 : hem * 0.98; S([[cx + 3 * u, -Tn + 14 * u], [cx + 5 * u + bl * 0.35, -Tn * 0.4], [cx * 0.7 + bl * 0.4, end]], 5.5, pen.K, 0.02, 0.08); const n = fit.top === 'kurta' ? 3 : 5; for (let i = 0; i < n; i++) { const y = lerp(-Tn + 30 * u, end - 16 * u, i / (n - 1)); pen.shape(`btn${i}`, ring(...turned(m, [[cx + 10 * u + bl * 0.36 * clamp((y + Tn) / Tn), y]])[0].slice(0, 2) as [number, number], 3.4 * u, undefined, 12), { fill: T.hot, line: 3.5 }); } }
  if (fit.top === 'khaki') for (const k of [-1, 1]) {   // chest pockets with a flap
    const px = cx + (k < 0 ? -sh * 0.56 : sh * 0.46) + bl * 0.1, w = 15 * u * (k > 0 ? 0.86 : 1); pen.shape(`pocket${k}`, go([[px - w, -Tn * 0.68, 1], [px + w, -Tn * 0.685, 1], [px + w, -Tn * 0.5, 1], [px, -Tn * 0.475], [px - w, -Tn * 0.5, 1]]), { line: 4.5 }); pen.shape(`flap${k}`, go([[px - w - 1, -Tn * 0.69, 1], [px + w + 1, -Tn * 0.695, 1], [px + w, -Tn * 0.635, 1], [px, -Tn * 0.61], [px - w, -Tn * 0.63, 1]]), { fill: main, line: 5 });
  }
  if (fit.top === 'khaki' && dna.build === 'heavy') { const x = cx + sh * 0.46; pen.fill(go([[x - 13 * u, -Tn * 0.755, 1], [x + 13 * u, -Tn * 0.755, 1], [x + 13 * u, -Tn * 0.715, 1], [x - 13 * u, -Tn * 0.715, 1]]), T.accent); }
  if (fit.collar === 'shirt') for (const k of [-1, 1]) pen.shape(`collar${k}`, go([[cx + k * nw * 1.12, -Tn - aw * 0.42, 1], [cx + k * nw * 0.1, -Tn + 12 * u, 1], [cx + k * nw * 0.86 + 2 * u, -Tn + 30 * u, 1], [cx + k * nw * 1.62, -Tn + 6 * u, 1]]), { fill: main, light: k > 0 ? lt : undefined, lw: 5 * u, line: 6 });
  else if (fit.collar === 'band') S([[cx - nw * 1.15, -Tn - aw * 0.2], [cx, -Tn + 10 * u], [cx + nw * 1.15, -Tn - aw * 0.2]], 12, pen.K, 0.05, 0.05);
  else if (fit.collar === 'v') pen.shape('vneck', go([[cx - nw * 1.1, -Tn - aw * 0.2, 1], [cx, -Tn + Tn * 0.26, 1], [cx + nw * 1.1, -Tn - aw * 0.2, 1]]), { fill: T.second, line: 7 });
  else if (frock || fit.collar === 'round') pen.shape('round', go([[cx - nw * 1.6, -Tn - aw * 0.1, 1], [cx - nw * 0.9, -Tn + 15 * u], [cx, -Tn + 20 * u], [cx + nw * 0.9, -Tn + 15 * u], [cx + nw * 1.6, -Tn - aw * 0.1, 1], [cx + nw * 1.0, -Tn - aw * 0.05], [cx, -Tn + 8 * u], [cx - nw * 1.0, -Tn - aw * 0.05]]), { fill: T.second, line: 5 });
  if (frock) pen.shape('sash', go([[st * 0.75 - wa * 1.04, -Tn * 0.38, 1], [st * 0.75, -Tn * 0.33], [st * 0.75 + wa * 1.04 + bl, -Tn * 0.38, 1], [st * 0.72 + wa * 1.08 + bl, -Tn * 0.26, 1], [st * 0.72, -Tn * 0.21], [st * 0.72 - wa * 1.08, -Tn * 0.26, 1]]), { fill: T.second, dark: 8 * u, line: 6 });
  if (tucked) {
    pen.shape('belt', go([[st * 0.55 - hp * 1.03, -Tn * 0.035, 1], [st * 0.5 + bl * 0.3, Tn * 0.0], [st * 0.55 + hp * 1.03 + bl * 0.7, -Tn * 0.035, 1], [st * 0.5 + hp * 1.05 + bl * 0.6, Tn * 0.06, 1], [st * 0.5 + bl * 0.3, Tn * 0.1], [st * 0.5 - hp * 1.05, Tn * 0.06, 1]]), { fill: css(shade(T.leather, 0.6)), light: T.leather, lw: 4 * u, dark: 7 * u, feather: 8 * u, line: 7 });
    const bx = st * 0.8 + bl * 0.4; pen.shape('buckle', go([[bx - 9 * u, -Tn * 0.008, 1], [bx + 9 * u, -Tn * 0.008, 1], [bx + 9 * u, Tn * 0.09, 1], [bx - 9 * u, Tn * 0.09, 1]]), { fill: T.gold, line: 5 }); pen.fill(go([[bx - 3.6 * u, Tn * 0.02, 1], [bx + 3.6 * u, Tn * 0.02, 1], [bx + 3.6 * u, Tn * 0.062, 1], [bx - 3.6 * u, Tn * 0.062, 1]]), pen.K);
  }
  if (fit.top === 'jacket' || fit.top === 'coat') for (const k of [-1, 1]) pen.shape(`lapel${k}`, go([[cx + k * nw * 1.0, -Tn - 4 * u, 1], [cx + k * nw * 1.9, -Tn * 0.82], [cx + k * 5 * u, -Tn * 0.42, 1], [cx + k * nw * 0.2, -Tn * 0.7]]), { fill: T.second, line: 6 });
  if (fit.drape === 'pallu') pen.shape('pallu', go([[st * 0.6 - wa * 1.1, -Tn * 0.08, 1], [st * 0.7 - wa * 0.9, -Tn * 0.34], [st - sh * 0.15, -Tn * 0.66], [st + nw * 0.7, -Tn - aw * 0.3], [st + sh * 0.7, -Tn - aw * 0.28], [st + sh * 1.05, -Tn + aw * 0.7], [st + sh * 0.88, -Tn * 0.66], [st * 0.75 + wa + bl, -Tn * 0.36], [st * 0.55 + hp * 1.08 + bl * 0.6, 0, 1], [st * 0.5, Tn * 0.04]]), { fill: T.main, light: T.mainLt, lw: 7 * u, dark: 14 * u, feather: 16 * u, folds: [open([[st + sh * 0.5, -Tn * 0.96], [st + sh * 0.24, -Tn * 0.55], [st - wa * 0.4, -Tn * 0.12]]), open([[st + sh * 0.76, -Tn * 0.92], [st + sh * 0.52, -Tn * 0.5], [st + wa * 0.2, -Tn * 0.08]])] });
  if (fit.drape === 'dupatta') pen.shape('dupatta', go([[st - sh * 1.0, -Tn + aw * 0.1], [st - sh * 0.3, -Tn * 0.66], [st + sh * 0.35, -Tn * 0.64], [st + sh * 0.98, -Tn + aw * 0.1, 1], [st + sh * 0.94, -Tn * 0.72, 1], [st + sh * 0.36, -Tn * 0.5], [st - sh * 0.34, -Tn * 0.52], [st - sh * 0.96, -Tn * 0.7, 1]]), { fill: T.second, light: T.secondLt, lw: 5 * u, dark: 9 * u, line: 7 });
  if (has(p, 'gamchha') || has(p, 'muffler')) {   // a checked cloth round the neck, both ends in front
    const cl = has(p, 'gamchha') ? T.accent : T.accent; for (const [k, x0, x1, y1] of [[0, -0.62, -0.72, -0.2], [1, 0.52, 0.46, -0.34]]) pen.shape(`gam${k}`, go([[st + sh * (x0 - 0.05), -Tn - aw * 0.1, 1], [st + sh * (x0 + 0.42) * 0.9, -Tn + 6 * u, 1], [st + sh * (x1 + 0.3), -Tn * 0.6], [st + sh * (x1 + 0.28) + r.sway * 3, Tn * y1, 1], [st + sh * (x1 - 0.14) + r.sway * 3, Tn * (y1 - 0.03), 1], [st + sh * (x1 - 0.12), -Tn * 0.6]]), { fill: cl, light: T.accentLt, lw: 5 * u, dark: 8 * u, feather: 9 * u, line: 7, inside: () => { pen.seed('g'); for (let i = 0; i < 3; i++) S([[st - sh * 1.2, Tn * (y1 - 0.08 - i * 0.05)], [st + sh * 1.2, Tn * (y1 - 0.08 - i * 0.05)]], 6, T.cloth, 0.01, 0.01); } });
    pen.shape('gamneck', go([[cx - nw * 1.75, -Tn - aw * 0.1], [cx - nw * 0.9, -Tn - aw * 0.75], [cx + nw * 0.9, -Tn - aw * 0.75], [cx + nw * 1.75, -Tn - aw * 0.1], [cx + nw * 0.8, -Tn + 15 * u], [cx - nw * 0.7, -Tn + 16 * u]]), { fill: cl, light: T.accentLt, lw: 5 * u, dark: 7 * u, line: 7, folds: [open([[cx - nw * 1.2, -Tn - 4 * u], [cx, -Tn + 5 * u], [cx + nw * 1.2, -Tn - 5 * u]])], fw: 5 });
  }
  if (has(p, 'garland')) for (let i = 0; i <= 20; i++) { const a = Math.PI * i / 20; pen.shape(`mala${i}`, ring(...turned(m, [[cx - Math.cos(a) * nw * 1.8, -Tn + Math.sin(a) * Tn * 0.5]])[0].slice(0, 2) as [number, number], 7 * u, undefined, 12), { fill: i % 2 ? T.gold : T.accent, line: 4 }); }
}

function satchel(m: InkMan) {
  const { p, r, s, pen, T } = m, { b } = p, u = unit(m), Tn = b.torso, st = s.turnShift, sq = 1 - 0.2 * r.turn, sh = b.shW * sq, hp = b.hipW * sq, w = (P: Pt[]) => pen.curve(turned(m, P)), sw = r.sway * 3 * u;
  pen.shape('strap', w([[st - sh * 0.66, -Tn + 4 * u, 1], [st - sh * 0.42, -Tn - 1 * u, 1], [st + sh * 0.18, -Tn * 0.52], [st * 0.6 + hp * 1.12, -Tn * 0.02, 1], [st * 0.6 + hp * 0.92, Tn * 0.03, 1], [st - sh * 0.04, -Tn * 0.5]]), { fill: css(shade(T.leather, 0.66)), line: 6, light: T.leather, lw: 3.6 * u });
  const x = st * 0.6 + hp * 1.12 + sw, y = Tn * 0.05; pen.shape('bag', w([[x - 34 * u, y - 16 * u, 1], [x + 33 * u, y - 18 * u, 1], [x + 37 * u, y + 42 * u], [x + 30 * u, y + 50 * u], [x - 30 * u, y + 51 * u], [x - 38 * u, y + 42 * u]]), { fill: T.leather, light: T.rim, lw: 4.5 * u, dark: 11 * u, feather: 12 * u, line: 9 });
  pen.shape('flap', w([[x - 36 * u, y - 18 * u, 1], [x + 35 * u, y - 20 * u, 1], [x + 34 * u, y + 14 * u], [x, y + 27 * u], [x - 35 * u, y + 15 * u]]), { fill: css(mixc(T.leather, T.rim, 0.16)), dark: 6 * u, feather: 9 * u, line: 7 }); pen.shape('clasp', w([[x - 6 * u, y + 16 * u, 1], [x + 6 * u, y + 16 * u, 1], [x + 6 * u, y + 32 * u, 1], [x - 6 * u, y + 32 * u, 1]]), { fill: T.gold, line: 5 });
}

// ------------------------------------------------------------------ arms, hands and what they hold
function arm(m: InkMan, side: 'near' | 'far') {
  const { p, r, s, pen, T, t } = m, { b, fit } = p, L = r.arms[side], far = side === 'far', behind = far && !r.farArmFront, s0 = s.shoulder[side], ua = Math.atan2(s.elbow[side].x - s0.x, s.elbow[side].y - s0.y), drop = b.armW * 0.5, d = (x: string) => (behind ? css(shade(x, 0.74)) : x), sh: [number, number] = [s0.x + Math.sin(ua) * drop * 0.5 - s.side.x * (far ? 1 : -1) * b.armW * 0.12, s0.y + Math.cos(ua) * drop * 0.5 + drop * 0.55], el = v2(s.elbow[side]), hd = v2(s.hand[side]), fa = s.handAng[side];
  const prop = r.props[side], along = (a: [number, number], q: [number, number], k: number): [number, number] => [lerp(a[0], q[0], k), lerp(a[1], q[1], k)], aw = b.armW, ew = aw * 0.8, ww = b.wristW, cloth = d(fit.top === 'blouse' ? T.second : T.main), clothLt = behind ? undefined : fit.top === 'blouse' ? T.secondLt : T.mainLt, skin = d(T.skin), skinLt = behind ? undefined : T.skinLt, dk = behind ? 0.62 : 0.44, n = side;
  if (L.hide) { if (prop) inkProp(m, prop, hd, fa); return; }
  if (prop && !front.has(prop)) inkProp(m, prop, hd, fa);
  hand(m, hd, fa, L.hand ?? 'relaxed', skin, skinLt, n);
  const sl = fit.sleeves, tight = Math.abs(L.b) > 1.9 ? 0.92 : 1;
  if (sl !== 'long') pen.limb(`skin-${n}`, [...(sl === 'elbow' ? [] : [pen.tube(sh, el, aw * 0.76, ew * 0.86)]), pen.tube(el, hd, ew * 0.9, ww, 0.1)], { fill: skin, light: skinLt, dark: dk });
  const fold = (A: ReturnType<Pen['tube']>, B: ReturnType<Pen['tube']> | null) => {   // creases that run out from the inside of the elbow
    if (!pen.sees(A.pts)) return; pen.seed(`fold-${n}`); const inn = L.b >= 0 ? -1 : 1, q = Math.sign(A.n(0)[0] * Math.cos(fa) - A.n(0)[1] * Math.sin(fa)) || 1, sg = inn * q * -1;
    pen.stroke([A.at(0.93, sg * 0.95), A.at(0.84, sg * 0.35), A.at(0.74, sg * 0.1)], 6.5); pen.stroke([A.at(0.97, sg * 0.7), A.at(0.95, 0), A.at(0.98, -sg * 0.5)], 6); if (B) pen.stroke([B.at(0.05, sg * 0.9), B.at(0.14, sg * 0.3), B.at(0.24, sg * 0.05)], 6);
    pen.stroke([A.at(0.1, -sg * 0.55), A.at(0.3, -sg * 0.2), A.at(0.46, -sg * 0.35)], 5);
  };
  if (sl === 'long') { const A = pen.tube(sh, el, aw * 0.9 * tight, ew * 1.02, 0.1), B = pen.tube(el, along(el, hd, 0.94), ew * 1.02, ww * 1.32, 0.02, 0, 0.3); pen.limb(`sleeve-${n}`, [A, B], { fill: cloth, light: clothLt, dark: dk, thin: true }); fold(A, B); pen.seed(`cuff-${n}`); pen.stroke([B.at(0.9, -1), B.at(0.92, 0), B.at(0.9, 1)], 6, pen.K, 0.02, 0.02); }
  else if (sl === 'elbow') { const A = pen.tube(sh, el, aw * 0.9 * tight, ew * 1.12, 0.1), B = pen.tube(el, along(el, hd, 0.16), ew * 1.12, ew * 1.2, 0, 0, 0.3); pen.limb(`sleeve-${n}`, [A, B], { fill: cloth, light: clothLt, dark: dk, thin: true }); fold(A, null); }
  else if (sl === 'short') { const A = pen.tube(sh, along(sh, el, 0.48), aw * 0.98, aw * 1.2, 0.06, 0, 0.3); pen.limb(`sleeve-${n}`, [A], { fill: cloth, light: clothLt, dark: dk, thin: true }); pen.seed(`hem-${n}`); pen.stroke([A.at(0.86, -1), A.at(0.92, 0), A.at(0.86, 1)], 6, pen.K, 0.02, 0.02); }
  if (has(p, 'bangles')) for (const k of [0.82, 0.88, 0.94]) { const q = along(el, hd, k); pen.seed(`bangle${k}`); pen.stroke([[q[0] - Math.cos(fa) * ww * 1.2, q[1] + Math.sin(fa) * ww * 1.2], [q[0] + Math.cos(fa) * ww * 1.2, q[1] - Math.sin(fa) * ww * 1.2]], 12, k === 0.88 ? T.accent : T.gold, 0.02, 0.02); }
  if (prop && front.has(prop)) inkProp(m, prop, hd, fa); void t;
}

// hand shapes: x across the hand (thumb on +x), y from the wrist to the finger tips, in hand sizes
const HANDS: Record<HandShape, { out: Pt[]; lines: Pt[][]; thumb?: Pt[] }> = {
  relaxed: { out: [[-0.56, -0.2], [-0.72, 0.5], [-0.74, 1.05], [-0.62, 1.7], [-0.34, 2.2], [-0.08, 2.28], [0.18, 2.1], [0.4, 1.75], [0.5, 1.25], [0.56, 0.7], [0.5, -0.2]], lines: [[[-0.4, 1.25], [-0.36, 1.7], [-0.22, 2.1]], [[-0.1, 1.25], [-0.04, 1.7], [0.04, 2.08]], [[0.18, 1.2], [0.26, 1.55], [0.28, 1.86]]], thumb: [[0.3, 0.1], [0.62, 0.3], [0.86, 0.75], [0.94, 1.2], [0.8, 1.42], [0.6, 1.25], [0.46, 0.85], [0.26, 0.6]] },
  open: { out: [[-0.56, -0.2], [-0.76, 0.6], [-0.86, 1.1], [-1.02, 1.7], [-0.9, 1.92], [-0.7, 1.8], [-0.5, 1.25], [-0.46, 2.1], [-0.28, 2.3], [-0.1, 2.12], [-0.06, 1.3], [0.12, 2.16], [0.3, 2.3], [0.44, 2.1], [0.32, 1.25], [0.66, 1.8], [0.84, 1.86], [0.9, 1.66], [0.66, 1.0], [0.6, 0.4], [0.5, -0.2]], lines: [[[-0.5, 0.75], [0, 0.95], [0.46, 0.72]], [[-0.3, 0.2], [0.1, 0.45], [0.4, 0.3]]], thumb: [[0.36, 0.1], [0.74, 0.2], [1.12, 0.52], [1.36, 0.9], [1.24, 1.08], [0.98, 0.94], [0.68, 0.72], [0.4, 0.66]] },
  fist: { out: [[-0.54, -0.2], [-0.78, 0.4], [-0.84, 0.95], [-0.64, 1.44], [-0.36, 1.5], [-0.1, 1.56], [0.18, 1.52], [0.46, 1.46], [0.72, 1.2], [0.74, 0.7], [0.5, -0.2]], lines: [[[-0.46, 0.86], [-0.48, 1.2], [-0.4, 1.46]], [[-0.14, 0.84], [-0.14, 1.2], [-0.08, 1.52]], [[0.18, 0.84], [0.2, 1.2], [0.24, 1.48]]], thumb: [[0.5, 0.1], [0.84, 0.36], [0.72, 0.78], [0.3, 0.92], [-0.02, 0.9], [-0.06, 0.68], [0.24, 0.6]] },
  hold: { out: [[-0.54, -0.2], [-0.78, 0.4], [-0.84, 0.95], [-0.64, 1.44], [-0.36, 1.5], [-0.1, 1.56], [0.18, 1.52], [0.46, 1.46], [0.72, 1.2], [0.74, 0.7], [0.5, -0.2]], lines: [[[-0.46, 0.8], [-0.48, 1.15], [-0.4, 1.46]], [[-0.14, 0.8], [-0.14, 1.15], [-0.08, 1.52]], [[0.18, 0.8], [0.2, 1.15], [0.24, 1.48]]], thumb: [[0.4, 0.1], [0.78, 0.3], [0.98, 0.8], [0.98, 1.34], [0.8, 1.5], [0.62, 1.2], [0.56, 0.72]] },
  point: { out: [[-0.54, -0.2], [-0.78, 0.4], [-0.82, 0.95], [-0.62, 1.4], [-0.3, 1.46], [0.02, 1.4], [0.06, 1.8], [0.12, 2.5], [0.3, 2.66], [0.48, 2.5], [0.54, 1.6], [0.62, 0.9], [0.5, -0.2]], lines: [[[-0.44, 0.84], [-0.46, 1.16], [-0.38, 1.4]], [[-0.12, 0.84], [-0.12, 1.16], [-0.06, 1.4]]], thumb: [[0.44, 0.1], [0.76, 0.36], [0.66, 0.78], [0.26, 0.94], [-0.04, 0.9], [-0.06, 0.7], [0.2, 0.6]] },
  pray: { out: [[-0.42, -0.1], [-0.56, -0.8], [-0.4, -1.6], [-0.06, -2.3], [0.16, -2.36], [0.34, -1.7], [0.5, -0.9], [0.44, 0.1]], lines: [[[0.04, 0], [0, -1], [0.08, -2.2]]], thumb: undefined },
};
function hand(m: InkMan, h: [number, number], ang: number, shape: HandShape, skin: string, lt: string | undefined, n: string) {
  const { pen, p } = m, R = p.b.handR * 0.9, d = HANDS[shape] ?? HANDS.relaxed, a = shape === 'pray' ? 0 : -ang, c = Math.cos(a), k = Math.sin(a), g = (P: Pt[]) => P.map(q => [h[0] + (q[0] * c - q[1] * k) * R, h[1] + (q[0] * k + q[1] * c) * R]) as Pt[];
  pen.shape(`hand-${n}`, pen.curve(g(d.out)), { fill: skin, light: lt, lw: R * 0.2, dark: R * 0.26, feather: R * 0.3, line: 7.5 }); pen.seed(`fingers-${n}`); for (const l of d.lines) pen.stroke(g(l), 5.5);
  if (d.thumb) pen.shape(`thumb-${n}`, pen.curve(g(d.thumb)), { fill: skin, light: lt, lw: R * 0.14, line: 6.5 });
}

const front = new Set(['cup', 'phone', 'glass']);   // drawn over the hand
/** Things in the hand. The letter and the tea glass have their own ink drawing; others use the soft drawing with its own colours. */
function inkProp(m: InkMan, name: string, h: [number, number], fa: number) {
  const { pen, p, T, t } = m, { b } = p, R = b.handR, hx = h[0] + Math.sin(fa) * R * 0.9, hy = h[1] + Math.cos(fa) * R * 0.9;
  if (name === 'letter') {
    const k = b.child ? 1.5 : 1.25, a = -0.16 + Math.sin(t * 2.1) * 0.02, c = Math.cos(a), q = Math.sin(a), g = (P: Pt[]) => P.map(v => { const x = v[0] * R * k, y = v[1] * R * k; return [hx + x * c - y * q, hy + x * q + y * c, v[2]]; }) as Pt[];
    pen.shape('letter', pen.curve(g([[-0.9, -3.3, 1], [1.5, -3.5, 1], [1.62, -1.8], [1.5, 0.5, 1], [-0.8, 0.6, 1], [-0.98, -1.4]])), { fill: T.paper, dark: R * 0.18, feather: R * 0.3, line: 7 }); pen.seed('writing'); for (let i = 0; i < 6; i++) { const y = -2.9 + i * 0.5; pen.stroke(g([[-0.6, y], [0.2, y - 0.06], [i === 5 ? 0.5 : 1.2, y - 0.03]]), 4.6); } pen.shape('stamp', pen.curve(g([[0.85, -3.3, 1], [1.35, -3.34, 1], [1.38, -2.78, 1], [0.88, -2.74, 1]])), { fill: T.accent, line: 4 }); return;
  }
  if (name === 'cup') {
    const g = (P: Pt[]) => P.map(v => [hx + v[0] * R, hy + v[1] * R, v[2]]) as Pt[]; pen.shape('tea', pen.curve(g([[-0.72, -1.5, 1], [0.72, -1.5, 1], [0.5, 0.7, 1], [-0.5, 0.7, 1]])), { fill: T.leather, light: T.gold, lw: R * 0.2, dark: R * 0.2, line: 7 }); pen.shape('rim', pen.curve(g([[-0.72, -1.55], [0, -1.78], [0.72, -1.55], [0, -1.34]])), { fill: T.paper, line: 5 });
    pen.seed('fingers over'); for (const y of [-0.75, -0.25, 0.25]) pen.shape(`f${y}`, pen.curve(g([[-0.82, y - 0.2], [0.1, y - 0.26], [0.36, y], [0.1, y + 0.24], [-0.82, y + 0.22]])), { fill: T.skin, line: 5 }); pen.seed('steam'); for (let i = 0; i < 2; i++) { const f = t * 1.7 + i * 2; pen.stroke(g([[-0.2 + i * 0.5, -2.0], [0.1 + i * 0.4 + Math.sin(f) * 0.3, -2.8], [-0.2 + i * 0.5 + Math.sin(f + 1) * 0.3, -3.6], [0.1 + i * 0.4 + Math.sin(f + 2) * 0.4, -4.4]]), 6, T.paper, 0.3, 0.6); } return;
  }
  const def = PROPS[name]; if (def) def.draw(pen.c, { hx, hy, ang: fa, u: propScale(b.headRy * 1.35), t, wet: false });
}

// ------------------------------------------------------------------ head. Units: half the head's height; x forward, y down
type HeadMap = (x: number, y: number) => [number, number];
const headMap = (m: InkMan): HeadMap => { const { s, r, p } = m, a = s.headRot + r.head.roll, c = Math.cos(a), k = Math.sin(a), R = p.b.headRy; return (x, y) => [s.head.x + (x * c - y * k) * R, s.head.y + (x * k + y * c) * R]; };
const FRONT: Pt[] = [[0, -1.0], [0.5, -0.86], [0.75, -0.4], [0.75, 0.0], [0.73, 0.24], [0.62, 0.6], [0.34, 0.94], [0, 1.03], [-0.34, 0.94], [-0.62, 0.6], [-0.73, 0.24], [-0.75, 0], [-0.75, -0.4], [-0.5, -0.86]];
const SIDE: Pt[] = [[0.02, -1.0], [0.5, -0.86], [0.71, -0.42], [0.62, -0.07], [0.69, 0.18], [0.59, 0.56], [0.5, 0.94], [0.2, 1.07], [-0.14, 0.93], [-0.46, 0.62], [-0.6, 0.24], [-0.74, 0], [-0.92, -0.4], [-0.62, -0.88]];

function faceShape(p: Puppet, k: number): Pt[] {
  const f = p.dna.face, kid = p.b.child, wide = f === 'square' ? 1.14 : f === 'round' ? 1.06 : f === 'long' ? 0.9 : f === 'heart' ? 0.92 : 1, jaw = f === 'square' ? 1.12 : f === 'heart' ? 0.84 : p.b.fem ? 0.92 : 1;
  return FRONT.map((q, i) => { let x = lerp(q[0], SIDE[i][0], k), y = lerp(q[1], SIDE[i][1], k); x *= wide * (p.b.fem && !kid ? 0.94 : 1); if (i >= 5 && i <= 9) { const c = lerp(0, 0.24, k); x = c + (x - c) * jaw; if (kid) { x = c + (x - c) * 1.06; y = y * 0.93; } if (f === 'long') y *= 1.05; } return [x, y]; });
}

function backHair(m: InkMan) {
  const { p, r, pen, T } = m, h = headMap(m), st = p.dna.hair.style, k = clamp(r.head.turn / 0.8), q = (a: number, b: number) => lerp(a, b, k), sw = r.sway * 0.07, go = (P: Pt[]) => pen.curve(P.map(v => [...h(v[0], v[1]), v[2]] as Pt));
  const mass = (P: Pt[], name = 'backhair') => { pen.shape(name, go(P), { fill: T.hair, line: 6 }); };
  if (st === 'long' || st === 'wavy') { mass([[0, -1.1], [0.72, -0.8], [q(0.95, 0.7), 0.2], [q(0.98, 0.6), 1.3], [0.4, 2.1 + sw], [-0.3, 2.3], [-0.95 + sw, 2.05], [-1.12, 1.0], [-1.06, -0.2], [-0.7, -0.95]]); pen.seed('hl'); for (const x of [-0.9, -0.7, -0.45]) pen.stroke([[x, 0.3], [x - 0.1, 1.1], [x + 0.05 + sw, 1.9]].map(v => h(v[0], v[1])), 5, T.hairHi); }
  if (st === 'bob' || st === 'jata') mass([[0, -1.12], [0.72, -0.8], [q(0.95, 0.72), 0.1], [q(0.92, 0.6), st === 'jata' ? 1.4 : 0.95, 1], [-0.95, st === 'jata' ? 1.5 : 1.0, 1], [-1.12, 0.1], [-0.72, -0.95]]);
  if (st === 'bun') { mass([[-0.84, -0.62], [-0.98, -0.95], [-1.36, -0.9], [-1.5, -0.45], [-1.3, -0.1], [-0.95, -0.12]], 'bun'); pen.seed('bunl'); pen.stroke([[-1.36, -0.72], [-1.12, -0.6], [-1.02, -0.3]].map(v => h(v[0], v[1])), 5, T.hairHi); }
  if (st === 'ponytail') { mass([[-0.7, -0.7], [-1.2, -0.72], [-1.5 + sw, 0.1], [-1.42 + sw * 2, 1.2], [-1.2 + sw * 2, 1.5, 1], [-1.04 + sw, 0.6], [-0.84, -0.1]], 'pony'); }
  if (st === 'pigtails' || st === 'braid') { if (st === 'pigtails') braid(m, q(0.82, 0.3), 0.34, 6, 'far'); else braid(m, q(-0.7, -0.66), 0.3, 8, 'near'); }
  if (has(p, 'ghoonghat')) pen.shape('veil', go([[0, -1.24], [0.8, -0.9], [0.98, 0.3], [0.8, 1.6], [0, 2.0], [-1.1, 1.8], [-1.4, 0.4], [-1.0, -0.9]]), { fill: T.main, dark: 8, line: 7 });
}
/** A plait of overlapping knots with a ribbon at the end. */
function braid(m: InkMan, x0: number, y0: number, n: number, name: string) {
  const { r, pen, T } = m, h = headMap(m), a0 = r.head.tilt + m.r.lean * 0.55, R = m.p.b.headRy, [ax, ay] = h(x0, y0), at = (i: number): [number, number] => [ax + (Math.sin(i * 0.7) * 0.03 + Math.min(1, i / 2) * (name === 'near' && m.p.dna.hair.style === 'pigtails' ? 0.1 : 0) + r.sway * i * 0.022 - a0 * 0.05 * i) * R, ay + i * 0.27 * R];
  for (let i = n; i > 0; i--) { const [x, y] = at(i), w = R * (0.2 - i * 0.008); pen.shape(`knot-${name}${i}`, pen.curve([[x, y - R * 0.2], [x + w, y - R * 0.13], [x + w * 1.05, y + R * 0.02], [x, y + R * 0.18], [x - w * 1.05, y + R * 0.02], [x - w, y - R * 0.13]]), { fill: T.hair, line: 5 }); pen.seed(`kl-${name}${i}`); pen.stroke([[x - w * 0.7, y - R * 0.08], [x - w * 0.2, y + R * 0.0], [x, y + R * 0.11]], 4.5, T.hairHi); pen.stroke([[x + w * 0.7, y - R * 0.08], [x + w * 0.3, y - R * 0.01]], 4.5, T.hairHi); }
  const [x, y] = at(n + 0.6); for (const k of [-1, 1]) pen.shape(`bow-${name}${k}`, pen.curve([[x, y, 1], [x + k * R * 0.26, y - R * 0.17], [x + k * R * 0.32, y + R * 0.06], [x + k * R * 0.2, y + R * 0.15]]), { fill: T.accent, light: T.accentLt, lw: R * 0.05, line: 5 }); pen.shape(`tail-${name}`, pen.curve([[x - R * 0.08, y, 1], [x + R * 0.08, y, 1], [x + R * 0.1, y + R * 0.24], [x, y + R * 0.36, 1], [x - R * 0.1, y + R * 0.24]]), { fill: T.hair, line: 4 });
}

function head(m: InkMan) {
  const { p, r, pen, T, t } = m, { b, dna } = p, h = headMap(m), F = r.face, k = clamp(r.head.turn / 0.8), q = (a: number, z: number) => lerp(a, z, k), kid = b.child, fem = b.fem, elder = b.elder || has(p, 'wrinkles'), R = b.headRy, st = dna.hair.style;
  const go = (P: Pt[]) => pen.curve(P.map(v => [...h(v[0], v[1]), v[2]] as Pt)), open = (P: Pt[]) => P.map(v => [...h(v[0], v[1]), v[2]] as Pt), S = (P: Pt[], w: number, col = pen.K, a?: number, z?: number) => pen.stroke(open(P), w, col, a, z), hat = has(p, 'cap') || has(p, 'turban') || has(p, 'topi');
  // light in the head's own space, so the black side stays on the right side of the face
  const face = go(faceShape(p, k));
  pen.shape('face', face, {
    fill: T.skin, light: T.skinLt, lw: R * 0.09, dark: R * (kid || fem ? 0.045 : 0.085), feather: R * 0.17, hatch: kid || fem ? 0 : 1, line: 9, inside: () => {
      if (hat) { pen.seed('hatshade'); pen.fill(go([[-1.2, -1.2], [1.2, -1.2], [1.0, -0.42], [q(0.3, 0.6), -0.43], [q(0, 0.3), -0.4], [-0.5, -0.36], [-1.2, -0.2]]), pen.K); for (let i = 0; i < 9; i++) { const x = -0.6 + i * 0.16; S([[x, -0.42], [x + 0.02, -0.3 - pen.rnd() * 0.05]], 6); } }
      pen.seed('cheek'); if (!kid) for (let i = 0; i < 5; i++) { const x = q(-0.62, -0.42) + i * 0.055; S([[x, 0.36 + i * 0.05], [x + 0.1, 0.5 + i * 0.05], [x + 0.14, 0.64 + i * 0.045]], 4.6); }
      if (kid || fem) { const c = css(mixc(T.skin, '#d8452c', 0.4)); for (const x of [q(-0.42, -0.1), q(0.44, 0.5)]) for (let i = 0; i < 3; i++) S([[x - 0.08 + i * 0.07, 0.36], [x - 0.12 + i * 0.07, 0.48]], 5, c); }
    },
  });
  // ---- ear
  const ex = q(-0.77, -0.4), ey = 0.06; pen.shape('ear', go([[ex - 0.02, ey - 0.2], [ex - 0.12, ey - 0.24], [ex - 0.2, ey - 0.06], [ex - 0.14, ey + 0.14], [ex - 0.03, ey + 0.26], [ex + 0.05, ey + 0.1], [ex + 0.05, ey - 0.1]]), { fill: T.skin, dark: R * 0.05, hatch: 0, line: 6 }); pen.seed('earin'); S([[ex - 0.12, ey - 0.12], [ex - 0.04, ey - 0.04], [ex - 0.08, ey + 0.1]], 4.5);
  if (k < 0.35) { const x = 0.79; pen.shape('ear2', go([[x, ey - 0.2], [x + 0.1, ey - 0.22], [x + 0.14 - k * 0.2, ey], [x + 0.04, ey + 0.24], [x - 0.04, ey + 0.1]]), { fill: T.skin, line: 6 }); }
  if (has(p, 'earrings')) pen.shape('earring', ring(...h(ex - 0.03, ey + 0.38), R * 0.075, undefined, 14), { fill: T.gold, line: 4.5 });
  // ---- eyes
  const eyY = kid ? 0.03 : -0.03, brow: [number, number, number][] = [];
  for (const sd of [-1, 1]) {
    const far = sd > 0, cx = far ? q(0.32, 0.47) : q(-0.32, -0.02), hw = (kid ? 0.2 : fem ? 0.18 : 0.165) * (far ? q(1, 0.66) : 1), hh = (kid ? 0.165 : fem ? 0.125 : 0.112) * lerp(1, F.eyeOpen, 1.25), lid = clamp(F.lid + F.squint * 0.12), top = lerp(-hh, hh * 0.6, lid), low = hh * (0.72 - 0.35 * F.squint); brow.push([sd, cx, hw]);
    const up: Pt[] = [[cx - hw, eyY + 0.025], [cx - hw * 0.45, eyY + top * 0.92], [cx + hw * 0.35, eyY + top], [cx + hw, eyY + 0.01]], dn: Pt[] = [[cx + hw * 0.4, eyY + low * 0.92], [cx - hw * 0.4, eyY + low]];
    if (lid < 0.92) {
      const eye = go([[up[0][0], up[0][1], 1], up[1], up[2], [up[3][0], up[3][1], 1], ...dn]); pen.c.fillStyle = T.paper; pen.fill(eye, T.paper);
      pen.c.save(); pen.c.beginPath(); eye.forEach((v, i) => (i ? pen.c.lineTo(v[0], v[1]) : pen.c.moveTo(v[0], v[1]))); pen.c.closePath(); pen.c.clip();
      const ir = (kid ? 0.115 : 0.088) * lerp(1, F.pupil, 0.35), px = cx + F.lookX * hw * 0.46 * (far ? 0.7 : 1), py = eyY + F.lookY * hh * 0.42 + 0.005; pen.fill(ring(...h(px, py), ir * R * (far ? q(1, 0.86) : 1), ir * R, 26), pen.K); pen.fill(ring(...h(px + ir * 0.34, py - ir * 0.36), ir * R * 0.3, undefined, 12), T.paper); if (kid) pen.fill(ring(...h(px - ir * 0.3, py + ir * 0.4), ir * R * 0.17, undefined, 10), T.paper); pen.c.restore();
    }
    pen.seed(`lid${sd}`); if (lid >= 0.92) { S([[cx - hw, eyY + 0.01], [cx, eyY + hh * 0.62], [cx + hw, eyY]], 9, pen.K, 0.2, 0.2); } else { pen.brush(pen.curve(open(up), false), u => pen.px * 10.5 * (0.35 + 0.75 * Math.sin(Math.PI * clamp(u * 0.9 + 0.08))), pen.K); S([[cx - hw * 0.7, eyY + low * 0.82], [cx, eyY + low * 1.04], [cx + hw * 0.8, eyY + low * 0.7]], 4.2); }
    if (fem) { S([[cx + sd * hw * 0.92, eyY - 0.01], [cx + sd * hw * 1.2, eyY - 0.05], [cx + sd * hw * 1.38, eyY - 0.11]], 7); S([[cx + sd * hw * 0.6, eyY + top * 0.75], [cx + sd * hw * 0.9, eyY + top * 1.1 - 0.05]], 5); }
    else if (lid < 0.8) S([[cx - hw * 0.7, eyY + top - 0.05], [cx + hw * 0.1, eyY + top - 0.085], [cx + hw * 0.8, eyY + top - 0.04]], 4);
    if (!kid) { S([[cx - hw * 0.8, eyY + low + 0.055], [cx - hw * 0.1, eyY + low + 0.11], [cx + hw * 0.5, eyY + low + 0.08]], elder || F.browTilt > 0.5 ? 5 : 3.6); if (elder && !far) for (const d of [-0.05, 0.02, 0.09]) S([[cx - hw * 1.15, eyY + d], [cx - hw * 1.6, eyY + d * 2.2]], 4); }
    if (F.tear > 0.05) {   // tears run down the cheek
      // straight down, whatever the tilt of the head
      const [x0, y0] = h(cx - hw * 0.05, eyY + low * 0.9), A = clamp(F.tear * 1.4), f = (t * 0.5 + (far ? 0.5 : 0)) % 1, g = 0.16 + 0.42 * f, w = R * 0.05 * A * (far ? 0.8 : 1), P: Pt[] = [[x0 - w * 0.7, y0, 1], [x0 + w * 0.7, y0, 1], [x0 + w * 0.8, y0 + R * g * 0.6], [x0 + w * 1.5, y0 + R * g], [x0, y0 + R * (g + 0.09)], [x0 - w * 1.5, y0 + R * g], [x0 - w * 0.8, y0 + R * g * 0.6]]; pen.shape(`tear${sd}`, pen.curve(P), { fill: css(mixc(T.paper, '#9fc4ee', 0.4)), line: 5 }); pen.fill(ring(x0 - w * 0.4, y0 + R * g, w * 0.36, w * 0.6, 10), '#ffffff');
    }
  }
  // ---- nose
  const nb = q(0.05, 0.3), nt = q(0.1, kid ? 0.6 : 0.7), nw = q(-0.13, 0.27), ny = kid ? 0.27 : 0.28;
  if (kid) { pen.seed('nose'); S([[q(0.03, 0.44), 0.1], [nt - 0.04, ny - 0.03], [q(0.03, 0.46), ny + 0.05], [q(-0.05, 0.36), ny + 0.02]], 5.5); }
  else {
    const big = fem ? 0.84 : 1.0; pen.fill(go([[nb, -0.14], [q(0.12, 0.52), 0.06], [nt, ny - 0.06], [nt - 0.03, ny + 0.05], [q(0.02, 0.44), ny + 0.1], [nw, ny + 0.05], [q(-0.06, 0.32), 0.1]]), T.skin);
    pen.seed('nose'); if (k > 0.25) pen.fill(go([[q(0.1, 0.5), 0.04], [nt, ny - 0.07], [nt - 0.03, ny + 0.03], [nt - 0.12, ny - 0.02], [q(0.05, 0.46), 0.08]]), T.skinLt);
    pen.brush(pen.curve(open([[q(0.06, 0.42), -0.12], [q(0.1, 0.52) * big, 0.05], [nt * lerp(1, big, k), ny - 0.07], [nt * big - 0.01, ny + 0.05], [q(0.02, 0.48), ny + 0.095]]), false), u => pen.px * (3.5 + 6 * u), pen.K); S([[q(0.06, 0.48), ny + 0.095], [q(-0.04, 0.38), ny + 0.07], [nw, ny + 0.06], [nw - 0.03, ny - 0.03], [nw + 0.04, ny - 0.1]], 5.5); pen.fill(ring(...h(q(-0.03, 0.42), ny + 0.075), R * 0.045, R * 0.026, 12), pen.K);
  }
  // ---- mouth
  const mx = q(0, 0.38), sm = clamp(F.smile, -1, 1), op = clamp(F.mouthOpen, 0, 1.1), rd = clamp(F.mouthRound), my = kid ? 0.56 : 0.6, mw = (0.19 + 0.1 * F.mouthW - 0.1 * rd + 0.07 * Math.max(0, sm)) * (kid ? 0.92 : 1), xl = mx - mw * q(1, 0.98), xr = mx + mw * q(1, 0.62), cy = my - sm * 0.075; pen.seed('mouth');
  if (op < 0.07 && sm < 0.6) { S([[xl, cy], [mx - 0.02, my + sm * 0.045], [xr, cy]], 8.5, pen.K, 0.25, 0.25); S([[xl - 0.02, cy - 0.03 * Math.sign(sm)], [xl - 0.035, cy + 0.025]], 5); }
  else {
    const o = 0.05 + 0.27 * op * (1 + 0.25 * rd) + (sm >= 0.6 && op < 0.07 ? 0.09 * sm : 0), up = my - 0.02 - 0.12 * op * rd; pen.shape('mouth', go([[xl, cy, rd > 0.5 ? 0 : 1], [mx - mw * 0.35, up - 0.01], [mx + mw * 0.25, up - 0.012], [xr, cy, rd > 0.5 ? 0 : 1], [mx + mw * 0.36, my + o * 0.8], [mx - mw * 0.05, my + o], [mx - mw * 0.55, my + o * 0.76]]), { fill: '#3a0d12', line: 7.5, inside: () => { if (rd < 0.65 && (op > 0.14 || sm > 0.55)) pen.fill(go([[xl - 0.05, my - 0.3], [xr + 0.05, my - 0.3], [xr, up + 0.05 + o * 0.12], [mx, up + 0.07 + o * 0.14], [xl, up + 0.05 + o * 0.12]]), T.paper); pen.fill(ring(...h(mx, my + o * 1.05), mw * R * 0.72, o * R * 0.45, 20), '#c4473f'); } });
  }
  pen.seed('lip'); if (!has(p, 'nolip')) S([[mx - mw * 0.42, my + 0.13 + op * 0.27], [mx, my + 0.155 + op * 0.27], [mx + mw * 0.3, my + 0.125 + op * 0.27]], kid ? 3.6 : 5.5); if (!kid) { S([[nw - 0.02, ny + 0.02], [nw - 0.1 - Math.max(0, sm) * 0.05, my - 0.12], [xl - 0.05, my + 0.02]], sm > 0.4 || elder ? 6.5 : 4.6); if (k > 0.3) S([[q(0.2, 0.4), 0.93], [q(0.1, 0.32), 0.88]], 4); }
  // ---- facial hair
  const fh = dna.facialHair, lift = -sm * 0.02 - op * 0.03;
  if (fh === 'mustache' || fh === 'beard' || fh === 'long-beard' || fh === 'handlebar') {
    const cu = fh === 'handlebar', L = cu ? 0.62 : 0.42, Rr = cu ? q(0.62, 0.34) : q(0.42, 0.25), y = ny + 0.17 + lift, e = cu ? -0.13 : 0.15, P: Pt[] = [[mx, y - 0.05], [mx + Rr * 0.45, y - 0.07], [mx + Rr * 0.85, y + 0.03 + (cu ? 0.05 : 0)], [mx + Rr, y + e, 1], [mx + Rr * 0.7, y + (cu ? 0.15 : 0.13)], [mx + Rr * 0.3, y + 0.12], [mx, y + 0.08, 1], [mx - L * 0.3, y + 0.13], [mx - L * 0.7, y + (cu ? 0.16 : 0.15)], [mx - L, y + e, 1], [mx - L * 0.86, y + 0.02 + (cu ? 0.05 : 0)], [mx - L * 0.45, y - 0.07]];
    pen.shape('stache', go(P), { fill: T.hair, line: 5 }); pen.seed('stl'); for (const d of [-0.72, -0.5, -0.28, 0.3, 0.6]) { const w = d < 0 ? L : Rr; S([[mx + d * w * 0.55, y - 0.035], [mx + d * w * 0.95, y + 0.03 + (cu ? 0.03 : 0)], [mx + d * w * 1.15, y + 0.085]], 3.8, T.hairHi); }
  }
  if (fh === 'beard' || fh === 'long-beard') { const y = fh === 'beard' ? 1.2 : 1.95; pen.shape('beard', go([[q(-0.7, -0.5), 0.12, 1], [q(-0.56, -0.24), 0.46], [mx - 0.3, my - 0.02], [mx, my + 0.17 + op * 0.2], [mx + q(0.3, 0.18), my - 0.02], [q(0.56, 0.6), 0.44], [q(0.7, 0.62), 0.14, 1], [q(0.64, 0.6), 0.7], [q(0.34, 0.46), y * 0.94], [q(0, 0.2), y, 1], [q(-0.36, -0.16), y * 0.92], [q(-0.64, -0.46), 0.66]]), { fill: T.hair, line: 6 }); pen.seed('bl'); for (let i = -3; i <= 3; i++) S([[q(0, 0.2) + i * 0.12, my + 0.28], [q(0, 0.2) + i * 0.13, y * 0.8], [q(0, 0.2) + i * 0.08, y * 0.92]], 4, T.hairHi); }
  if (fh === 'stubble') { pen.seed('stub'); for (let i = 0; i < 46; i++) { const a = 0.15 + pen.rnd() * 2.8, d = 0.72 + pen.rnd() * 0.22, x = q(0, 0.18) + Math.cos(a) * d * 0.58, y = 0.32 + Math.sin(a) * d * 0.66; if (Math.abs(x - mx) < mw * 1.1 && Math.abs(y - my) < 0.12) continue; S([[x, y], [x + 0.012, y + 0.05]], 4); } }
  frontHair(m, go, S, k); if (hat || has(p, 'crown')) hatOn(m, go, S, k);
  // ---- brows, over the hair so the feeling always reads
  for (const [sd, cx, hw] of brow) {
    const by = eyY - (kid ? 0.29 : 0.225) + F.browY * 0.0088 - (F.eyeOpen - 1) * 0.1, inn = cx - sd * hw * (sd > 0 ? 0.95 : 0.95), out = cx + sd * hw * 1.22, iy = by - F.browTilt * 0.095, oy = by + F.browTilt * 0.05 + 0.03, W = (kid ? 7 : fem ? 8 : 15) * (sd > 0 ? q(1, 0.82) : 1); pen.seed(`brow${sd}`);
    pen.brush(pen.curve(open([[inn, iy], [cx, (iy + oy) / 2 - 0.055], [out, oy]]), false), u => pen.px * W * (0.55 + 0.7 * Math.sin(Math.PI * (0.25 + 0.5 * u))) * (u > 0.75 ? (1 - u) / 0.25 * 0.8 + 0.2 : 1), elder ? T.hair : pen.K, 0.09);
    if (F.browTilt < -0.5) S([[inn - sd * 0.03, iy - 0.02], [inn - sd * 0.05, iy - 0.14]], 6.5); if (F.browTilt > 0.5 && !kid && !hat) S([[inn - sd * 0.02, by - 0.17], [cx, by - 0.2], [out, by - 0.15]], 4.4);
  }
  if (has(p, 'bindi')) pen.fill(ring(...h(q(0, 0.27), -0.33), R * 0.05, undefined, 14), T.accent); if (has(p, 'tilak')) S([[q(0, 0.27), -0.56], [q(0, 0.27), -0.3]], 11, T.accent, 0.02, 0.02);
  if (has(p, 'glasses')) { pen.seed('spec'); for (const [sd, cx, hw] of brow) pen.outline(ring(...h(cx, eyY + 0.02), (hw + 0.07) * R, 0.2 * R, 30), 6.5); S([[brow[0][1] + brow[0][2] + 0.06, eyY], [(brow[0][1] + brow[1][1]) / 2, eyY - 0.05], [brow[1][1] - brow[1][2] - 0.06, eyY]], 6, pen.K, 0.02, 0.02); S([[brow[0][1] - brow[0][2] - 0.07, eyY], [ex, ey - 0.12]], 6, pen.K, 0.02, 0.02); }
}

type Go = (P: Pt[]) => Line; type Str = (P: Pt[], w: number, col?: string, a?: number, z?: number) => void;
function frontHair(m: InkMan, go: Go, S: Str, k: number) {
  const { p, pen, T } = m, st = p.dna.hair.style, q = (a: number, b: number) => lerp(a, b, k), hat = has(p, 'cap') || has(p, 'turban') || has(p, 'topi'), mass = (P: Pt[], n = 'hair') => pen.shape(n, go(P), { fill: T.hair, line: 7 });
  const long = ['long', 'braid', 'bun', 'ponytail', 'pigtails', 'wavy', 'bob'].includes(st);
  if (hat && !long) {   // only the sides show under a cap
    mass([[q(-0.8, -0.98), -0.62, 1], [q(-0.5, -0.24), -0.6, 1], [q(-0.6, -0.3), -0.3], [q(-0.64, -0.3), 0.04, 1], [q(-0.7, -0.36), -0.16], [q(-0.74, -0.52), -0.14], [q(-0.76, -0.6), 0.14], [q(-0.77, -0.62), 0.3, 1], [q(-0.84, -0.84), 0.1], [q(-0.86, -0.98), -0.3]]); pen.seed('sides'); for (const x of [-0.86, -0.76, -0.66, -0.56]) S([[q(-0.8, x), -0.34], [q(-0.78, x + 0.02), -0.1], [q(-0.77, x + 0.06), 0.12]], 3.8, T.hairHi);
    if (k < 0.4) mass([[0.8, -0.62, 1], [0.56, -0.58, 1], [0.66, -0.2], [0.72, 0.02, 1], [0.84, -0.2]], 'hair2'); return;
  }
  if (st === 'bald') { mass([[q(-0.8, -0.98), -0.3], [q(-0.68, -0.5), -0.34], [q(-0.7, -0.5), 0], [q(-0.76, -0.64), 0.34, 1], [q(-0.86, -0.94), 0.02]]); return; }
  if (long) {   // parted in the middle, smooth to the sides
    mass([[q(0, 0.26), -0.8, 1], [q(0.44, 0.56), -0.62], [q(0.7, 0.72), -0.24], [q(0.76, 0.72), 0.06, 1], [q(0.86, 0.8), -0.36], [q(0.7, 0.72), -0.92], [q(0.1, 0.16), -1.16], [q(-0.62, -0.62), -1.02], [q(-0.92, -1.02), -0.46], [q(-0.86, -0.84), 0.16], [q(-0.78, -0.6), 0.36, 1], [q(-0.74, -0.42), -0.02], [q(-0.5, -0.12), -0.52]]);
    pen.seed('shine'); for (let i = 0; i < 5; i++) { const x = q(-0.6, -0.72) + i * 0.13; S([[x - 0.12, -0.3 - i * 0.05], [x - 0.02, -0.72 - i * 0.03], [x + 0.2, -0.98 - i * 0.012]], 5, T.hairHi); } S([[q(0.02, 0.26), -0.84], [q(0.0, 0.14), -1.1]], 5, T.hairHi); for (let i = 0; i < 2; i++) S([[q(0.3, 0.5) + i * 0.13, -0.8], [q(0.56, 0.66) + i * 0.08, -0.56]], 4.5, T.hairHi); return;
  }
  if (st === 'curly') {
    const P: Pt[] = []; for (let i = 0; i <= 13; i++) { const a = Math.PI * (0.94 + i / 13 * 1.1), o = i % 2 ? 1.05 : 0.92; P.push([q(0, -0.1) + Math.cos(a) * 0.98 * o, -0.26 + Math.sin(a) * 1.08 * o]); } P.push([q(0.72, 0.72), -0.2], [q(0.6, 0.66), -0.42], [q(0.4, 0.5), -0.56], [q(0.16, 0.3), -0.46], [q(-0.1, 0.06), -0.58], [q(-0.36, -0.18), -0.44], [q(-0.6, -0.34), -0.3], [q(-0.7, -0.38), 0.06, 1], [q(-0.8, -0.62), 0.24]); mass(P);
    pen.seed('curls'); for (let i = 0; i < 17; i++) { const a = Math.PI * (1.0 + pen.rnd()), d = 0.45 + pen.rnd() * 0.5, x = q(0, -0.12) + Math.cos(a) * d * 0.86, y = -0.42 + Math.sin(a) * d * 0.8, g = 0.09, z = pen.rnd() * 6; S([0, 1, 2, 3, 4].map(j => [x + Math.cos(z + j * 1.0) * g, y + Math.sin(z + j * 1.0) * g] as Pt), 4.2, T.hairHi); } return;
  }
  // short cuts: a cap of hair with a cut fringe
  const f = st === 'side-part' ? 0.1 : 0, sp = st === 'spiky'; mass([[q(-0.7, -0.4), 0.08, 1], [q(-0.64, -0.3), -0.24], [q(-0.5, -0.14), -0.46], [q(-0.2, 0.12), -0.52 - f], [q(0.06, 0.34), -0.6 + f], [q(0.36, 0.52), -0.52], [q(0.62, 0.68), -0.44], [q(0.74, 0.7), -0.1, 1], [q(0.86, 0.82), -0.5], ...(sp ? [[0.7, -1.0, 1], [0.6, -0.98], [0.42, -1.3, 1], [0.24, -1.1], [0.04, -1.38, 1], [-0.14, -1.12], [-0.36, -1.32, 1], [-0.5, -1.04]] as Pt[] : [[q(0.66, 0.66), -1.02], [q(0.1, 0.16), -1.2], [q(-0.56, -0.58), -1.06]] as Pt[]), [q(-0.88, -1.0), -0.5], [q(-0.84, -0.86), 0.1], [q(-0.78, -0.66), 0.3, 1]]);
  pen.seed('comb'); for (let i = 0; i < 6; i++) { const x = q(-0.5, -0.4) + i * 0.17; S([[x - 0.16, -0.7 - i * 0.015], [x, -0.92], [x + 0.2, -1.0 + i * 0.02]], 4.6, T.hairHi); }
}

function hatOn(m: InkMan, go: Go, S: Str, k: number) {
  const { p, pen, T } = m, q = (a: number, b: number) => lerp(a, b, k), R = p.b.headRy, police = p.dna.build === 'heavy' || p.dna.feet === 'shoes', h = headMap(m);
  if (has(p, 'cap')) {
    pen.shape('crown', go([[q(-0.8, -0.96), -0.6, 1], [q(-1.06, -1.14), -0.9], [q(-0.74, -0.76), -1.2], [q(0, 0.02), -1.42], [q(0.74, 0.76), -1.3], [q(1.06, 1.08), -0.98], [q(0.8, 0.86), -0.66, 1], [q(0, 0.1), -0.78]]), { fill: T.main, light: T.mainLt, lw: R * 0.1, hot: T.hot, dark: R * 0.17, feather: R * 0.24, line: 9.5, folds: [curve([[q(-0.9, -0.98), -0.86], [q(-0.5, -0.5), -1.0], [q(-0.2, -0.1), -1.02]].map(v => h(v[0], v[1])), false, pen.step), curve([[q(0.9, 0.96), -0.94], [q(0.62, 0.7), -1.02], [q(0.4, 0.5), -1.0]].map(v => h(v[0], v[1])), false, pen.step)], fw: 5.5 });
    pen.shape('band', go([[q(-0.82, -0.98), -0.68, 1], [q(0, 0.1), -0.86], [q(0.82, 0.88), -0.74, 1], [q(0.8, 0.84), -0.5, 1], [q(0, 0.12), -0.6], [q(-0.8, -0.95), -0.4, 1]]), { fill: police ? pen.K : T.leather, line: 7, inside: () => { if (police) { pen.fill(go([[-1.2, -0.62], [q(0, 0.1), -0.8], [1.2, -0.7], [1.2, -0.62], [q(0, 0.1), -0.72], [-1.2, -0.53]]), T.accent === T.main ? T.gold : T.gold); } } });
    pen.shape('visor', go([[q(-0.62, 0.0), -0.5, 1], [q(0.0, 0.46), -0.62], [q(0.64, 0.92), -0.55], [q(0.8, 1.16), -0.36, 1], [q(0.5, 0.84), -0.4], [q(0, 0.42), -0.42], [q(-0.44, 0.1), -0.4], [q(-0.74, -0.06), -0.36, 1]]), { fill: pen.K, line: 6 }); pen.seed('glint'); S([[q(-0.4, 0.2), -0.5], [q(0.05, 0.56), -0.54], [q(0.5, 0.92), -0.46]], 6, police ? T.gold : T.rim);
    pen.shape('badge', ring(...h(q(0, 0.4), -0.98), R * 0.13, R * 0.15, 22), { fill: T.gold, dark: R * 0.04, hatch: 0, line: 6 }); pen.fill(ring(...h(q(0, 0.4), -0.98), R * 0.05, R * 0.06, 12), pen.K); return;
  }
  if (has(p, 'turban')) { pen.shape('turban', go([[q(-0.82, -0.94), -0.3, 1], [-1.16, -0.86], [-0.7, -1.4], [q(0.05, 0.1), -1.56], [0.8, -1.38], [1.12, -0.9], [q(0.8, 0.8), -0.4, 1], [q(0.2, 0.4), -0.62], [q(-0.3, -0.2), -0.6]]), { fill: T.accent, light: T.accentLt, lw: R * 0.1, dark: R * 0.16, feather: R * 0.2, line: 9 }); pen.seed('wraps'); for (let i = 0; i < 4; i++) { S([[-1.02 + i * 0.05, -0.5 - i * 0.22], [q(0, 0.1), -0.82 - i * 0.18], [0.84, -1.0 - i * 0.1]], 6); S([[1.0 - i * 0.06, -0.55 - i * 0.2], [q(0.1, 0.24), -0.78 - i * 0.2], [-0.5, -1.08 - i * 0.1]], 5); } return; }
  if (has(p, 'topi')) { pen.shape('topi', go([[q(-0.8, -0.96), -0.48, 1], [q(-0.72, -0.84), -1.06], [q(0, 0.06), -1.24], [q(0.72, 0.76), -1.08], [q(0.8, 0.8), -0.52, 1], [q(0, 0.1), -0.62]]), { fill: T.cloth, light: T.paper, lw: R * 0.08, dark: R * 0.12, feather: R * 0.16, line: 8 }); return; }
  if (has(p, 'crown')) pen.shape('crownG', go([[-0.86, -0.56, 1], [-0.94, -1.1, 1], [-0.5, -0.86, 1], [-0.3, -1.36, 1], [0.05, -0.92, 1], [0.35, -1.38, 1], [0.6, -0.88, 1], [0.98, -1.12, 1], [0.86, -0.56, 1], [0, -0.66]]), { fill: T.gold, light: T.hot, lw: R * 0.08, dark: R * 0.12, feather: R * 0.14, line: 8 });
}
void TAU;

// Heads that we see from the side and half from behind. A person who turns round passes them for a few pictures:
// face (face.ts) → side → half from behind → behind. So nobody has to be squeezed narrow while turning.
// Measures as in face.ts: 1 = from chin to crown, (0, 0) = the middle of the head at the height of the eyes, x + = to where the person looks.
import { clamp, css, lerp, mixc, shade } from '../../../src/util.ts';
import { curve, oval, tube, type P2 } from '../kit.ts';
import type { Pen } from '../pen.ts';
import { fallOf, flow, hairCol, lighter, lipOf, pinStripes, skinCol, styleOf, tailOf, type Geo, type HeadOut } from './face.ts';
import { traitsOf } from './faces.ts';
import { cel, pen } from './tools.ts';

/** From these angles on (0 = to us, 180 = away) a head is drawn from the side, half from behind, and from behind. */
export const SIDE = 56,
  QUARTER = 114,
  BEHIND = 158;

type Q = (x: number, y: number) => P2;

/** Where a point of the side view lies on the paper. turn = the angle of the head: nose and chin come a little nearer to the middle before and after the pure side. */
function placer(p: Pen, h: Geo, turn: number): Q {
  const k = 1 - 0.2 * Math.min(1, Math.abs(turn - 90) / 34) ** 2,
    jaw = (h.woman ? 0.965 : 1) * lerp(1, h.own.long, 0.8),
    pitch = clamp(p.face.pitch, -14, 20) / 57.3,
    [c, s] = [Math.cos(pitch * 0.7), Math.sin(pitch * 0.7)];
  return (x0, y0) => {
    let x = x0 > 0.1 ? 0.1 + (x0 - 0.1) * k : x0;
    const y = y0 < -0.2 ? -0.2 + (y0 + 0.2) * jaw : y0;
    x *= y0 < -0.3 && x0 > 0 ? jaw : 1;
    // the head nods round the top of the neck
    const X = x + 0.08,
      Y = y + 0.3;
    return [h.mid[0] + (X * c + Y * s - 0.08) * h.dir * h.R, h.mid[1] - (Y * c - X * s - 0.3) * h.R];
  };
}

/** The line of the face from the forehead to the jaw, then round the back of the head. */
function profile(p: Pen, q: Q): P2[] {
  const l = p.look,
    own = traitsOf(l),
    n = (l.nose ?? 1) * own.nose * (l.sex === 'f' ? 0.8 : l.age === 'child' ? 0.6 : 1),
    lip = (l.sex === 'f' ? 0.008 : 0) + 0.02 * (own.lips - 1),
    chin = (l.sex === 'f' ? -0.012 : 0.004) + 0.05 * (own.chin - 1),
    o = clamp(p.face.open) * 0.05;
  return [
    q(-0.05, 0.5), q(0.12, 0.475), q(0.245, 0.38), q(0.305, 0.25), q(0.322, 0.13), q(0.326, 0.07), q(0.304, 0.005),
    q(0.318 + 0.02 * n, -0.06), q(0.336 + 0.06 * n, -0.125), q(0.34 + 0.07 * n, -0.16), q(0.326 + 0.045 * n, -0.19), q(0.312, -0.204),
    q(0.318, -0.24), q(0.336 + lip, -0.268), q(0.33 + lip, -0.292), q(0.312, -0.302 - o * 0.5), q(0.326 + lip, -0.322 - o), q(0.318, -0.35 - o), q(0.292, -0.376 - o),
    q(0.302 + chin, -0.42 - o), q(0.285 + chin, -0.474 - o), q(0.222, -0.502 - o), q(0.12, -0.468), q(0.0, -0.392), q(-0.075, -0.3), q(-0.11, -0.19),
    q(-0.2, -0.16), q(-0.33, -0.1), q(-0.41, 0.06), q(-0.425, 0.22), q(-0.365, 0.38), q(-0.23, 0.475),
  ];
}

const SHADE = 'rgba(74,28,26,.72)';

/** The head from the side. */
export function sideHead(p: Pen, h: Geo, turn: number): HeadOut {
  const l = p.look,
    g = p.g,
    R = h.R,
    q = placer(p, h, turn),
    skin = skinCol(p),
    hair = styleOf(p),
    col = hairCol(p),
    old = l.age === 'old',
    wears = (n: string) => !!l.wears?.includes(n),
    face = curve(profile(p, q), true, 0.8),
    out: HeadOut = { mouth: q(0.32, -0.3), sweat: [q(0.1, 0.16), q(0.02, -0.02), q(0.2, 0.2)] };
  const tail = tailOf(p); // under a veil nobody sees it
  tailSide(p, q, tail, col, R);
  cel(p, face, skin, {
    dark: 0.36,
    soft: R * 0.075,
    inside: () => {
      if (p.flat) return;
      // the edge of the jaw, and the hollow of the eye
      g.fillStyle = css(mixc(shade(skin, 0.6), '#6a2a34', 0.35), 0.3);
      g.fill(oval(...q(0.262, 0.028), R * 0.05, R * 0.046).path);
      pen(p, [q(-0.085, -0.2), q(-0.055, -0.3), q(0.03, -0.385), q(0.14, -0.452)], 0.8, 'rgba(74,28,26,.4)');
    },
  });
  if (!p.flat) {
    g.save();
    const lids = p.face.lids,
      brow = old ? '#e4dfd3' : css(mixc(col, '#120c0c', 0.35)),
      t = (h.woman ? 0.0125 : old ? 0.024 : 0.02) * R * h.own.brow,
      up = 0.02 * (p.face.brows ?? 0);
    cel(p, tube([q(0.312, 0.092 + up), q(0.262, 0.116 + up), q(0.205, 0.108 + up), q(0.158, 0.078 + up)], [t * 0.85, t, t * 0.8, t * 0.25], 5), brow, { line: old ? 0.6 : 0.25, dark: 0 });
    if (lids > 0.5) {
      const white = curve([q(0.296, 0.024), q(0.27, 0.034), q(0.226, 0.012), q(0.2, -0.008), q(0.24, -0.016), q(0.284, -0.012)]);
      g.fillStyle = '#f6efe4';
      g.fill(white.path);
      g.save();
      g.clip(white.path);
      g.fillStyle = '#2a160f';
      g.fill(oval(...q(0.28, 0.008), R * 0.018, R * 0.032).path);
      g.restore();
      pen(p, [q(0.302, 0.026), q(0.266, 0.036), q(0.222, 0.012), q(0.186, -0.01)], h.woman ? 2.8 : 2.2);
      if (h.woman) pen(p, [q(0.3, 0.026), q(0.318, 0.034), q(0.33, 0.05)], 1.6);
    } else pen(p, [q(0.302, -0.004), q(0.268, -0.018), q(0.226, -0.014), q(0.186, -0.004)], h.woman ? 2.6 : 2);
    pen(p, [q(0.29, 0.052), q(0.25, 0.05), q(0.206, 0.026)], 0.7, SHADE);
    // wing of the nose, mouth
    pen(p, [q(0.302, -0.14), q(0.284, -0.172), q(0.304, -0.194)], 1, 'rgba(52,20,20,.9)');
    g.fillStyle = 'rgba(48,14,18,.78)';
    g.fill(oval(...q(0.33, -0.19), R * 0.014, R * 0.006).path);
    const s = ['sad', 'cry', 'worried', 'angry', 'scared'].includes(p.face.mood) ? -0.02 : ['happy', 'laugh', 'grin', 'sly'].includes(p.face.mood) ? 0.022 : 0;
    if (h.woman) {
      g.fillStyle = lipOf(p);
      g.fill(curve([q(0.338, -0.27), q(0.3, -0.272), q(0.248, -0.302 + s), q(0.296, -0.338), q(0.33, -0.326)]).path);
    }
    pen(p, [q(0.318, -0.302), q(0.28, -0.304), q(0.24, -0.303 + s)], 1.4, '#3a1216');
    if (l.beard === 'beard' || l.beard === 'white-beard') cel(p, curve([q(-0.06, -0.02), q(0.03, -0.18), q(0.16, -0.26), q(0.3, -0.35), q(0.325, -0.44), q(0.24, -0.555), q(0.08, -0.47), q(-0.06, -0.32), q(-0.1, -0.16)]), old || l.beard === 'white-beard' ? '#ece7db' : col, { line: 0.8, dark: 0.3 });
    if (l.beard && !['none', 'stubble'].includes(l.beard)) cel(p, curve([q(0.33, -0.222), q(0.345, -0.262), q(0.29, -0.283), q(0.215, -0.31), q(0.235, -0.266), q(0.286, -0.226)]), old || l.beard === 'white-beard' ? '#ece7db' : css(mixc(col, '#120c0c', 0.3)), { line: 0.8, dark: 0.2 });
    if (wears('bindi')) {
      g.fillStyle = '#c21f2c';
      g.fill(oval(...q(0.318, 0.12), R * 0.008, R * 0.0165).path);
    }
    if (wears('glasses')) {
      g.strokeStyle = '#2b2224';
      g.lineWidth = Math.max(1.3, R * 0.0135);
      g.stroke(oval(...q(0.3, 0.004), R * 0.042, R * 0.086).path);
      const w = R * 0.0115;
      g.fillStyle = '#2b2224';
      g.fill(tube([q(0.262, 0.03), q(0.1, 0.032), q(-0.06, 0.02)], [w, w, w], 3).path);
    }
    g.restore();
  }
  // ---- hair
  if (hair === 'bald')
    cel(p, curve([q(0.03, 0.05), q(0.01, 0.15), q(-0.08, 0.235), q(-0.22, 0.262), q(-0.36, 0.24), q(-0.435, 0.12), q(-0.415, -0.05), q(-0.33, -0.2), q(-0.22, -0.235), q(-0.17, -0.12), q(-0.13, 0.05), q(-0.03, 0.06), q(0.02, -0.05)]), col, { dark: 0.3 });
  else if (hair !== 'none')
    cel(
      p,
      h.woman
        ? curve([q(0.262, 0.36), q(0.225, 0.27), q(0.12, 0.17), q(0.045, 0.06), q(0.0, -0.05), q(-0.05, 0.03), q(-0.11, 0.05), q(-0.15, -0.08), q(-0.2, -0.24), q(-0.3, -0.24), q(-0.41, -0.1), q(-0.465, 0.08), q(-0.47, 0.25), q(-0.4, 0.42), q(-0.25, 0.53), q(-0.05, 0.562), q(0.13, 0.52)], true, 0.95)
        : curve([q(0.3, 0.37), q(0.29, 0.29), q(0.17, 0.262), q(0.085, 0.2), q(0.07, 0.07), q(0.035, -0.075), q(-0.01, -0.07), q(-0.04, 0.045), q(-0.115, 0.04), q(-0.15, -0.08), q(-0.2, -0.235), q(-0.3, -0.19), q(-0.41, -0.02), q(-0.455, 0.18), q(-0.42, 0.38), q(-0.28, 0.52), q(-0.06, 0.572), q(0.14, 0.54), q(0.27, 0.46)], true, 0.9),
      col,
      {
        dark: 0.3,
        inside: () => {
          for (let i = 0; i < 6; i++) {
            const u = i / 5;
            if (h.woman) pen(p, [q(0.2 - 0.1 * u, 0.33 + 0.16 * u), q(-0.06 - 0.1 * u, 0.22 + 0.2 * u), q(-0.36 - 0.06 * u, -0.06 + 0.26 * u)], 0.85, lighter(col));
            else pen(p, [q(0.22 - 0.09 * i, 0.33 + 0.02 * i), q(0.12 - 0.1 * i, 0.44 + 0.01 * i), q(-0.02 - 0.08 * i, 0.53 - 0.03 * i)], 0.9, lighter(col));
          }
        },
      },
    );
  earAt(p, h, q(-0.072, -0.045), 1, skin);
  if (tail === 'bun') knot(p, q(-0.5, -0.05), R);
  hat(p, h, q);
  return out;
}

/** Half from behind: hair, one ear, and a little of the cheek. No face. */
export function quarterHead(p: Pen, h: Geo, turn: number): HeadOut {
  const R = h.R,
    // 0 = nearly from the side, 1 = nearly from behind
    u = clamp((turn - QUARTER) / (BEHIND - QUARTER)),
    q: Q = (x, y) => [h.mid[0] + x * h.dir * R, h.mid[1] - y * R],
    skin = skinCol(p),
    hair = styleOf(p),
    col = hairCol(p),
    at = lerp(0.1, 0.27, u),
    cheek = lerp(0.315, 0.335, u);
  cel(p, curve([q(0.1, 0.45), q(cheek - 0.05, 0.3), q(cheek - 0.01, 0.1), q(cheek - 0.022, 0.0), q(cheek, -0.12), q(cheek - 0.035, -0.26), q(lerp(0.25, 0.2, u), lerp(-0.42, -0.33, u)), q(0.1, lerp(-0.43, -0.34, u)), q(-0.1, -0.28), q(-0.25, -0.1), q(-0.2, 0.3)]), skin, { dark: 0.36, soft: R * 0.075 });
  const back = (edge: P2[]) => curve([...edge, q(lerp(-0.14, -0.2, u), -0.29), q(-0.3, -0.19), q(lerp(-0.4, -0.35, u), 0), q(lerp(-0.425, -0.37, u), 0.2), q(-0.37, 0.39), q(-0.22, 0.518), q(-0.02, 0.566), q(0.18, 0.53), q(0.3, 0.42)], true, 0.9);
  if (hair === 'bald') cel(p, back([q(at + 0.1, 0.06), q(at + 0.03, 0.17), q(at - 0.15, 0.23), q(-0.3, 0.24), q(-0.38, 0.2), q(-0.39, 0.1)]), col, { line: 0, dark: 0 });
  const edge = h.woman ? [q(lerp(0.3, 0.345, u), 0.3), q(at + 0.13, 0.13), q(at + 0.06, 0.0), q(at - 0.03, 0.04), q(at - 0.06, -0.12), q(0.0, -0.31)] : [q(lerp(0.3, 0.345, u), 0.3), q(at + 0.14, 0.2), q(at + 0.1, -0.05), q(at + 0.03, 0.04), q(at - 0.05, 0.02), q(at - 0.07, -0.12), q(0.02, -0.3)];
  if (hair === 'bald') {
    // a bald crown, and the ring of hair from ear to ear
    cel(p, back([q(0.345, 0.25), q(at + 0.1, 0.06), q(at - 0.06, -0.12), q(0.02, -0.3)]), skin, { dark: 0.36 });
    cel(p, curve([q(at + 0.09, 0.05), q(at + 0.05, 0.16), q(-0.05, 0.2), q(-0.25, 0.22), q(-0.395, 0.24), q(-0.4, 0.02), q(-0.31, -0.18), q(-0.16, -0.29), q(0.02, -0.29), q(at - 0.07, -0.12), q(at - 0.04, 0.04)]), col, { dark: 0.3 });
  } else
    cel(p, back(edge), hair === 'none' ? skin : col, {
      dark: 0.36,
      inside: () => {
        for (let i = -2; i <= 3; i++) pen(p, h.woman ? [q(0.06 + 0.05 * i, 0.5), q(0.08 * i - 0.06, 0.24), q(-0.18 + 0.04 * i, -0.05)] : [q(0.02 + 0.05 * i, 0.52), q(0.08 * i - 0.05, 0.2), q(0.06 * i - 0.08, -0.2)], 0.9, lighter(col));
      },
    });
  earAt(p, h, q(at, -0.045), lerp(1, 0.6, u), skin);
  const tail = tailOf(p);
  if (tail === 'bun') knot(p, q(lerp(-0.4, -0.16, u), -0.08), R);
  tailBehind(p, q, tail, col, R, lerp(-0.34, -0.12, u));
  hat(p, h, q, u);
  return { mouth: q(0.3, -0.3), sweat: [] };
}

/** The ear: full from the side, narrow from behind. */
function earAt(p: Pen, h: Geo, c: P2, wide: number, skin: string) {
  const R = h.R,
    b = -h.dir,
    w = 0.066 * R * wide,
    t = 0.094 * R;
  cel(p, curve([[c[0] - b * w * 0.3, c[1] + t], [c[0] + b * w * 0.35, c[1] + t * 0.68], [c[0] + b * w * 0.88, c[1] - t * 0.02], [c[0] + b * w, c[1] - t * 0.6], [c[0] + b * w * 0.42, c[1] - t * 1.02], [c[0] - b * w * 0.45, c[1] - t * 0.86], [c[0] - b * w * 0.85, c[1] - t * 0.3], [c[0] - b * w * 0.72, c[1] + t * 0.55]]), shade(skin, 0.97), { dark: 0.3, line: 0.9 });
  if (p.flat) return;
  if (wide > 0.8) pen(p, [[c[0] - b * w * 0.35, c[1] - t * 0.6], [c[0] + b * w * 0.5, c[1] - t * 0.6], [c[0] + b * w * 0.5, c[1] - t * 0.05], [c[0] - b * w * 0.1, c[1] + t * 0.42]], 0.85, 'rgba(70,26,22,.8)');
  if (!p.look.wears?.includes('earrings')) return;
  const e: P2 = [c[0] - b * w * 0.2, c[1] + t * 1.08];
  cel(p, curve([[e[0] - R * 0.012, e[1]], [e[0] + R * 0.012, e[1]], [e[0] + R * 0.034, e[1] + R * 0.06], [e[0], e[1] + R * 0.075], [e[0] - R * 0.034, e[1] + R * 0.06]]), '#e6b64c', { line: 0.7, dark: 0.3 });
}

function knot(p: Pen, [x, y]: P2, R: number) {
  cel(p, oval(x, y, R * 0.165, R * 0.155), hairCol(p), { inside: () => pinStripes(p, x, y, R * 0.155) });
}

/** Tail and plait from the side: they hang at the back of the head, so they come before the face. */
function tailSide(p: Pen, q: Q, hair: string, col: string, R: number) {
  const s = 0.015 * Math.sin(p.t * 1.3);
  if (hair === 'ponytail') {
    const pts = [q(-0.4, 0.2), q(-0.57, 0.1), q(-0.62 + s, -0.26), q(-0.56 + s, -0.62), q(-0.47 + s, -0.92)];
    cel(p, tube(pts, [0.06 * R, 0.1 * R, 0.115 * R, 0.085 * R, 0.012 * R], 6), col, { inside: () => flow(p, pts, R * 0.05) });
  }
  if (hair === 'braid' || hair === 'braids') {
    const pts = [q(-0.36, -0.1), q(-0.48, -0.45), q(-0.5 + s, -0.88), q(-0.46 + s, -1.28)];
    cel(p, tube(pts, [0.1 * R, 0.085 * R, 0.07 * R, 0.03 * R], 6), col, { inside: () => flow(p, pts, R * 0.04) });
  }
  const d = fallOf(hair);
  if (d) cel(p, curve([q(0.02, 0.2), q(-0.42, 0.25), q(-0.5, -0.2), q(-0.52 + s, -0.75 * d), q(-0.42 + s, -1.12 * d), q(-0.16, -1.05 * d), q(-0.04, -0.6 * d)]), col);
}

function tailBehind(p: Pen, q: Q, hair: string, col: string, R: number, x: number) {
  if (hair === 'ponytail') {
    const pts = [q(x, 0.18), q(x - 0.03, 0.02), q(x - 0.05, -0.34), q(x - 0.04, -0.7), q(x - 0.02, -1)];
    cel(p, tube(pts, [0.07 * R, 0.11 * R, 0.125 * R, 0.095 * R, 0.015 * R], 6), col, { inside: () => flow(p, pts, R * 0.06) });
    cel(p, oval(...q(x, 0.14), R * 0.07, R * 0.04), '#b5432f', { line: 0.8 });
  }
  if (hair === 'braid' || hair === 'braids') {
    const pts = [q(x, -0.1), q(x - 0.02, -0.5), q(x - 0.02, -0.95), q(x, -1.34)];
    cel(p, tube(pts, [0.11 * R, 0.095 * R, 0.08 * R, 0.03 * R], 6), col, { inside: () => flow(p, pts, R * 0.05) });
  }
  const d = fallOf(hair);
  if (d) cel(p, curve([q(0.05, 0.5), q(0.3, 0.2), q(0.28, -0.5 * d), q(0.2, -1.05 * d), q(-0.1, -1.12 * d), q(-0.36, -1.02 * d), q(-0.44, -0.5 * d), q(-0.42, 0.1), q(-0.3, 0.42)]), col, { inside: () => { for (let i = -2; i <= 3; i++) pen(p, [q(-0.05 + 0.03 * i, 0.48), q(-0.06 + 0.1 * i, 0.15), q(-0.08 + 0.1 * i, -0.45 * d), q(-0.08 + 0.09 * i, -1 * d)], 0.9, lighter(col)); } });
}

/** Cap, turban and veil. behind: 0 = from the side, 1 = nearly from behind (only used half from behind). */
function hat(p: Pen, h: Geo, q: Q, behind?: number) {
  const l = p.look,
    wears = (n: string) => !!l.wears?.includes(n),
    u = behind ?? 0,
    side = behind === undefined;
  if (wears('cap')) {
    const cloth = css(shade(l.colors?.[1] ?? '#26324a', 1.28));
    cel(p, curve([q(-0.43, 0.25), q(-0.5, 0.42), q(-0.44, 0.55), q(-0.2, 0.63), q(0.1, 0.665), q(0.32, 0.64), q(0.44, 0.55), q(lerp(0.4, 0.44, u), 0.42), q(0.32, 0.3), q(0, 0.26)]), cloth, { dark: 0.36 });
    cel(p, curve([q(-0.432, 0.3), q(-0.2, 0.34), q(0.05, 0.35), q(0.32, 0.345), q(0.33, 0.235), q(0.05, 0.225), q(-0.2, 0.2), q(-0.43, 0.15)], true, 0.8), '#161b2a', { dark: 0.2 });
    // the peak looks out at the front
    const far = lerp(0.56, 0.4, u);
    cel(p, curve([q(0.27, 0.262), q(0.36, 0.25), q(far, 0.17), q(far - 0.015, 0.145), q(0.38, 0.19), q(0.28, 0.215)], true, 0.8), '#0f1119', { dark: 0 });
  }
  if (wears('safa')) {
    const red = l.colors?.[2] ?? '#a8242f';
    cel(p, curve([q(-0.44, 0.1), q(-0.52, 0.33), q(-0.45, 0.55), q(-0.2, 0.68), q(0.08, 0.72), q(0.3, 0.63), q(0.43, 0.46), q(0.41, 0.3), q(0.32, 0.2), q(0.1, 0.22), q(-0.16, 0.16)]), red, { dark: 0.38, inside: () => { for (let i = 0; i < 6; i++) pen(p, [q(-0.5, 0.16 + 0.08 * i), q(-0.06, 0.24 + 0.082 * i), q(0.42, 0.25 + 0.06 * i)], 0.95, css(shade(red, 0.5))); } });
    cel(p, curve([q(-0.42, 0.14), q(-0.28, 0.12), q(-0.26, -0.35), q(-0.3, -0.86), q(-0.48, -0.88), q(-0.46, -0.35)], true, 0.7), red, { dark: 0.3 });
  }
  if (wears('veil') || wears('ghunghat')) {
    const col = l.colors?.[0] ?? '#a8413c',
      gold = l.colors?.[1] ?? '#e0b45c',
      shut = wears('ghunghat'),
      front = shut ? 0.45 : side ? 0.17 : 0.33;
    const s = curve([q(front, shut ? 0.1 : 0.42), q(0.2, 0.55), q(-0.06, 0.62), q(-0.3, 0.56), q(-0.47, 0.38), q(-0.53, 0.05), q(-0.56, -0.5), q(-0.66, -1.05), q(-0.2, -1.2), q(shut ? 0.5 : -0.06, shut ? -1.15 : -1.0), q(shut ? 0.5 : -0.1, -0.5), q(shut ? 0.46 : -0.06, -0.05)]);
    cel(p, s, col, {
      dark: 0.36,
      inside: g => {
        for (const k of [0, 1, 2]) pen(p, [q(-0.1 - 0.08 * k, 0.56), q(-0.34 - 0.05 * k, 0.1), q(-0.4 - 0.06 * k, -0.9)], 0.8, 'rgba(30,8,16,.45)');
        if (shut) {
          // thin cloth with gold points, as from the front
          for (const k of [0, 1, 2, 3]) pen(p, [q(0.02 + 0.07 * k, 0.5), q(0.02 + 0.11 * k, 0.05), q(-0.02 + 0.13 * k, -1)], 0.9, k % 2 ? 'rgba(60,4,18,.5)' : 'rgba(255,170,140,.26)');
          g.fillStyle = css(gold, 0.85);
          for (let j = 0; j < 9; j++) for (let i = -5; i <= 4; i++) g.fill(oval(...q((i + (j % 2) * 0.5) * 0.125, 0.42 - j * 0.19), h.R * 0.011, h.R * 0.011).path);
        }
        g.strokeStyle = gold;
        g.lineWidth = h.R * 0.09;
        g.stroke(s.path);
      },
    });
  }
}

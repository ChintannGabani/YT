// Things a character can hold. Each prop says how the arm carries it and how to draw it at the hand.
// Drawing happens in character-local space (y down, facing +x); u = head size / 85, so props scale with the person.
import type { Ctx } from '../../engine/draw.ts';
import { blob, curve, ellipse, limb, line, linear, poly } from '../../engine/draw.ts';
import type { ArmTarget } from '../characters/acting.ts';
import type { HandShape } from '../characters/model.ts';
import { TAU, clamp, noise1 } from '../../engine/util.ts';

export interface PropCtx { hx: number; hy: number; ang: number; u: number; t: number; wet: boolean; color?: string }
export interface PropDef {
  carry: { target?: ArmTarget; angles?: [number, number]; hand: HandShape };
  draw: (c: Ctx, o: PropCtx) => void;
  behindHand?: boolean;       // draw before the hand (the hand wraps round it)
  light?: { color: [number, number, number]; r: number; k: number; dx: number; dy: number; flicker: number };   // the prop lights up faces and the ground around it
  note: string;
}

const umbrellaCanopy = (c: Ctx, x: number, y: number, R: number, color: string, t: number, wet: boolean) => {
  const H = R * 0.62, ribs = 8;
  c.fillStyle = color; c.beginPath(); c.moveTo(x - R, y);
  c.bezierCurveTo(x - R * 0.95, y - H * 1.05, x + R * 0.95, y - H * 1.05, x + R, y);
  for (let i = ribs; i > 0; i--) { const x1 = x - R + (2 * R * (i - 1)) / ribs, xm = (x1 + x - R + (2 * R * i) / ribs) / 2; c.quadraticCurveTo(xm, y - H * 0.13, x1, y); }
  c.closePath(); c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(255,255,255,0.13)'; c.beginPath(); c.ellipse(x - R * 0.35, y - H * 0.62, R * 0.38, H * 0.25, -0.35, 0, TAU); c.fill();
  for (let i = 1; i < ribs; i++) { const rx = x - R + (2 * R * i) / ribs; curve(c, 'rgba(0,0,0,0.22)', R * 0.018, x, y - H * 0.98, (x + rx) / 2 + (rx - x) * 0.1, y - H * 0.55, rx, y); }
  c.restore();
  line(c, '#d9d2c4', R * 0.035, [x, y - H, x, y - H - R * 0.12]);
  if (wet) for (let i = 0; i <= ribs; i++) { // drips falling off the rib tips
    const rx = x - R + (2 * R * i) / ribs, ph = (t * 1.3 + i * 0.37) % 1;
    if (ph < 0.55) blob(c, 'rgba(210,225,245,0.7)', rx, y + ph * R * 0.9, R * 0.018, R * 0.035);
  }
};

/** How far above the hand the umbrella's rim sits (in head units), shared with the rain and the camera. */
export const UMBRELLA_UP = 235, UMBRELLA_R = 178;

export const PROPS: Record<string, PropDef> = {
  umbrella: {
    note: 'open umbrella held over the head (big enough for two)',
    carry: { target: { at: 'shoulder', side: 'far', dx: 0.2, dy: 0.16 }, hand: 'hold' },
    behindHand: true,
    draw: (c, o) => {
      const top = o.hy - UMBRELLA_UP * o.u;
      line(c, '#2c2622', 5 * o.u, [o.hx, o.hy + 26 * o.u, o.hx, top]);
      curve(c, '#5b3a22', 7 * o.u, o.hx, o.hy + 22 * o.u, o.hx, o.hy + 44 * o.u, o.hx - 16 * o.u, o.hy + 40 * o.u);
      umbrellaCanopy(c, o.hx, top, 178 * o.u, o.color ?? '#23252e', o.t, o.wet);
    },
  },
  'umbrella-closed': {
    note: 'folded umbrella hanging from the hand',
    carry: { angles: [0.12, 0.12], hand: 'hold' }, behindHand: true,
    draw: (c, o) => {
      c.save(); c.translate(o.hx, o.hy); c.rotate(-o.ang * 0.3);
      curve(c, '#5b3a22', 7 * o.u, 0, -8 * o.u, -14 * o.u, -14 * o.u, -12 * o.u, 2 * o.u);
      c.fillStyle = o.color ?? '#23252e'; c.beginPath(); c.moveTo(-9 * o.u, 6 * o.u); c.quadraticCurveTo(-13 * o.u, 80 * o.u, 0, 150 * o.u); c.quadraticCurveTo(13 * o.u, 80 * o.u, 9 * o.u, 6 * o.u); c.closePath(); c.fill();
      line(c, '#2c2622', 3 * o.u, [0, 148 * o.u, 0, 168 * o.u]); c.restore();
    },
  },
  cup: {
    note: 'small glass of chai with steam',
    carry: { target: { at: 'chest', dx: 0.38, dy: 0.32 }, hand: 'hold' }, behindHand: true,
    draw: (c, o) => {
      const x = o.hx + 4 * o.u, y = o.hy - 4 * o.u, w = 15 * o.u, h = 30 * o.u;
      poly(c, [[x - w, y - h], [x + w, y - h], [x + w * 0.78, y + h * 0.5], [x - w * 0.78, y + h * 0.5]]); c.fillStyle = 'rgba(225,235,240,0.55)'; c.fill();
      poly(c, [[x - w * 0.95, y - h * 0.62], [x + w * 0.95, y - h * 0.62], [x + w * 0.78, y + h * 0.48], [x - w * 0.78, y + h * 0.48]]); c.fillStyle = '#b5652b'; c.fill();
      line(c, 'rgba(255,255,255,0.6)', 2 * o.u, [x - w * 0.6, y - h * 0.8, x - w * 0.5, y + h * 0.3]);
      for (let i = 0; i < 2; i++) { const p = (o.t * 0.35 + i * 0.5) % 1, sx = x + Math.sin(o.t * 2 + i * 3) * 6 * o.u; c.globalAlpha = 0.35 * Math.sin(Math.PI * p); curve(c, '#ffffff', 3 * o.u, sx, y - h - p * 40 * o.u, sx + 10 * o.u, y - h - p * 40 * o.u - 14 * o.u, sx - 2 * o.u, y - h - p * 40 * o.u - 28 * o.u); c.globalAlpha = 1; }
    },
  },
  'steel-glass': {
    note: 'steel tumbler',
    carry: { target: { at: 'chest', dx: 0.38, dy: 0.32 }, hand: 'hold' }, behindHand: true,
    draw: (c, o) => {
      const x = o.hx + 4 * o.u, y = o.hy - 6 * o.u, w = 14 * o.u, h = 32 * o.u;
      poly(c, [[x - w, y - h], [x + w, y - h], [x + w * 0.82, y + h * 0.5], [x - w * 0.82, y + h * 0.5]]);
      c.fillStyle = linear(c, x - w, 0, x + w, 0, [[0, '#8e969c'], [0.35, '#eef2f4'], [0.6, '#aeb6bb'], [1, '#6e767c']]); c.fill();
      ellipse(c, x, y - h, w, 3.5 * o.u); c.fillStyle = '#5c6166'; c.fill();
    },
  },
  letter: {
    note: 'a folded letter or sheet of paper',
    carry: { target: { at: 'chest', dx: 0.5, dy: -0.12 }, hand: 'hold' },
    draw: (c, o) => {
      c.save(); c.translate(o.hx + 10 * o.u, o.hy - 22 * o.u); c.rotate(-0.12);
      c.fillStyle = '#f3ead6'; c.fillRect(-26 * o.u, -36 * o.u, 52 * o.u, 70 * o.u);
      c.fillStyle = 'rgba(120,100,80,0.18)'; c.fillRect(-26 * o.u, -2 * o.u, 52 * o.u, 2 * o.u);
      for (let i = 0; i < 6; i++) line(c, 'rgba(60,70,110,0.45)', 1.6 * o.u, [-18 * o.u, (-26 + i * 9) * o.u, (12 - (i % 3) * 6) * o.u, (-26 + i * 9) * o.u]);
      c.restore();
    },
  },
  phone: {
    note: 'mobile phone with a lit screen',
    carry: { target: { at: 'chest', dx: 0.45, dy: -0.05 }, hand: 'hold' }, light: { color: [150, 190, 255], r: 330, k: 0.3, dx: 6, dy: -16, flicker: 0 },
    draw: (c, o) => {
      c.save(); c.translate(o.hx + 6 * o.u, o.hy - 16 * o.u); c.rotate(-0.25);
      c.fillStyle = '#1d1f26'; c.beginPath(); c.roundRect(-13 * o.u, -26 * o.u, 26 * o.u, 50 * o.u, 5 * o.u); c.fill();
      c.fillStyle = '#9fd0ff'; c.fillRect(-10 * o.u, -22 * o.u, 20 * o.u, 40 * o.u); c.restore();
    },
  },
  book: {
    note: 'a closed book',
    carry: { target: { at: 'belly', dx: 0.3, dy: 0.05 }, hand: 'hold' },
    draw: (c, o) => { c.save(); c.translate(o.hx + 6 * o.u, o.hy - 10 * o.u); c.rotate(0.2); c.fillStyle = '#7a3b2e'; c.fillRect(-20 * o.u, -28 * o.u, 40 * o.u, 56 * o.u); c.fillStyle = '#efe4cc'; c.fillRect(16 * o.u, -26 * o.u, 4 * o.u, 52 * o.u); c.restore(); },
  },
  jhola: {
    note: 'cloth shopping bag hanging from the hand',
    carry: { angles: [0.06, 0.1], hand: 'hold' }, behindHand: true,
    draw: (c, o) => {
      const x = o.hx, y = o.hy;
      curve(c, o.color ?? '#b98a4e', 4 * o.u, x - 14 * o.u, y + 34 * o.u, x - 4 * o.u, y - 6 * o.u, x + 2 * o.u, y);
      c.fillStyle = o.color ?? '#c79a5c'; c.beginPath(); c.roundRect(x - 34 * o.u, y + 30 * o.u, 62 * o.u, 70 * o.u, 8 * o.u); c.fill();
      line(c, 'rgba(0,0,0,0.15)', 3 * o.u, [x - 30 * o.u, y + 44 * o.u, x + 24 * o.u, y + 44 * o.u]);
    },
  },
  stick: {
    note: 'walking stick down to the ground',
    carry: { angles: [0.3, 0.28], hand: 'hold' }, behindHand: true,
    draw: (c, o) => { const gx = o.hx + 22 * o.u; line(c, '#6d4b2e', 7 * o.u, [o.hx, o.hy - 6 * o.u, gx, -2]); curve(c, '#6d4b2e', 7 * o.u, o.hx, o.hy - 6 * o.u, o.hx - 10 * o.u, o.hy - 20 * o.u, o.hx - 18 * o.u, o.hy - 6 * o.u); },
  },
  diya: {
    note: 'small clay oil lamp with a flame',
    carry: { target: { at: 'chest', dx: 0.42, dy: 0.28 }, hand: 'open' }, light: { color: [255, 176, 88], r: 640, k: 0.8, dx: 28, dy: -32, flicker: 0.12 },
    draw: (c, o) => {
      const x = o.hx + 6 * o.u, y = o.hy - 12 * o.u, f = 1 + 0.12 * noise1(o.t * 9) + 0.05 * Math.sin(o.t * 31);
      c.fillStyle = '#a0522d'; c.beginPath(); c.moveTo(x - 20 * o.u, y); c.quadraticCurveTo(x, y + 18 * o.u, x + 20 * o.u, y); c.quadraticCurveTo(x + 24 * o.u, y - 4 * o.u, x + 28 * o.u, y - 8 * o.u); c.lineTo(x - 20 * o.u, y - 2 * o.u); c.closePath(); c.fill();
      c.fillStyle = '#ffd56a'; c.beginPath(); c.moveTo(x + 22 * o.u, y - 8 * o.u); c.quadraticCurveTo(x + 12 * o.u, y - 20 * o.u, x + 22 * o.u, y - 36 * o.u * f); c.quadraticCurveTo(x + 32 * o.u, y - 20 * o.u, x + 22 * o.u, y - 8 * o.u); c.fill();
      blob(c, '#fff6d8', x + 22 * o.u, y - 15 * o.u, 3.5 * o.u, 6 * o.u);
    },
  },
  lantern: {
    note: 'hanging lantern',
    carry: { angles: [0.5, 0.6], hand: 'hold' }, behindHand: true, light: { color: [255, 190, 105], r: 760, k: 0.85, dx: 0, dy: 46, flicker: 0.05 },
    draw: (c, o) => {
      const x = o.hx, y = o.hy + 16 * o.u, sw = Math.sin(o.t * 2.1) * 0.08;
      c.save(); c.translate(x, y); c.rotate(sw);
      line(c, '#2b2b2b', 3 * o.u, [0, -14 * o.u, 0, 6 * o.u]);
      c.fillStyle = '#3d3a35'; c.fillRect(-16 * o.u, 6 * o.u, 32 * o.u, 6 * o.u); c.fillRect(-16 * o.u, 52 * o.u, 32 * o.u, 6 * o.u);
      c.fillStyle = 'rgba(255,205,120,0.85)'; c.fillRect(-13 * o.u, 12 * o.u, 26 * o.u, 40 * o.u);
      c.restore();
    },
  },
  flower: {
    note: 'a single flower',
    carry: { target: { at: 'chest', dx: 0.5, dy: 0.1 }, hand: 'hold' }, behindHand: true,
    draw: (c, o) => {
      const x = o.hx + 4 * o.u, y = o.hy - 50 * o.u; line(c, '#4f8a3c', 3 * o.u, [o.hx, o.hy, x, y]);
      for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; blob(c, o.color ?? '#f2c94c', x + Math.cos(a) * 9 * o.u, y + Math.sin(a) * 9 * o.u, 7 * o.u, 5 * o.u, a); }
      blob(c, '#c0563a', x, y, 5 * o.u);
    },
  },
};

/** Worn items (drawn as part of the body): listed for the script checker. */
export const WORN = ['bag', 'shawl', 'dupatta', 'glasses', 'bindi', 'earrings', 'topi', 'nose-ring', 'tilak', 'wrinkles', 'watch'];

export const propScale = (headRy: number) => clamp(headRy / 85, 0.5, 2);
// re-export for characters
export { limb };

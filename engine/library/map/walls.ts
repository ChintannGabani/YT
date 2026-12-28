// How a wall looks from its room. Every painter gets a face in metres (0,0 = top left) and the full wall height, even when the wall is cut lower.
import type { Ctx } from '../../src/draw.ts';
import { linear } from '../../src/draw.ts';
import { TAU, css, mixc, shade } from '../../src/util.ts';
import type { Brush } from './kit.ts';

/** shift = where this piece starts on the whole wall, so a pattern goes on from piece to piece. */
export type WallPaint = (c: Ctx, w: number, h: number, D: Brush, color: string, shift: number) => void;

const skirting = (c: Ctx, w: number, h: number, col: string, size = 0.1) => { c.fillStyle = css(shade(col, 0.5)); c.fillRect(0, h - size, w, size); c.fillStyle = 'rgba(255,240,215,0.28)'; c.fillRect(0, h - size, w, 0.014); };
const each = (w: number, shift: number, step: number, f: (x: number, i: number) => void) => { const s = ((shift % step) + step) % step; for (let x = -s, i = Math.floor(shift / step); x < w + step; x += step, i++) f(x, i); };

export const WALLS: Record<string, WallPaint> = {
  plain: (c, w, h, D, col, s) => { D.surface(c, 'plaster', col, w, h, s % 3 < 0 ? 0 : 0, 0); skirting(c, w, h, col); },
  /** Two colours with a line, as in many Indian homes, schools and offices. */
  dado: (c, w, h, D, col) => { D.surface(c, 'plaster', css(mixc(col, '#fff6e2', 0.6)), w, h); const y = h * 0.52; c.fillStyle = col; c.fillRect(0, y, w, h - y); c.fillStyle = css(shade(col, 0.62)); c.fillRect(0, y - 0.03, w, 0.045); skirting(c, w, h, col); },
  /** Raised frames, for halls and hotels. */
  panels: (c, w, h, D, col, s) => { D.surface(c, 'plaster', col, w, h); c.fillStyle = css(shade(col, 1.16)); c.fillRect(0, 0.03, w, 0.05); c.fillStyle = 'rgba(30,14,10,0.3)'; c.fillRect(0, 0.08, w, 0.02); each(w, s, 1.2, x => { const a = x + 0.12, b = 0.2, ww = 0.96, hh = h - 0.42; c.strokeStyle = 'rgba(30,14,10,0.34)'; c.lineWidth = 0.035; c.strokeRect(a, b, ww, hh); c.strokeStyle = 'rgba(255,242,214,0.5)'; c.lineWidth = 0.018; c.strokeRect(a + 0.025, b + 0.025, ww - 0.05, hh - 0.05); c.fillStyle = linear(c, 0, b, 0, b + hh, [[0, 'rgba(255,245,225,0.12)'], [1, 'rgba(30,10,20,0.1)']]); c.fillRect(a + 0.04, b + 0.04, ww - 0.08, hh - 0.08); }); skirting(c, w, h, col, 0.12); },
  /** Painted arches with flowers: haveli and wedding house. */
  haveli: (c, w, h, D, col, s) => {
    D.surface(c, 'plaster', css(mixc(col, '#fff1d6', 0.35)), w, h); const gold = '#d9a441', red = '#a8322a', leaf = '#3f7a5a'; c.fillStyle = red; c.fillRect(0, 0, w, 0.07); c.fillStyle = gold; c.fillRect(0, 0.07, w, 0.03);
    each(w, s, 0.16, x => { c.fillStyle = gold; c.beginPath(); c.arc(x + 0.08, 0.1, 0.045, 0, Math.PI); c.fill(); });
    each(w, s, 1.5, (x, i) => { const m = x + 0.75, r = 0.46, y = 0.62, b = h - 0.16; c.beginPath(); c.moveTo(m - r, b); c.lineTo(m - r, y); for (let k = 0; k < 5; k++) { const a0 = Math.PI + k * Math.PI / 5, a1 = a0 + Math.PI / 5, q = (a0 + a1) / 2; c.quadraticCurveTo(m + Math.cos(q) * r * 1.13, y + Math.sin(q) * r * 0.98, m + Math.cos(a1) * r, y + Math.sin(a1) * r * 0.86); } c.lineTo(m + r, b); c.closePath(); c.fillStyle = css(i % 2 ? mixc(col, '#7a2f2a', 0.55) : mixc(col, '#24564e', 0.6)); c.fill(); c.strokeStyle = gold; c.lineWidth = 0.035; c.stroke(); c.strokeStyle = 'rgba(40,14,8,0.5)'; c.lineWidth = 0.012; c.stroke();
      c.strokeStyle = leaf; c.lineWidth = 0.022; c.beginPath(); c.moveTo(m, b - 0.02); c.lineTo(m, y - 0.02); c.stroke(); for (const [dx, dy] of [[-0.14, 0.18], [0.14, 0.26], [-0.12, 0.38]]) { c.beginPath(); c.moveTo(m, b - dy + 0.05); c.quadraticCurveTo(m + dx * 0.6, b - dy, m + dx, b - dy - 0.05); c.stroke(); c.fillStyle = '#f1d9a0'; c.beginPath(); c.arc(m + dx, b - dy - 0.06, 0.035, 0, TAU); c.fill(); } c.fillStyle = '#f3b63f'; for (let k = 0; k < 6; k++) { c.beginPath(); c.ellipse(m + Math.cos(k) * 0.055, y + Math.sin(k) * 0.055, 0.045, 0.028, k, 0, TAU); c.fill(); } c.fillStyle = red; c.beginPath(); c.arc(m, y, 0.032, 0, TAU); c.fill(); });
    skirting(c, w, h, red, 0.13);
  },
  /** Shiny tiles, for kitchens and bathrooms. */
  tiles: (c, w, h, D, col, s) => { D.surface(c, 'plaster', '#efe8d8', w, h); const y0 = h * 0.26, a = 0.2; c.fillStyle = css(shade(col, 0.66)); c.fillRect(0, y0, w, h - y0); for (let y = y0, j = 0; y < h; y += a, j++) each(w, s, a, (x, i) => { c.fillStyle = css(shade(col, (i * 7 + j * 3) % 5 === 0 ? 0.9 : 1)); c.fillRect(x + 0.007, y + 0.007, a - 0.014, a - 0.014); c.fillStyle = 'rgba(255,255,255,0.3)'; c.fillRect(x + 0.02, y + 0.02, a * 0.5, 0.012); }); c.fillStyle = css(shade(col, 0.5)); c.fillRect(0, y0 - 0.03, w, 0.04); },
  /** Small flowers on paper, for bedrooms. */
  flowers: (c, w, h, D, col, s) => { D.surface(c, 'plaster', col, w, h); const a = 0.34; for (let y = 0.12, j = 0; y < h; y += a * 0.8, j++) each(w, s + (j % 2 ? a / 2 : 0), a, x => { c.fillStyle = 'rgba(150,40,50,0.5)'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(x + 0.1 + Math.cos(k * 1.257) * 0.028, y + Math.sin(k * 1.257) * 0.028, 0.02, 0, TAU); c.fill(); } c.fillStyle = 'rgba(255,226,140,0.8)'; c.beginPath(); c.arc(x + 0.1, y, 0.014, 0, TAU); c.fill(); c.strokeStyle = 'rgba(60,96,60,0.55)'; c.lineWidth = 0.012; c.beginPath(); c.moveTo(x + 0.1, y + 0.04); c.lineTo(x + 0.08, y + 0.12); c.stroke(); }); c.fillStyle = css(shade(col, 0.7)); c.fillRect(0, h * 0.62, w, 0.03); D.surface(c, 'wood', '#8a5a36', w, h * 0.38 - 0.03, 0, 0); skirting(c, w, h, '#8a5a36'); },
  brick: (c, w, h, D, col) => { D.surface(c, 'bricks', col, w, h); skirting(c, w, h, col); },
  wood: (c, w, h, D, col, s) => { D.surface(c, 'wood', col, w, h); each(w, s, 0.5, x => { c.fillStyle = 'rgba(20,8,4,0.35)'; c.fillRect(x, 0, 0.02, h); }); skirting(c, w, h, col); },
  /** Outside of a grand house: stone blocks with a band. */
  stone: (c, w, h, D, col, s) => { D.surface(c, 'plaster', col, w, h); const b = 0.3; for (let y = 0.12, j = 0; y < h; y += b, j++) { c.fillStyle = 'rgba(60,36,20,0.22)'; c.fillRect(0, y, w, 0.014); each(w, s + (j % 2 ? 0.35 : 0), 0.7, x => { c.fillStyle = 'rgba(60,36,20,0.2)'; c.fillRect(x, y, 0.014, b); }); } c.fillStyle = css(shade(col, 1.15)); c.fillRect(0, 0, w, 0.1); c.fillStyle = 'rgba(40,20,10,0.35)'; c.fillRect(0, 0.1, w, 0.02); skirting(c, w, h, col, 0.14); },
};

// Everything that is written on the screen in the clay drawing.
//   title      the name of the story, scratched with a finger through old wall paint. A lantern goes past it, then it goes out
//   captions   a word comes when it is spoken, never before: a text that runs ahead spoils the fright. The dead speak in grey
//   cards      "time" (clock time and place), "word" (chalk on the wall), "letter" (old paper)   |   the end card: one question
import { loadImage } from '@napi-rs/canvas';
import { glow, linear, newCanvas, radial, resetCtx, type Canvas, type Ctx } from '../../src/draw.ts';
import { captionPages, loadFonts } from '../../src/text.ts';
import type { EndCard, Format, TimedLine } from '../../src/types.ts';
import { clamp, easeOut, fbm, hashStr, lerp, prog, rng, smooth } from '../../src/util.ts';
import { Film, blur3, thing } from './film.ts';
import { burn } from './light.ts';
import type { Card } from './scene.ts';
import { lin, net, type Mat } from './shape.ts';
import { ownSurface, field, surface, type Surface } from './surface.ts';
void loadImage;

export const SKIN = { text: '#f1e6cf', lamp: '#ffb54a', dead: '#9fb0b8', chalk: '#e6ddca', paper: '#cdbb93', ink: '#33261f', wall: 'plaster-title', under: '#4a3a30' };
export type Skin = typeof SKIN;
type Caps = { size: number; style: string; color: string; highlight: string };

/** Words as if somebody rubbed chalk or a finger over a rough wall: holes in the strokes, a new hand every few pictures. */
const rubbed = new Map<string, Canvas>();
function rub(text: string, font: string, px: number, color: string, hand: number): Canvas {
  const key = `${text}|${font}|${px}|${color}|${hand}`, had = rubbed.get(key); if (had) return had; const probe = newCanvas(8, 8).getContext('2d'); probe.font = `${px}px ${font}, StudioLatin`; const w = Math.ceil(probe.measureText(text).width + px * 0.9), h = Math.ceil(px * 2.1), cv = newCanvas(w, h), c = cv.getContext('2d'), r = rng(`${text}|${hand}`);
  c.font = probe.font; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = color; for (let i = 0; i < 3; i++) { c.globalAlpha = i ? 0.45 : 0.95; c.fillText(text, w / 2 + (r() - 0.5) * px * 0.035, h * 0.68 + (r() - 0.5) * px * 0.035); }
  c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; for (let i = 0; i < w * h / 90; i++) { const x = r() * w, y = r() * h, q = Math.pow(r(), 4) * px * 0.02 + 0.45; c.globalAlpha = 0.35 + r() * 0.65; c.beginPath(); c.ellipse(x, y, q * (1 + r() * 2.4), q, 0.35 + r() * 0.3, 0, 7); c.fill(); } if (rubbed.size > 60) rubbed.clear(); rubbed.set(key, cv); return cv;
}
const rowsOf = (c: Ctx, text: string, max: number): string[] => text.split('\n').flatMap(q => { const out: string[] = []; let cur = ''; for (const w of q.split(/\s+/)) { const n = cur ? `${cur} ${w}` : w; if (cur && c.measureText(n).width > max) { out.push(cur); cur = w; } else cur = n; } out.push(cur); return out; });

export class Words {
  private W: number; private H: number; private short: boolean; private k: number; private skin: Skin;
  constructor(W: number, H: number, format: Format, skin: Partial<Skin> = {}) { loadFonts(); this.W = W; this.H = H; this.short = format === 'short'; this.k = this.short ? W / 1080 : H / 1080; this.skin = { ...SKIN, ...skin }; }
  private open(c: Ctx) { c.save(); c.setTransform(this.k, 0, 0, this.k, 0, 0); return [this.W / this.k, this.H / this.k] as const; }

  caption(c: Ctx, format: Format, s: Caps, line: TimedLine, t: number, dead: boolean) {
    const px = s.size * (this.short ? 1.3 : 1.06), page = captionPages(line, format, px).find(p => t >= p.start && t < p.end); if (!page) return; const [w] = this.open(c), lh = px * 1.42, y0 = (this.short ? 1390 : 982) - (page.lines.length - 1) * lh, out = 1 - prog(t, page.end - 0.1, page.end); c.font = `600 ${px}px StudioSans, StudioLatin`; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const sp = c.measureText(' ').width, hand = Math.floor(t * 8);
    page.lines.forEach((ws, i) => { const wide = ws.map(q => c.measureText(q.w).width), total = wide.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); let x = w / 2 - total / 2; const y = y0 + i * lh; for (const pass of [0, 1]) { x = w / 2 - total / 2; ws.forEach((q, j) => {
      const a = smooth((t - q.start + 0.06) / 0.1) * out, now = s.style === 'word' && t >= q.start - 0.03 && t < q.end + 0.03; if (a > 0) { const dx = dead ? fbm(hand * 1.7 + j, 3) * px * 0.035 : 0, dy = dead ? fbm(hand * 1.3 + j, 7) * px * 0.05 : (1 - a) * px * 0.1; c.globalAlpha = a * (dead ? 0.92 : 1); if (!pass) { c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = px * 0.32 * this.k; c.strokeStyle = 'rgba(8,7,9,0.62)'; c.lineWidth = px * 0.13; c.strokeText(q.w, x + dx, y + dy); c.shadowBlur = 0; } else { c.fillStyle = dead ? this.skin.dead : now ? s.highlight : s.color; c.fillText(q.w, x + dx, y + dy); } } x += wide[j] + sp;
    }); } }); c.restore();
  }

  card(c: Ctx, q: Card, t: number) {
    const u = t - q.t0, D = q.t1 - q.t0; if (u < 0 || u > D) return; const { text = '', sub, y } = q.a, a = smooth(u / 0.25) * smooth((D - u) / 0.3), [w, h] = this.open(c), S = this.skin; c.globalAlpha = a;
    if (q.kind === 'time') {
      const px = this.short ? 104 : 96, X = w * (this.short ? 0.08 : 0.055), Y = h * (typeof y === 'number' ? y : this.short ? 0.13 : 0.15), g = easeOut(u / 0.5); c.fillStyle = linear(c, 0, 0, w * 0.46, 0, [[0, 'rgba(5,6,9,0.62)'], [1, 'rgba(5,6,9,0)']]); c.fillRect(0, Y - px * 1.25, w * 0.46 * g, px * (sub ? 2.35 : 1.75)); c.fillStyle = S.lamp; c.fillRect(X - 26, Y - px * 0.82, 7, px * (sub ? 1.55 : 0.98) * g); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.shadowColor = 'rgba(0,0,0,0.8)'; c.shadowBlur = 16 * this.k; c.font = `${px}px StudioDisplay, StudioLatin`; c.fillStyle = S.text; c.globalAlpha = a * smooth((u - 0.12) / 0.3); c.fillText(text, X, Y); if (sub) { c.font = `600 ${px * 0.42}px StudioSans, StudioLatin`; c.fillStyle = S.lamp; c.globalAlpha = a * smooth((u - 0.35) / 0.35); c.fillText(sub, X, Y + px * 0.66); }
    } else if (q.kind === 'word') {
      let px = this.short ? 170 : 190; const aside = !this.short && (q.a.side === 'left' || q.a.side === 'right') ? q.a.side : null, X = w * (aside === 'left' ? 0.3 : aside === 'right' ? 0.7 : 0.5), most = w * (aside ? 0.48 : 0.82); c.font = `${px}px StudioHand, StudioLatin`; const m = c.measureText(text).width; if (m > most) px *= most / m; px = Math.round(px); const im = rub(text, 'StudioHand', px, S.chalk, Math.floor(t * 5) % 3), Y = h * (typeof y === 'number' ? y : this.short ? 0.24 : 0.26), z = 1 + 0.035 * u / D; c.fillStyle = radial(c, X, Y, 0, w * 0.4, [[0, 'rgba(4,4,7,0.55)'], [1, 'rgba(4,4,7,0)']]); c.save(); c.translate(0, Y * 0.62); c.scale(1, 0.38); c.fillRect(0, -h, w, h * 4); c.restore(); c.translate(X, Y); c.rotate(-0.02); c.scale(z, z); c.beginPath(); c.rect(-im.width / 2, -im.height, im.width * easeOut(u / 0.55), im.height * 2); c.clip(); c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 22 * this.k; c.drawImage(im, -im.width / 2, -im.height * 0.55); if (sub) { c.shadowBlur = 10 * this.k; c.font = `600 ${px * 0.27}px StudioSans, StudioLatin`; c.textAlign = 'center'; c.fillStyle = S.lamp; c.fillText(sub, 0, px * 0.86); }
    } else {
      const px = this.short ? 58 : 50, pw = this.short ? w * 0.8 : w * 0.4; c.font = `${px}px StudioHand, StudioLatin`; const rows = rowsOf(c, text, pw - px * 2.2), ph = px * (rows.length * 1.62 + (sub ? 1.7 : 0) + 1.9), side = q.a.side, X = this.short ? w / 2 : w * (side === 'left' ? 0.27 : side === 'center' ? 0.5 : 0.73), Y = h * (typeof y === 'number' ? y : this.short ? 0.34 : 0.45), im = paper(Math.round(pw), Math.round(ph), hashStr(text), S), come = easeOut(u / 0.45); c.translate(X, Y + (1 - come) * 70); c.rotate(-0.028 + (1 - come) * 0.05); c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 34 * this.k; c.shadowOffsetY = 14 * this.k; c.drawImage(im, -pw / 2, -ph / 2); c.shadowColor = 'transparent'; c.fillStyle = S.ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let yy = -ph / 2 + px * 1.75; if (sub) { c.font = `600 ${px * 0.62}px StudioSans, StudioLatin`; c.globalAlpha = a * 0.75; c.fillText(sub, -pw / 2 + px * 1.1, yy - px * 0.2); yy += px * 1.55; c.globalAlpha = a; c.font = `${px}px StudioHand, StudioLatin`; }
      const show = clamp((u - 0.35) / Math.min(1.6, D * 0.45)) * rows.length; rows.forEach((r, i) => { const g = clamp(show - i); if (g <= 0) return; c.save(); c.beginPath(); c.rect(-pw / 2, yy + i * px * 1.62 - px * 1.3, px * 1.1 + (c.measureText(r).width + px * 0.4) * g, px * 1.9); c.clip(); c.globalAlpha = a * 0.92; c.fillText(r, -pw / 2 + px * 1.1, yy + i * px * 1.62); c.restore(); });
    }
    c.restore();
  }

  /** The last seconds: the picture sinks into the dark, a lamp breathes, one question stays. */
  end(c: Ctx, card: EndCard, t: number, dur: number) {
    if (t < 0) return; const [w, h] = this.open(c), a = smooth(t / 0.6), S = this.skin, mid = h * (this.short ? 0.34 : 0.36); c.fillStyle = `rgba(4,4,7,${0.74 * a})`; c.fillRect(0, 0, w, h); c.globalAlpha = a * (1 - smooth(prog(t, dur - 0.4, dur))); c.save(); c.globalCompositeOperation = 'lighter'; glow(c, w / 2, mid, w * 0.42, [150, 82, 30], 0.2 + 0.04 * fbm(t * 3, 2)); c.restore();
    let px = this.short ? 104 : 108; c.font = `${px}px StudioTitle, StudioLatin`; let rows = rowsOf(c, card.text, w * 0.8); if (rows.length > 3) { px *= 0.75; c.font = `${px}px StudioTitle, StudioLatin`; rows = rowsOf(c, card.text, w * 0.84); } c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.shadowColor = 'rgba(0,0,0,0.9)'; c.shadowBlur = 24 * this.k; c.fillStyle = S.text; const g0 = c.globalAlpha;
    rows.forEach((r, i) => { c.globalAlpha = g0 * smooth((t - 0.35 - i * 0.28) / 0.6); c.fillText(r, w / 2, mid + (i - (rows.length - 1) / 2) * px * 1.42 + px * 0.3); }); if (card.sub) { c.globalAlpha = g0 * smooth((t - 1.1) / 0.6); c.font = `600 ${px * 0.4}px StudioSans, StudioLatin`; c.fillStyle = S.lamp; c.fillText(card.sub, w / 2, mid + rows.length * px * 0.71 + px * 1.05); } c.restore();
  }
}
const papers = new Map<string, Canvas>();
/** An old sheet: torn edge, folds, brown corners. */
function paper(w: number, h: number, seed: number, S: Skin): Canvas {
  const key = `${w}|${h}|${seed}`, had = papers.get(key); if (had) return had; const cv = newCanvas(w, h), c = cv.getContext('2d'), r = rng(seed), edge: [number, number][] = [], step = 11, go = (x0: number, y0: number, x1: number, y1: number, nx: number, ny: number) => { const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / step); for (let i = 0; i < n; i++) { const d = 3 + r() * 5 + (r() < 0.05 ? r() * 12 : 0); edge.push([lerp(x0, x1, i / n) + nx * d, lerp(y0, y1, i / n) + ny * d]); } }; go(0, 0, w, 0, 0, 1); go(w, 0, w, h, -1, 0); go(w, h, 0, h, 0, -1); go(0, h, 0, 0, 1, 0); c.beginPath(); edge.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.closePath(); c.fillStyle = S.paper; c.fill(); c.globalCompositeOperation = 'source-atop';
  c.fillStyle = radial(c, w * 0.45, h * 0.45, Math.min(w, h) * 0.2, Math.hypot(w, h) * 0.6, [[0, 'rgba(120,80,40,0)'], [1, 'rgba(92,56,24,0.5)']]); c.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { c.fillStyle = r() < 0.5 ? 'rgba(255,245,214,0.09)' : 'rgba(96,62,30,0.1)'; c.beginPath(); c.ellipse(r() * w, r() * h, 1 + r() * 16, 1 + r() * 5, r() * 3, 0, 7); c.fill(); } for (const x of [w * (0.48 + r() * 0.06)]) { c.fillStyle = linear(c, x - 12, 0, x + 12, 0, [[0, 'rgba(80,50,24,0)'], [0.48, 'rgba(80,50,24,0.28)'], [0.52, 'rgba(255,246,220,0.32)'], [1, 'rgba(255,246,220,0)']]); c.fillRect(x - 12, 0, 24, h); } papers.set(key, cv); return cv;
}

// ------------------------------------------------------------------ the title
/** The wall with the name of the story. It is a real surface in the light of a real lamp, so every title looks the same way made and never the same. */
export class Title {
  private film: Film; private wall; private W: number; private H: number; private short: boolean;
  constructor(W: number, H: number, format: Format, text: string, sub: string | undefined, skin: Partial<Skin> = {}) {
    loadFonts(); this.W = W; this.H = H; this.short = format === 'short'; const S = 2048, M = 3, s = { ...SKIN, ...skin }, map = new Map<string, Surface>(), old = surface(s.wall), O = old.levels[0], cv = newCanvas(S, S), c = cv.getContext('2d'), seen = this.short ? 0.34 : 0.66; c.fillStyle = '#000'; c.fillRect(0, 0, S, S);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const lim = S * seen * 0.86, face = (q: number) => { c.font = `${q}px StudioDisplay, StudioLatin`; }, wide1 = (list: string[]) => Math.max(...list.map(r => c.measureText(r).width)), top = this.short ? 190 : 320, two = this.short ? 175 : 235; face(top); let rows = [text], px = Math.min(top, top * lim / wide1(rows)); if (px < two * 0.86) { let q = two; for (; q > 60; q -= 6) { face(q); rows = rowsOf(c, text, lim); if (rows.length <= (this.short ? 4 : 2) && wide1(rows) <= lim) break; } px = q; } face(px); const y0 = S / 2 + px * 0.24 - (rows.length - 1) * px * 0.62 - (sub ? px * 0.16 : 0); rows.forEach((r, i) => { c.save(); c.translate(S / 2, y0 + i * px * 1.24); c.rotate(-0.012); c.fillText(r, 0, 0); c.restore(); });
    const under = newCanvas(S, S), u = under.getContext('2d'); u.fillStyle = '#000'; u.fillRect(0, 0, S, S); if (sub) { u.fillStyle = '#fff'; u.textAlign = 'center'; let q = px * (this.short ? 0.36 : 0.25); u.font = `600 ${q}px StudioSans, StudioLatin`; const m = u.measureText(sub).width; if (m > lim) { q *= lim / m; u.font = `600 ${q}px StudioSans, StudioLatin`; } u.fillText(sub, S / 2, y0 + (rows.length - 1) * px * 1.24 + px * 0.72); }
    const A = c.getImageData(0, 0, S, S).data, B = u.getImageData(0, 0, S, S).data, soft = new Float32Array(S * S * 3); for (let i = 0; i < S * S; i++) soft[i * 3] = soft[i * 3 + 1] = A[i * 4] / 255; blur3(soft, S, S, 5); const wide = new Float32Array(S * S * 3); for (let i = 0; i < S * S; i++) wide[i * 3] = A[i * 4] / 255; blur3(wide, S, S, 14);
    const scratch = field(S, 40, 5, 4, 180), lumps = field(S, 26, 8, 4), col = new Float32Array(S * S * 3), hh = new Float32Array(S * S), un = [parseInt(s.under.slice(1, 3), 16), parseInt(s.under.slice(3, 5), 16), parseInt(s.under.slice(5, 7), 16)].map(lin), k = O.S / S;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) { const o = (Math.floor(y * k) * O.S + Math.floor(x * k)) * 5, e = soft[i * 3] + scratch[i] * 0.2 + lumps[i] * 0.16, cut = smooth((e - 0.42) / 0.16), rim = smooth((wide[i * 3] - 0.1) / 0.25) * (1 - cut), n = 0.8 + 0.35 * lumps[i] + 0.25 * scratch[i], thin = B[i * 4] / 255 * (0.75 + 0.5 * scratch[i]); for (let q = 0; q < 3; q++) col[i * 3 + q] = Math.max(0.002, lerp(lerp(lin(O.d[o + q]) * (1 + rim * 0.35), un[q] * n, cut), 0.05 - q * 0.012, clamp(thin) * 0.85)); hh[i] = -cut * (0.95 + 0.3 * scratch[i]) + rim * 0.5 + lumps[i] * 0.1 + (O.d[o + 3] - 128) * 0.0012; }
    map.set('title-wall', ownSurface(S, M, 0.019, col, hh)); this.film = new Film(W, H, map, 256); const mat: Mat = { id: 'title-wall', tex: 'title-wall', rough: 0.85, spec: 0.03, wrap: 0.05 }, m = net(24, 24, (a, b) => [(a - 0.5) * M, (b - 0.5) * M, 0.012 * fbm(a * 5 + b * 3, 4)], mat, '#ffffff'); m.uv = new Float32Array(m.p.length / 3 * 2); for (let i = 0; i < m.p.length / 3; i++) { m.uv[i * 2] = m.p[i * 3] + M / 2; m.uv[i * 2 + 1] = M / 2 - m.p[i * 3 + 1]; } this.wall = thing(m);
  }
  /** One picture: a lantern comes from the left, goes past the words, stays a moment, and goes out. */
  frame(t: number, dur: number): Uint8ClampedArray {
    const go = smooth(prog(t, 0.05, dur * 0.62)), out = 1 - smooth(prog(t, dur - 0.42, dur - 0.12)), on = smooth(t / 0.3) * out * (t > dur - 0.62 && t < dur - 0.52 ? 0.55 : 1), half = this.short ? 0.36 : 0.85, x = lerp(-half * 1.25, half * 0.42, go), y = this.short ? -0.16 : -0.27, fov = this.short ? 38 : 24, z = 2.72 - 0.16 * t / dur;
    const l = burn({ id: 't', kind: 'flame', at: [x, y, 0.3], color: '#ffb877', power: 0.3, haze: 0.4, reach: 6 }, on, t, 3); return this.film.frame({ things: [this.wall], still: 1, key: 'title', lamps: [{ ...l, soft: 0.1, shadow: false }], air: { sky: [0.004 * on, 0.007 * on, 0.011 * on], ground: [0.004 * on, 0.004 * on, 0.005 * on], fog: [0, 0, 0], dense: 0, back: [0, 0, 0] }, lens: { at: [0, 0.01, z], look: [0, 0, 0], fov, focus: z, blur: 0 }, grade: { exposure: 1.75, cold: [0.86, 1, 1.14], warm: [1.05, 1, 0.92], contrast: 0.3, color: 0.95, glow: 0.1, vignette: 0.8 } });
  }
}
export { resetCtx };

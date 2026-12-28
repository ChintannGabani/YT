// Words in the ink style: captions, the title, strong words, place boxes and the end question. All inside the part of a
// vertical picture that YouTube does not cover with its own buttons (1080 x 1920: x 48 to 887, y 288 to 1247).
import type { Ctx } from '../../src/draw.ts';
import type { EndCard, Format, TimedLine } from '../../src/types.ts';
import type { Settings } from '../../src/film.ts';
import { captionPages, type CardSpec } from '../../src/text.ts';
import { backOut, clamp, css, easeOut, mixc, prog, smooth } from '../../src/util.ts';
import type { InkPalette } from './palette.ts';
import { Pen, type Line, type Pt } from './pen.ts';

const heavy = (c: Ctx, px: number, w = 800) => { c.font = `${w} ${px}px StudioSans, StudioLatin`; };
const fit = (c: Ctx, text: string, px: number, max: number) => { heavy(c, px); const w = c.measureText(text).width; return w > max ? px * max / w : px; };
const begin = (c: Ctx, W: number, H: number, f: Format) => { const k = f === 'short' ? W / 1080 : H / 1080; c.save(); c.scale(k, k); return { k, w: W / k, h: H / k }; };
const pen = (c: Ctx, pal: InkPalette) => new Pen(c, { scale: 1, weight: 1.6, ink: pal.K });

/** A quiet title on the sky, with the gold line and flame of the channel. */
export function filmTitle(c: Ctx, W: number, H: number, text: string, t: number, duration: number, y = 0.25) {
  if (t < 0 || t >= duration) return;
  const reveal = smooth(clamp(t / 0.26));
  c.save();
  c.globalAlpha = reveal * smooth(clamp((duration - t) / 0.22));
  const shade = c.createLinearGradient(0, 0, 0, H * (y + 0.18));
  shade.addColorStop(0, '#0a091ad9');
  shade.addColorStop(0.58, '#130b20db');
  shade.addColorStop(1, '#160e2100');
  c.fillStyle = shade;
  c.fillRect(0, 0, W, H * (y + 0.18));
  c.translate(W / 2, H * y);
  const scale = Math.min(W / 1080, H / 1080);
  c.scale(scale, scale);
  c.font = '138px StudioTitle';
  const size = 138 * Math.min(1, 819 / c.measureText(text).width);
  c.font = `${size}px StudioTitle`;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.shadowColor = '#09061b';
  c.shadowBlur = 14 * scale;
  const gold = c.createLinearGradient(0, -size, 0, size * 0.4);
  gold.addColorStop(0, '#fff9dc');
  gold.addColorStop(0.63, '#ffe6a4');
  gold.addColorStop(1, '#ed9b42');
  c.fillStyle = gold;
  c.fillText(text, 0, size * 0.32 + (1 - reveal) * 16);
  c.fillStyle = '#ffca69';
  const length = 238 * smooth(clamp(t / 0.49));
  c.fillRect(-length - 22, size * 0.72, length, 3);
  c.fillRect(22, size * 0.72, length, 3);
  c.translate(0, size * 0.72);
  c.shadowColor = '#ff7c24';
  c.shadowBlur = 22 * scale;
  c.beginPath();
  c.moveTo(3 * Math.sin(t * 9), -19);
  c.bezierCurveTo(26, 21, -24, 19, 0, -19);
  c.fill();
  c.restore();
}
/** Fat letters with a black outline and a hard shadow. */
function letters(c: Ctx, text: string, x: number, y: number, px: number, fill: string, pal: InkPalette, o: { out?: number; drop?: number; dropC?: string } = {}) {
  heavy(c, px); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const w = px * (o.out ?? 0.2), d = px * (o.drop ?? 0.07); c.strokeStyle = pal.K; c.lineWidth = w; if (d) { c.strokeText(text, x + d, y + d); c.fillStyle = o.dropC ?? pal.K; c.fillText(text, x + d, y + d); } c.strokeText(text, x, y); c.fillStyle = fill; c.fillText(text, x, y);
}
/** A band of brush strokes that is painted from left to right. */
function band(c: Ctx, p: Pen, x: number, y: number, w: number, h: number, k: number, color: string, seed: string) {
  p.seed(seed, true); const n = 7; for (let i = 0; i < n; i++) { const yy = y - h / 2 + h * (i + 0.5) / n, a = x - w / 2 - 30 + p.rnd() * 50, b = x + w / 2 + 34 - p.rnd() * 54, e = a + (b - a) * clamp(k * 1.35 - i * 0.05), th = h / n * 1.9; if (e - a > 4) p.brush(p.curve([[a, yy + 4], [(a + e) / 2, yy - 3], [e, yy + (p.rnd() - 0.5) * 8]], false), t => th * Math.min(1, t / 0.03 + 0.4) * Math.min(1, (1 - t) / 0.06 + 0.15), color, 0.05); } void c;
}

export function inkCaption(c: Ctx, W: number, H: number, format: Format, s: Settings['captions'], line: TimedLine, t: number, pal: InkPalette) {
  const size = format === 'short' ? s.size * 1.26 : s.size, page = captionPages(line, format, size).find(p => t >= p.start && t < p.end); if (!page) return; const { w } = begin(c, W, H, format), lh = size * 1.46, y0 = (format === 'short' ? 1218 : 968) - (page.lines.length - 1) * lh, pop = backOut(prog(t, page.start, page.start + 0.14));
  c.globalAlpha = Math.min(1, prog(t, page.start, page.start + 0.06), 1 - prog(t, page.end - 0.06, page.end)); heavy(c, size, 750); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; const mid = w / 2, sp = c.measureText(' ').width; c.translate(mid, y0); c.scale(0.94 + 0.06 * pop, 0.94 + 0.06 * pop); c.translate(-mid, -y0);
  page.lines.forEach((ws, i) => {
    const wd = ws.map(q => c.measureText(q.w).width), total = wd.reduce((a, b) => a + b, 0) + sp * (ws.length - 1), y = y0 + i * lh; let x = mid - total / 2; ws.forEach((q, j) => { c.strokeStyle = pal.K; c.lineWidth = size * 0.27; c.strokeText(q.w, x, y); c.strokeText(q.w, x + size * 0.05, y + size * 0.06); x += wd[j] + sp; });
    x = mid - total / 2; ws.forEach((q, j) => { c.fillStyle = s.style === 'word' && t >= q.start - 0.03 && t < q.end + 0.03 ? '#ffc53d' : '#fff8e6'; c.fillText(q.w, x, y); x += wd[j] + sp; });
  }); c.restore();
}

export function inkTitle(c: Ctx, W: number, H: number, format: Format, text: string, sub: string | undefined, t: number, dur: number, pal: InkPalette, at?: number) {
  const out = smooth(prog(t, dur - 0.3, dur - 0.02)); if (out >= 1) return; const { w, h } = begin(c, W, H, format), y = h * (format === 'short' ? Math.max(0.235, at ?? 0.26) : at ?? 0.3), p = pen(c, pal), px = fit(c, text, format === 'short' ? 176 : 180, w * 0.8), tw = c.measureText(text).width; c.globalAlpha = 1 - out;
  c.save(); c.translate(w / 2, y); c.rotate(-0.035); band(c, p, 0, -px * 0.06, tw + px * 0.9, px * 1.72, easeOut(prog(t, 0.02, 0.4)), pal.K, 'title'); const s = prog(t, 0.26, 0.5), k = 1 + 0.7 * (1 - easeOut(s)); if (s > 0) { c.globalAlpha *= clamp(s * 3); c.scale(k, k); letters(c, text, 0, px * 0.28, px, pal.paper, pal, { out: 0.16, drop: 0.055, dropC: pal.accent }); } c.restore();
  if (sub) { const g = easeOut(prog(t, 0.7, 1.0)); if (g > 0) { const q = fit(c, sub, 46, w * 0.7), sw = c.measureText(sub).width; c.save(); c.translate(w / 2, y + px * 1.24); c.rotate(-0.02); c.scale(g, 1); box(c, pal, -sw / 2 - 28, -q * 0.86, sw + 56, q * 1.62, pal.glow[3]); heavy(c, q, 700); c.textAlign = 'center'; c.fillStyle = pal.K; c.fillText(sub, 0, q * 0.32); c.restore(); } }
  c.restore();
}
/** A comic box: flat paper, black line, hard black shadow. */
function box(c: Ctx, pal: InkPalette, x: number, y: number, w: number, h: number, fill: string) {
  c.fillStyle = pal.K; c.fillRect(x + 9, y + 9, w, h); const p = pen(c, pal), q: Line = p.curve([[x, y, 1], [x + w, y, 1], [x + w, y + h, 1], [x, y + h, 1]] as Pt[]); p.fill(q, fill); p.seed(`box${Math.round(w)}`, true); p.outline(q, 4.4);
}

export function inkCard(c: Ctx, W: number, H: number, format: Format, card: CardSpec, t: number, dur: number, pal: InkPalette) {
  let text = card.text ?? ''; if (!text) return; const { w, h } = begin(c, W, H, format), out = smooth(prog(t, dur - 0.16, dur)), style = card.style ?? 'word', short = format === 'short', p = pen(c, pal); c.globalAlpha = 1 - out;
  if (style === 'place') {   // the box in the corner of a comic picture
    const px = short ? 60 : 52; heavy(c, px); const tw = c.measureText(text).width; heavy(c, px * 0.64, 600); const s2 = card.sub ? c.measureText(card.sub).width : 0, bw = Math.max(tw, s2) + 62, bh = px * (card.sub ? 2.42 : 1.6), x = w * 0.06, y = short ? Math.max(300, h * (card.y ?? 0.16)) : h * (card.y ?? 0.08), g = backOut(prog(t, 0, 0.26)); c.translate(x, y); c.rotate(-0.018); c.scale(g, 1);
    box(c, pal, 0, 0, bw, bh, pal.glow[3]); heavy(c, px); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillStyle = pal.K; c.fillText(text, 30, px * 1.1); if (card.sub) { heavy(c, px * 0.64, 600); c.fillStyle = css(mixc(pal.accent, pal.K, 0.25)); c.fillText(card.sub, 30, px * 1.98); } c.restore(); return;
  }
  if (style === 'number') { const m = /^([^\d०-९]*)([\d०-९][\d०-९,]*)(.*)$/.exec(text); if (m) { const hi = /[०-९]/.test(m[2]), n = Number(m[2].replace(/,/g, '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))), now = Math.round(n * easeOut(prog(t, 0.05, 0.7))), s = m[2].includes(',') ? now.toLocaleString('en-IN') : String(now); text = `${m[1]}${hi ? s.replace(/\d/g, d => '०१२३४५६७८९'[+d]) : s}${m[3]}`; } }
  const px = fit(c, text, short ? 142 : 124, w * 0.74), tw = c.measureText(text).width, pop = backOut(prog(t, 0, 0.22)), y = short ? Math.max(390, h * (card.y ?? 0.22)) : h * (card.y ?? 0.2); c.translate(w * (card.x ?? 0.5), y);
  if (/!$/.test(text)) {   // a shout: the star with points
    c.scale(0.5 + 0.5 * pop, 0.5 + 0.5 * pop); c.rotate(-0.04); p.seed('star', true); const n = 17, P: Line = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * 6.283, r = i % 2 ? 1 : 1.32 + p.rnd() * 0.2; P.push([Math.cos(a) * (tw * 0.6 + 30) * r, -px * 0.02 + Math.sin(a) * px * 0.95 * r]); } p.fill(P.map(q => [q[0] + 10, q[1] + 10]), pal.K); p.fill(P, pal.paper); p.outline(P, 5.5); letters(c, text, 0, px * 0.32, px, pal.accent, pal, { out: 0.13, drop: 0 }); c.restore(); return;
  }
  c.rotate(-0.03); band(c, p, 0, card.sub ? px * 0.26 : -px * 0.02, tw + px * 0.8, px * (card.sub ? 2.3 : 1.66), easeOut(prog(t, 0, 0.2)), pal.K, 'word'); c.scale(0.8 + 0.2 * pop, 0.8 + 0.2 * pop); c.globalAlpha *= clamp(prog(t, 0.06, 0.14)); letters(c, text, 0, px * 0.32, px, style === 'question' ? pal.glow[3] : pal.paper, pal, { out: 0.1, drop: 0.05, dropC: pal.accent }); if (card.sub) { heavy(c, px * 0.4, 700); c.fillStyle = pal.glow[2]; c.textAlign = 'center'; c.fillText(card.sub, 0, px * 1.02); }
  c.restore();
}

export function inkEnd(c: Ctx, W: number, H: number, format: Format, card: EndCard, t: number, dur: number, pal: InkPalette) {
  if (t < 0) return; const { w, h } = begin(c, W, H, format), short = format === 'short', p = pen(c, pal); c.globalAlpha = 1 - smooth(prog(t, dur - 0.35, dur)); let px = short ? 122 : 112; heavy(c, px); const words = card.text.split(/\s+/), rows: string[] = []; let cur = ''; for (const q of words) { const next = cur ? `${cur} ${q}` : q; if (cur && c.measureText(next).width > w * 0.72) { rows.push(cur); cur = q; } else cur = next; } rows.push(cur);
  const mid = h * (short ? 0.268 : 0.28), hh = rows.length * px * 1.36; c.save(); c.translate(w / 2, mid); c.rotate(-0.03); band(c, p, 0, -px * 0.08, w * 0.9, hh + px * 0.8, easeOut(prog(t, 0, 0.45)), pal.K, 'end'); rows.forEach((r, i) => { const s = prog(t, 0.3 + i * 0.16, 0.5 + i * 0.16); if (s <= 0) return; const q = fit(c, r, px, w * 0.76), k = 1 + 0.35 * (1 - easeOut(s)); c.save(); c.translate(0, (i - (rows.length - 1) / 2) * px * 1.36 + px * 0.26); c.scale(k, k); c.globalAlpha *= clamp(s * 3); letters(c, r, 0, 0, q, i === rows.length - 1 ? pal.glow[3] : pal.paper, pal, { out: 0.1, drop: 0.05, dropC: pal.accent }); c.restore(); }); c.restore();
  if (card.sub) { const g = backOut(prog(t, 0.95, 1.25)); if (g > 0.01) { const q = 54; heavy(c, q, 750); const sw = c.measureText(card.sub).width; c.translate(w / 2, mid + hh / 2 + px * 0.62 + Math.sin(t * 3) * 3); c.rotate(0.012); c.scale(g, g); box(c, pal, -sw / 2 - 34, -q * 0.9, sw + 68, q * 1.7, pal.glow[2]); heavy(c, q, 750); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = pal.K; c.fillText(card.sub, 0, q * 0.3); } }
  c.restore();
}

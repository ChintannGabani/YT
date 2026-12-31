// Fonts, captions (timed to every spoken word), the title, pop-up cards and the end card.
import path from 'node:path';
import { GlobalFonts } from '@napi-rs/canvas';
import type { Ctx } from './draw.ts';
import { blob, glow, linear, newCanvas, radial } from './draw.ts';
import type { EndCard, Format, TimedLine, Word } from './types.ts';
import type { Settings } from './film.ts';
import { ROOT, StudioError, backOut, easeOut, prog, smooth } from './util.ts';

const FONTS: [string, string][] = [['NotoSansDevanagari.ttf', 'StudioSans'], ['TiroDevanagariHindi-Regular.ttf', 'StudioTitle'], ['Fraunces.ttf', 'StudioLatin'],
  ['RozhaOne-Regular.ttf', 'StudioDisplay'], ['Khand-Bold.ttf', 'StudioLabel'], ['Khand-SemiBold.ttf', 'StudioNarrow'], ['Kalam-Bold.ttf', 'StudioHand'], ['Baloo2.ttf', 'StudioRound']];
let ready = false;
export function loadFonts() {
  if (ready) return;
  // a wrong path fails silently in the library, so check every font really loaded
  for (const [file, name] of FONTS) if (!GlobalFonts.registerFromPath(path.join(ROOT, 'assets', 'fonts', file), name)) throw new StudioError(`Font did not load: assets/fonts/${file}`);
  ready = true;
}
const sans = (c: Ctx, px: number) => { c.font = `600 ${px}px StudioSans, StudioLatin`; };

export interface CaptionPage { lines: Word[][]; start: number; end: number }   // seconds inside the line
const pageCache = new Map<string, CaptionPage[]>();
let probe: Ctx | null = null;

/** Splits a spoken line into caption pages of at most two rows, breaking at pauses where possible. */
export function captionPages(line: TimedLine, format: Format, size: number): CaptionPage[] {
  const key = `${line.id}|${format}|${size}|${line.text}|${line.end - line.start}`, hit = pageCache.get(key); if (hit) return hit;
  loadFonts(); probe ??= newCanvas(8, 8).getContext('2d'); sans(probe, size);
  const max = format === 'short' ? 860 : 1180, width = (ws: Word[]) => probe!.measureText(ws.map(w => w.w).join(' ')).width;
  const pages: Word[][] = []; let cur: Word[] = [];
  for (const w of line.words) {
    if (cur.length && width([...cur, w]) > max * (format === 'short' ? 1.7 : 1.5)) { pages.push(cur); cur = []; }
    cur.push(w);
    if (/[।?!]$/.test(w.w) || (/[,;…—]$/.test(w.w) && width(cur) > max * 0.6)) { pages.push(cur); cur = []; }
  }
  if (cur.length) pages.push(cur);
  // nobody reads a page with one lonely word: it goes to its neighbour, or both pages share their words
  for (let i = pages.length - 1; i >= 0; i--) {
    const lone = pages[i].length === 1 || width(pages[i]) < max * 0.22 || pages[i][pages[i].length - 1].end - pages[i][0].start < 0.55; if (!lone || pages.length < 2) continue;
    const j = i > 0 && !(/[।?!]$/.test(pages[i - 1][pages[i - 1].length - 1].w) && i + 1 < pages.length) ? i - 1 : i + 1 < pages.length ? i + 1 : i - 1, a = Math.min(i, j), both = [...pages[a], ...pages[a + 1]];
    if (width(both) <= max * (format === 'short' ? 1.9 : 1.75)) pages.splice(a, 2, both);
    else { let best = 1, bd = Infinity; for (let k = 1; k < both.length; k++) { const d = Math.abs(width(both.slice(0, k)) - width(both.slice(k))); if (d < bd) { bd = d; best = k; } } pages.splice(a, 2, both.slice(0, best), both.slice(best)); }
  }
  const out = pages.map((ws, i) => {
    let rows = [ws];
    if (width(ws) > max) { let best = 1, bd = Infinity; for (let k = 1; k < ws.length; k++) { const d = Math.max(width(ws.slice(0, k)), width(ws.slice(k))); if (d < bd) { bd = d; best = k; } } rows = [ws.slice(0, best), ws.slice(best)].filter(r => r.length); }
    return { lines: rows, start: i ? ws[0].start - 0.04 : 0, end: pages[i + 1] ? pages[i + 1][0].start - 0.04 : line.end - line.start + 0.25 };
  });
  pageCache.set(key, out); return out;
}

export function drawCaption(c: Ctx, W: number, H: number, format: Format, s: Settings['captions'], line: TimedLine, t: number) {
  const px = format === 'short' ? s.size * 1.22 : s.size, page = captionPages(line, format, px).find(p => t >= p.start && t < p.end); if (!page) return;
  const k = (format === 'short' ? W / 1080 : H / 1080), lh = px * 1.5, y0 = (format === 'short' ? 1330 : 968) - (page.lines.length - 1) * lh, a = Math.min(prog(t, page.start, page.start + 0.12), 1 - prog(t, page.end - 0.1, page.end));
  c.save(); c.scale(k, k); sans(c, px); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round'; c.globalAlpha = a;
  const midX = (format === 'short' ? 1080 : 1920) / 2, sp = c.measureText(' ').width;
  page.lines.forEach((ws, i) => {
    const widths = ws.map(w => c.measureText(w.w).width), total = widths.reduce((x, v) => x + v, 0) + sp * (ws.length - 1); let x = midX - total / 2; const y = y0 + i * lh;
    ws.forEach((w, j) => { c.strokeStyle = 'rgba(12,10,20,0.85)'; c.lineWidth = px * 0.17; c.strokeText(w.w, x, y); x += widths[j] + sp; });
    x = midX - total / 2;
    ws.forEach((w, j) => { c.fillStyle = s.style === 'word' && t >= w.start - 0.03 && t < w.end + 0.03 ? s.highlight : s.color; c.fillText(w.w, x, y); x += widths[j] + sp; });
  });
  c.restore();
}

// ------------------------------------------------------------------ the channel's mark
// In Hindi the letters hang from a line on top (the shirorekha). Our words do the same on screen:
// a golden line is drawn, the letters come down from it, and a small flame stays at its end.
const lineAt = new Map<string, number>();
/** How far above the baseline the top line of the letters sits (part of the font size). Measured, not guessed. */
function headline(font: 'StudioTitle' | 'StudioSans'): number {
  const hit = lineAt.get(font); if (hit) return hit; const px = 100, cv = newCanvas(420, 220), c = cv.getContext('2d'); c.font = `${font === 'StudioSans' ? '600 ' : ''}${px}px ${font}`; c.fillStyle = '#fff'; c.fillText('नमनमनम', 10, 150);
  const d = c.getImageData(0, 0, 420, 150).data; let best = 0, row = 90; for (let y = 40; y < 140; y++) { let n = 0; for (let x = 0; x < 420; x++) if (d[(y * 420 + x) * 4 + 3] > 120) n++; if (n > best) { best = n; row = y; } }
  const v = (150 - row) / px; lineAt.set(font, v); return v;
}
const GOLD = '#ffcf70', CREAM = '#fff3d9';
function flameMark(c: Ctx, x: number, y: number, s: number, t: number, a: number) {
  const f = 1 + 0.1 * Math.sin(t * 13) + 0.06 * Math.sin(t * 23); c.save(); c.globalAlpha *= a; c.globalCompositeOperation = 'lighter'; glow(c, x, y - s * 0.5, s * 3.4, [255, 170, 70], 0.55); c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#ffb03a'; c.beginPath(); c.moveTo(x, y + s * 0.1); c.bezierCurveTo(x - s * 0.62, y - s * 0.3, x - s * 0.2, y - s * 0.8, x + s * 0.06, y - s * 1.5 * f); c.bezierCurveTo(x + s * 0.24, y - s * 0.8, x + s * 0.62, y - s * 0.3, x, y + s * 0.1); c.fill(); blob(c, '#fff3cf', x, y - s * 0.28, s * 0.17, s * 0.32); c.restore();
}
/** Words hanging from the line. k: 0 nothing, 1 fully there. */
function hang(c: Ctx, text: string, x: number, y: number, px: number, font: 'StudioTitle' | 'StudioSans', line: number, drop: number, t: number, color = CREAM, mark = true) {
  c.font = `${font === 'StudioSans' ? '600 ' : ''}${px}px ${font}, StudioLatin`; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const w = c.measureText(text).width, top = y - headline(font) * px, over = px * 0.24, x0 = x - w / 2 - over, x1 = x + w / 2 + over, lx = x0 + (x1 - x0) * line, th = Math.max(3, px * 0.055);
  if (drop > 0) { c.save(); c.beginPath(); c.rect(x0 - px, top - px * 0.55 * drop, x1 - x0 + px * 2, px * 0.55 * drop + px * 1.45 * drop); c.clip(); c.translate(0, -(1 - drop) * px * 0.4); c.lineJoin = 'round'; c.strokeStyle = 'rgba(18,8,20,0.72)'; c.lineWidth = px * 0.13; c.strokeText(text, x, y); c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = px * 0.16; c.fillStyle = color; c.fillText(text, x, y); c.restore(); }
  if (line > 0) { c.save(); c.lineCap = 'round'; c.strokeStyle = 'rgba(18,8,20,0.6)'; c.lineWidth = th * 2; c.beginPath(); c.moveTo(x0, top); c.lineTo(lx, top); c.stroke(); c.strokeStyle = GOLD; c.lineWidth = th; c.beginPath(); c.moveTo(x0, top); c.lineTo(lx, top); c.stroke(); c.restore(); if (mark) flameMark(c, lx, top - th * 0.4, px * 0.2, t, Math.min(1, line * 3)); }
  return { w, top };
}
const fit = (c: Ctx, text: string, font: string, px: number, max: number) => { c.font = `${font === 'StudioSans' ? '600 ' : ''}${px}px ${font}, StudioLatin`; const w = c.measureText(text).width; return w > max ? px * max / w : px; };

export function drawTitle(c: Ctx, W: number, H: number, format: Format, text: string, sub: string | undefined, t: number, dur: number, at?: number) {
  const out = smooth(prog(t, dur - 0.45, dur - 0.05)), a = smooth(prog(t, 0, 0.3)) * (1 - out); if (a <= 0) return;
  const k = format === 'short' ? W / 1080 : H / 1080, w = W / k, h = H / k, mid = h * (at ?? (format === 'short' ? 0.36 : 0.32)); c.save(); c.scale(k, k); c.globalAlpha = a;
  c.fillStyle = linear(c, 0, mid - h * 0.27, 0, mid + h * 0.27, [[0, 'rgba(10,5,16,0)'], [0.5, 'rgba(10,5,16,0.62)'], [1, 'rgba(10,5,16,0)']]); c.fillRect(0, mid - h * 0.27, w, h * 0.54);
  const px = fit(c, text, 'StudioTitle', format === 'short' ? 158 : 168, w * 0.8); hang(c, text, w / 2, mid + px * 0.3, px, 'StudioTitle', easeOut(prog(t, 0.08, 0.6)), easeOut(prog(t, 0.42, 0.9)), t);
  if (sub) { sans(c, Math.max(34, px * 0.25)); c.textAlign = 'center'; c.fillStyle = '#ffd89a'; c.globalAlpha = a * smooth(prog(t, 0.85, 1.3)); c.lineJoin = 'round'; c.strokeStyle = 'rgba(18,8,20,0.85)'; c.lineWidth = Math.max(8, px * 0.07); c.strokeText(sub, w / 2, mid + px * 1.0); c.fillText(sub, w / 2, mid + px * 1.0); }
  c.restore();
}

export interface CardSpec { text?: string; sub?: string; style?: string; x?: number; y?: number }
/** Pop-up words on the picture: one strong word, a number that counts up, a place and time, or the question of the story. */
export function drawCard(c: Ctx, W: number, H: number, format: Format, card: CardSpec, t: number, dur: number) {
  const text = card.text ?? '', k = format === 'short' ? W / 1080 : H / 1080, w = W / k, h = H / k, out = smooth(prog(t, dur - 0.22, dur)), style = card.style ?? 'word'; if (!text) return; c.save(); c.scale(k, k); c.globalAlpha = 1 - out;
  if (style === 'place') {
    const px = format === 'short' ? 58 : 52, x = w * (format === 'short' ? 0.07 : 0.05), y = h * (card.y ?? (format === 'short' ? 0.12 : 0.13)); sans(c, px); c.textAlign = 'left'; const tw = c.measureText(text).width, g = easeOut(prog(t, 0, 0.4)); c.fillStyle = linear(c, 0, 0, tw + 260, 0, [[0, 'rgba(10,5,16,0.6)'], [1, 'rgba(10,5,16,0)']]); c.fillRect(0, y - px * 1.25, (tw + 300) * g, px * (card.sub ? 2.7 : 1.75)); c.fillStyle = GOLD; c.fillRect(x - 22, y - px * 0.95, 7, px * (card.sub ? 2.05 : 1.15) * g);
    c.save(); c.beginPath(); c.rect(0, y - px * 1.4, x + (tw + 60) * easeOut(prog(t, 0.12, 0.62)), px * 3.2); c.clip(); c.fillStyle = CREAM; c.fillText(text, x, y); if (card.sub) { sans(c, px * 0.66); c.fillStyle = GOLD; c.fillText(card.sub, x, y + px * 0.98); } c.restore(); c.restore(); return;
  }
  const y = h * (card.y ?? (format === 'short' ? 0.2 : 0.21)), m = /^([^\d०-९]*)([\d०-९][\d०-९,]*)(.*)$/.exec(text), pop = backOut(prog(t, 0, 0.3)); let px = format === 'short' ? 150 : 132; c.translate(w * (card.x ?? 0.5), y); c.scale(0.72 + 0.28 * pop, 0.72 + 0.28 * pop); c.globalAlpha *= smooth(prog(t, 0, 0.12));
  c.fillStyle = radial(c, 0, -px * 0.2, 0, w * 0.42, [[0, 'rgba(10,5,16,0.5)'], [1, 'rgba(10,5,16,0)']]); c.save(); c.scale(1, 0.42); c.fillRect(-w * 0.5, -w * 0.5, w, w); c.restore();
  if (style === 'number' && m) {
    const hindi = /[०-९]/.test(m[2]), n = Number(m[2].replace(/,/g, '').replace(/[०-९]/g, d => String('०१२३४५६७८९'.indexOf(d)))), now = Math.round(n * easeOut(prog(t, 0.05, 0.75))), s = m[2].includes(',') ? now.toLocaleString('en-IN') : String(now), num = `${m[1]}${hindi ? s.replace(/\d/g, d => '०१२३४५६७८९'[+d]) : s}`, unit = [m[3].trim(), card.sub].filter(Boolean).join(' '); px *= 1.5;
    c.textAlign = 'center'; c.font = `600 ${px}px StudioSans, StudioLatin`; c.lineJoin = 'round'; c.strokeStyle = 'rgba(18,8,20,0.8)'; c.lineWidth = px * 0.12; c.strokeText(num, 0, 0); c.fillStyle = GOLD; c.fillText(num, 0, 0); if (unit) hang(c, unit, 0, px * 0.62, fit(c, unit, 'StudioSans', px * 0.42, w * 0.8), 'StudioSans', easeOut(prog(t, 0.2, 0.6)), easeOut(prog(t, 0.35, 0.7)), t, CREAM, false);
  } else {
    px = fit(c, text, 'StudioSans', px, w * 0.8); hang(c, text, 0, px * 0.3, px, 'StudioSans', easeOut(prog(t, 0, 0.32)), easeOut(prog(t, 0.12, 0.42)), t, style === 'question' ? GOLD : CREAM, style !== 'question');
    if (card.sub) { sans(c, px * 0.36); c.textAlign = 'center'; c.fillStyle = GOLD; c.fillText(card.sub, 0, px * 1.02); }
  }
  c.restore();
}

/** The last seconds: the picture goes quiet and one question stays with the viewer. */
export function drawEndCard(c: Ctx, W: number, H: number, format: Format, card: EndCard, t: number, dur: number) {
  if (t < 0) return; const k = format === 'short' ? W / 1080 : H / 1080, w = W / k, h = H / k, a = smooth(prog(t, 0, 0.5)) * (1 - smooth(prog(t, dur - 0.4, dur))), mid = h * (format === 'short' ? 0.3 : 0.27); c.save(); c.scale(k, k); c.globalAlpha = a;
  c.fillStyle = 'rgba(10,5,16,0.62)'; c.fillRect(0, 0, w, h); let px = format === 'short' ? 104 : 98; c.font = `${px}px StudioTitle, StudioLatin`; const words = card.text.split(/\s+/), rows: string[] = []; let cur = ''; for (const q of words) { const next = cur ? `${cur} ${q}` : q; if (cur && c.measureText(next).width > w * 0.78) { rows.push(cur); cur = q; } else cur = next; } rows.push(cur); if (rows.length > 3) px *= 0.8;
  rows.forEach((r, i) => hang(c, r, w / 2, mid + (i - (rows.length - 1) / 2) * px * 1.5, fit(c, r, 'StudioTitle', px, w * 0.84), 'StudioTitle', easeOut(prog(t, 0.2 + i * 0.22, 0.7 + i * 0.22)), easeOut(prog(t, 0.45 + i * 0.22, 0.95 + i * 0.22)), t, CREAM, i === rows.length - 1));
  if (card.sub) { const y = mid + rows.length * px * 0.75 + px * 0.7, s = px * 0.42; sans(c, s); c.textAlign = 'center'; const tw = c.measureText(card.sub).width, g = smooth(prog(t, 1, 1.5)), bob = Math.sin(t * 3) * 3; c.globalAlpha = a * g; c.fillStyle = GOLD; c.beginPath(); c.roundRect(w / 2 - tw / 2 - s * 0.9, y - s * 1.25 + bob, tw + s * 1.8, s * 2, s); c.fill(); c.beginPath(); c.moveTo(w / 2 - s * 0.5, y + s * 0.7 + bob); c.lineTo(w / 2 - s * 0.7, y + s * 1.3 + bob); c.lineTo(w / 2 + s * 0.2, y + s * 0.7 + bob); c.fill(); c.fillStyle = '#2a1420'; c.fillText(card.sub, w / 2, y + s * 0.12 + bob); }
  c.restore();
}

export function drawThumbText(c: Ctx, W: number, H: number, text: string) {
  c.save(); c.textAlign = 'left'; c.lineJoin = 'round'; let px = H * 0.2; sans(c, px); const words = text.split(' '), rows = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [text];
  const m = Math.max(...rows.map(r => c.measureText(r).width)); if (m > W * 0.6) px *= (W * 0.6) / m; sans(c, px);
  rows.forEach((r, i) => { const y = H * 0.92 - (rows.length - 1 - i) * px * 1.3; c.strokeStyle = '#14101c'; c.lineWidth = px * 0.24; c.strokeText(r, W * 0.045, y); c.fillStyle = i ? '#ffd23f' : '#ffffff'; c.fillText(r, W * 0.045, y); });
  c.restore();
}

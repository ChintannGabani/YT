// Fonts, captions (timed to every spoken word) and the title card.
import path from 'node:path';
import { GlobalFonts } from '@napi-rs/canvas';
import type { Ctx } from './draw.ts';
import { linear, newCanvas } from './draw.ts';
import type { Format, TimedLine, Word } from './types.ts';
import type { Settings } from './film.ts';
import { ROOT, StudioError, easeOut, prog, smooth } from './util.ts';

const FONTS: [string, string][] = [['NotoSansDevanagari.ttf', 'StudioSans'], ['TiroDevanagariHindi-Regular.ttf', 'StudioTitle'], ['Fraunces.ttf', 'StudioLatin']];
let ready = false;
export function loadFonts() {
  if (ready) return;
  // a wrong path fails silently in the library, so check every font really loaded
  for (const [file, name] of FONTS) if (!GlobalFonts.registerFromPath(path.join(ROOT, 'assets', 'fonts', file), name)) throw new StudioError(`Font did not load: assets/fonts/${file}`);
  ready = true;
}
const sans = (c: Ctx, px: number) => { c.font = `600 ${px}px StudioSans, StudioLatin`; };
const title = (c: Ctx, px: number) => { c.font = `${px}px StudioTitle, StudioLatin`; };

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

export function drawTitle(c: Ctx, W: number, H: number, format: Format, text: string, sub: string | undefined, t: number, dur: number, at?: number) {
  const a = smooth(prog(t, 0.5, 1.2)) * (1 - smooth(prog(t, dur - 0.6, dur))); if (a <= 0) return;
  const k = format === 'short' ? W / 1080 : H / 1080, w = W / k, h = H / k, mid = h * (at ?? (format === 'short' ? 0.47 : 0.3)); c.save(); c.scale(k, k); c.globalAlpha = a;
  c.fillStyle = linear(c, 0, mid - h * 0.27, 0, mid + h * 0.27, [[0, 'rgba(8,8,18,0)'], [0.5, 'rgba(8,8,18,0.5)'], [1, 'rgba(8,8,18,0)']]); c.fillRect(0, 0, w, h);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic'; let px = format === 'short' ? 130 : 150; title(c, px); const tw = c.measureText(text).width; if (tw > w * 0.84) px *= (w * 0.84) / tw; title(c, px);
  const y = mid + 18 * (1 - easeOut(prog(t, 0.5, 1.3))); c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 24; c.fillStyle = '#fff3d9'; c.fillText(text, w / 2, y);
  if (sub) { sans(c, px * 0.27); c.fillStyle = '#ffd89a'; c.globalAlpha = a * smooth(prog(t, 1.0, 1.7)); c.fillText(sub, w / 2, y + px * 0.62); }
  c.restore();
}

export function drawThumbText(c: Ctx, W: number, H: number, text: string) {
  c.save(); c.textAlign = 'left'; c.lineJoin = 'round'; let px = H * 0.2; sans(c, px); const words = text.split(' '), rows = words.length > 2 ? [words.slice(0, Math.ceil(words.length / 2)).join(' '), words.slice(Math.ceil(words.length / 2)).join(' ')] : [text];
  const m = Math.max(...rows.map(r => c.measureText(r).width)); if (m > W * 0.6) px *= (W * 0.6) / m; sans(c, px);
  rows.forEach((r, i) => { const y = H * 0.92 - (rows.length - 1 - i) * px * 1.3; c.strokeStyle = '#14101c'; c.lineWidth = px * 0.24; c.strokeText(r, W * 0.045, y); c.fillStyle = i ? '#ffd23f' : '#ffffff'; c.fillText(r, W * 0.045, y); });
  c.restore();
}

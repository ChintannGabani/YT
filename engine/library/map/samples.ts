// Sample sheets of a channel box: every person, act, clue, thing and place as a picture with its name. Look here before you write a shot or draw something new.
import fs from 'node:fs';
import path from 'node:path';
import type { Channel } from '../../src/channel.ts';
import { newCanvas, radial, type Ctx } from '../../src/draw.ts';
import { loadFonts } from '../../src/text.ts';
import { ensureDir } from '../../src/util.ts';
import { HudLayer } from './hud.ts';
import { SKIN } from './marks.ts';

import { Brush } from './kit.ts';
import { ACTS, HOLDS, OUTFITS, drawDoll, type Look } from './dolls.ts';
import { World } from './world.ts';

const label = (c: Ctx, s: string, x: number, y: number, size = 22, col = '#e9dcc0', font = 'StudioLatin') => { c.font = `${size}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
function sheet(file: string, title: string, n: number, cols: number, w: number, h: number, paint: (c: Ctx, i: number, x: number, y: number) => void): string {
  const rows = Math.ceil(n / cols), cv = newCanvas(cols * w, rows * h + 60), c = cv.getContext('2d'); c.fillStyle = '#22303c'; c.fillRect(0, 0, cv.width, cv.height); label(c, title, cv.width / 2, 32, 30, '#ffc23d');
  for (let i = 0; i < n; i++) { const x = (i % cols) * w, y = 60 + Math.floor(i / cols) * h; c.save(); c.beginPath(); c.rect(x + 4, y + 4, w - 8, h - 8); c.fillStyle = radial(c, x + w / 2, y + h * 0.45, 0, w * 0.8, [[0, '#4a5f6c'], [1, '#2b3a46']]); c.fill(); c.clip(); paint(c, i, x, y); c.restore(); }
  ensureDir(path.dirname(file)); fs.writeFileSync(file, cv.toBuffer('image/png')); return file;
}
const doll = (c: Ctx, look: Look, x: number, y: number, s: number, pose: Parameters<typeof drawDoll>[3]) => { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = 'rgba(10,6,14,0.4)'; c.beginPath(); c.ellipse(0, 0, 0.24, 0.1, 0, 0, 7); c.fill(); drawDoll(c, new Brush(s), look, pose); c.restore(); };

/** Draws the sheets that were asked for (or all of them) into box/samples. */
export function drawSamples(ch: Channel, only?: string[]): string[] {
  loadFonts(); const { box } = ch, dir = path.join(ch.dir, 'samples'), out: string[] = [], want = (n: string) => !only || only.includes(n), hud = new HudLayer(1920, 1080, 'wide', { pieces: box.pieces, clues: box.clues, people: box.people, skin: { ...SKIN, ...ch.skin }, words: ch.words ?? {} });
  const people = Object.entries(box.people), first = people[0]?.[1].look;
  if (want('people') && people.length) out.push(sheet(path.join(dir, 'people.png'), 'people  (person)', people.length, 5, 330, 380, (c, i, x, y) => { const [id, p] = people[i], s = 145; doll(c, p.look, x + 88, y + 270, s, { yaw: 0.35, t: 1, seed: i }); c.save(); c.beginPath(); c.rect(x + 168, y + 30, 150, 226); c.fillStyle = 'rgba(255,240,210,0.1)'; c.fill(); c.clip(); hud.bust(c, p.look, x + 243, y + 146, 92, { yaw: -0.25, t: 1, seed: i }); c.restore(); label(c, p.name, x + 165, y + 306, 34, '#fff3dc', 'StudioLabel'); label(c, id, x + 165, y + 346, 24, '#ffc23d'); }));
  if (want('acts') && first) { const acts = Object.keys(ACTS); out.push(sheet(path.join(dir, 'acts.png'), 'acts  (act), and things for the hand (hold) below', acts.length + HOLDS.length, 9, 210, 250, (c, i, x, y) => { const act = acts[i], p = people[i % people.length][1].look; doll(c, p, x + 105, y + 195, 128, { yaw: 0.3, act: act ?? (['tray', 'thali'].includes(HOLDS[i - acts.length]) ? 'carry' : 'stand'), hold: act ? undefined : HOLDS[i - acts.length], t: 0.7, seed: 1 }); label(c, act ?? HOLDS[i - acts.length], x + 105, y + 226, 21, act ? '#ffc23d' : '#9fd6e0'); })); }
  if (want('outfits')) { const o = Object.keys(OUTFITS); out.push(sheet(path.join(dir, 'outfits.png'), 'outfits  (look.outfit): front, side, back', o.length, 5, 380, 290, (c, i, x, y) => { const f = ['saree', 'lehenga', 'salwar', 'frock'].includes(o[i]), look: Look = { sex: f ? 'f' : 'm', age: o[i] === 'frock' ? 'child' : 'adult', outfit: o[i], hair: f ? 'bun' : 'short' }; [0, 1.4, Math.PI].forEach((yaw, j) => doll(c, look, x + 75 + j * 115, y + 225, 138, { yaw, t: 1, seed: 1 })); label(c, o[i], x + 190, y + 262, 24, '#ffc23d'); })); }
  if (want('clues')) { const k = Object.keys(box.clues); if (k.length) out.push(sheet(path.join(dir, 'clues.png'), 'clue pictures  (icon)', k.length, 7, 270, 290, (c, i, x, y) => { hud.icon(c, k[i], x + 135, y + 125, 215, 1.2); label(c, k[i], x + 135, y + 262, 23, '#ffc23d'); })); }
  if (want('things')) { const k = Object.keys(box.pieces); if (k.length) out.push(sheet(path.join(dir, 'things.png'), 'things  (do)', k.length, 9, 236, 236, (c, i, x, y) => { try { hud.icon(c, k[i], x + 118, y + 98, 172, 1); } catch { label(c, '-', x + 118, y + 98, 40); } label(c, k[i], x + 118, y + 212, 20, '#ffc23d'); })); }
  for (const [id, def] of Object.entries(box.places)) if (want(id) || want('places')) out.push(placeSheet(path.join(dir, `place-${id}.png`), new World(def, box.pieces, box.walls, box.version)));
  return out;
}

/** The plan of a place with a grid in metres, all spots, doors, crowd areas and lamp groups: this is what you need to write "at" and "to". */
function placeSheet(file: string, w: World): string {
  const { def } = w, [x0, y0, x1, y1] = def.board, s = Math.min(1500 / (x1 - x0), 1000 / (y1 - y0)), cv = newCanvas((x1 - x0) * s + 460, (y1 - y0) * s + 110), c = cv.getContext('2d'), X = (x: number) => 50 + (x - x0) * s, Y = (y: number) => 60 + (y - y0) * s;
  c.fillStyle = '#f2e8d0'; c.fillRect(0, 0, cv.width, cv.height); label(c, `${def.id}   ${def.note ?? ''}`.slice(0, 130), cv.width / 2, 24, 20, '#4a2a1a'); c.lineWidth = 1; for (let x = Math.ceil(x0); x <= x1; x++) { c.strokeStyle = x % 5 ? 'rgba(90,60,30,0.13)' : 'rgba(90,60,30,0.4)'; c.beginPath(); c.moveTo(X(x), Y(y0)); c.lineTo(X(x), Y(y1)); c.stroke(); if (x % 5 === 0) label(c, String(x), X(x), 48, 15, '#7a4a2a'); } for (let y = Math.ceil(y0); y <= y1; y++) { c.strokeStyle = y % 5 ? 'rgba(90,60,30,0.13)' : 'rgba(90,60,30,0.4)'; c.beginPath(); c.moveTo(X(x0), Y(y)); c.lineTo(X(x1), Y(y)); c.stroke(); if (y % 5 === 0) label(c, String(y), 30, Y(y), 15, '#7a4a2a'); }
  const way = w.walk(Object.fromEntries(w.doors.map(d => [d.id, 1]))); c.fillStyle = 'rgba(60,40,30,0.42)'; for (let x = x0; x < x1; x += 0.2) for (let y = y0; y < y1; y += 0.2) if (!way.isFree(x + 0.1, y + 0.1)) c.fillRect(X(x), Y(y), 0.2 * s, 0.2 * s);
  for (const r of def.rooms) { c.strokeStyle = '#7a2433'; c.lineWidth = 4; c.strokeRect(X(r.rect[0]), Y(r.rect[1]), (r.rect[2] - r.rect[0]) * s, (r.rect[3] - r.rect[1]) * s); label(c, r.id, X((r.rect[0] + r.rect[2]) / 2), Y(r.rect[1]) + 22, 25, '#7a2433'); }
  for (const [id, q] of Object.entries(def.crowds ?? {})) { c.strokeStyle = '#2f7a8a'; c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(X(q.rect[0]), Y(q.rect[1]), (q.rect[2] - q.rect[0]) * s, (q.rect[3] - q.rect[1]) * s); c.setLineDash([]); label(c, `crowd ${id}`, X((q.rect[0] + q.rect[2]) / 2), Y(q.rect[3]) - 10, 17, '#1f5f6d'); }
  for (const d of w.doors) { c.fillStyle = '#c8372d'; const L = d.w * s; if (d.dir === 'h') c.fillRect(X(d.x) - L / 2, Y(d.y) - 5, L, 10); else c.fillRect(X(d.x) - 5, Y(d.y) - L / 2, 10, L); label(c, d.id, X(d.x), Y(d.y) + 18, 16, '#c8372d'); }
  for (const id of Object.keys(def.spots ?? {})) { const q = w.spot(id); c.fillStyle = '#1f6f3a'; c.beginPath(); c.arc(X(q.at[0]), Y(q.at[1]), 6, 0, 7); c.fill(); label(c, id, X(q.at[0]), Y(q.at[1]) - 15, 17, '#14502a'); }
  let ty = 90; const tx = X(x1) + 205, side = (s2: string, col: string, size = 19) => { label(c, s2, tx, ty, size, col); ty += size + 8; }; side('lamp groups', '#4a2a1a', 23); for (const g of [...new Set([...w.lamps, ...w.glows].map(l => l.group))]) side(String(g), '#b06a10'); ty += 14; side('doors', '#4a2a1a', 23); for (const d of w.doors) side(`${d.id} (${d.kind}${d.open ? ', open' : ''})`, '#c8372d', 17); ty += 14; side('x goes right, y goes down', '#4a2a1a', 17); side('n = up, s = down', '#4a2a1a', 17); side('the viewer looks from the', '#4a2a1a', 17); side('lower right corner', '#4a2a1a', 17);
  ensureDir(path.dirname(file)); fs.writeFileSync(file, cv.toBuffer('image/png')); return file;
}

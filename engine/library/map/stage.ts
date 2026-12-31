// Films the model on the table: the lit place, the people in it, moving doors, glows, air and lens. One Stage draws one video; prepare() is called for every shot.
// The heavy work (painting, light) is done once per shot. After that a picture is only: place + people + glows + air.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import type { Canvas, Ctx } from '../../src/draw.ts';
import { linear, newCanvas, radial, resetCtx } from '../../src/draw.ts';
import { TAU, clamp, fbm, hashStr, lerp, sha, smooth } from '../../src/util.ts';
import { V, flat, onFloor, sheetBox, type P3 } from './iso.ts';
import { Brush, isInFront, meet, outline, trace, type Box, type Glow, type Part } from './kit.ts';
import { MOODS_OF_DAY, type LightState, type LightWorld } from './light.ts';
import { drawComicOnMap } from './comic.ts';
import { COMIC_TALL } from './tall.ts';
import { drawDoll, tall, type Look, type Pose } from './dolls.ts';
import { doorParts, type Door, type World } from './world.ts';

export interface Cam { x: number; y: number; w: number; roll?: number }                    // middle of the picture on the sheet, and how many sheet metres it shows from left to right
export interface Actor { id: string; look: Look; x: number; y: number; z: number; pose: Pose; alpha?: number; main?: boolean; ghost?: boolean; scale?: number }   // ghost = made of pale blue light: only a thought
/** People who only stand, sit or dance. They are drawn once as a few small pictures, so a hundred of them cost nothing. */
export interface Guest { look: Look; x: number; y: number; z: number; pose: Pose; key: string }
export interface LightKey { t: number; dur: number; power: Record<string, number>; open: Record<string, number>; time: string }
export interface View {
  world: World; dur: number; seed: string;
  cam: (t: number) => Cam;
  actors: (t: number) => Actor[];
  crowd: Guest[]; crowdAt?: (t: number, g: Guest) => number;                               // how much of a guest is seen (0..1), for crowds that come and go
  lights: LightKey[];                                                                       // first one at t = 0; the light changes softly from one to the next
  doors: (t: number) => Record<string, number>; movingDoors: string[];
  floor?: (c: Ctx, D: Brush, t: number, cam: Cam) => void;                                  // marks on the ground, under the people
  above?: (c: Ctx, D: Brush, t: number, cam: Cam) => void;                                  // pins and flags, above everything
  rise?: ((t: number) => number) | null;                                                    // 0 = only the paper plan, 1 = the whole model stands
  plan?: (c: Ctx, D: Brush) => void;                                                        // the paper plan, drawn on the ground while the model rises
  air?: { haze?: number; dust?: number; blur?: number; bloom?: number; edge?: number };
}

interface Level { rect: [number, number, number, number]; s: number; w0: number; w1: number; lit: Canvas[]; w: number; h: number }
interface Sprite { cv: Canvas; x: number; y: number; w: number; h: number }
const R4 = (v: number) => Math.round(v * 1e4) / 1e4;

export class Stage {
  readonly W: number; readonly H: number;
  private fine: boolean; private folder?: string; private view!: View; private levels: Level[] = []; private stateOf: { L: LightWorld; st: LightState; key: LightKey }[] = []; private stateIx: number[] = [];
  private masks = new Map<string, Sprite | null>(); private frontOf = new Map<string, Part[]>(); private statics: Part[] = []; private guests: { g: Guest; frames: Sprite[][]; x: number; y: number; z: number }[] = [];
  private a: Canvas; private b: Canvas; private d: Canvas; private soft: Canvas; private soft2: Canvas; private bulbs = new Map<string, Canvas>(); private riseParts: { p: Part; cv: Sprite | null; hull: [number, number][]; order: number; h: number }[] = []; private riseFloor: Canvas | null = null; private riseLight: Canvas[] = [];

  constructor(W: number, H: number, fine: boolean, folder?: string) { this.W = W; this.H = H; this.fine = fine; this.folder = folder; this.a = newCanvas(8, 8); this.b = newCanvas(8, 8); this.d = newCanvas(8, 8); this.soft = newCanvas(W / 4, H / 4); this.soft2 = newCanvas(W / 4, H / 4); }

  // ------------------------------------------------------------------ once per shot
  prepare(v: View) {
    this.view = v; this.masks.clear(); this.frontOf.clear(); this.guests = []; this.levels = []; this.riseParts = []; this.riseFloor = null; this.riseLight = []; const { world } = v, asp = this.H / this.W, n = 48;
    this.stateOf = []; const known = new Map<string, number>(); this.stateIx = v.lights.map(k => { const id = JSON.stringify([k.power, k.open, k.time]); let n = known.get(id); if (n === undefined) { n = this.stateOf.length; known.set(id, n); this.stateOf.push({ L: world.light(k.open, v.movingDoors), st: { power: k.power, mood: MOODS_OF_DAY[k.time] ?? MOODS_OF_DAY.night }, key: k }); } return n; });
    // doors that do not move in this shot belong to the place
    const d0 = v.doors(0); this.statics = [...world.parts]; const still = world.doors.filter(d => !v.movingDoors.includes(d.id)), stillParts = still.flatMap(d => doorParts(d, d0[d.id] ?? d.open, world.wallH)); this.statics.push(...stillParts);
    // the camera way decides which part of the sheet is painted, and how large
    const cams = Array.from({ length: n + 1 }, (_, i) => v.cam(v.dur * i / n)), small = Math.min(...cams.map(c => c.w)), big = Math.max(...cams.map(c => c.w)), bands: [number, number][] = []; for (let lo = small; lo < big * 1.001; lo *= 2.1) bands.push([lo, lo * 2.1]); if (bands.length > 1 && big / bands[bands.length - 1][0] < 1.25) bands.pop(); bands[bands.length - 1][1] = 1e9;
    for (const [lo, hi] of bands) {
      const use = cams.filter(c => c.w >= lo * 0.82 && c.w <= hi * 1.12), pad = 0.035, x0 = Math.min(...use.map(c => c.x - c.w * (0.5 + pad))), x1 = Math.max(...use.map(c => c.x + c.w * (0.5 + pad))), y0 = Math.min(...use.map(c => c.y - c.w * asp * (0.5 + pad * 1.6))), y1 = Math.max(...use.map(c => c.y + c.w * asp * (0.5 + pad * 1.6)));
      const max = this.fine ? 9.5e6 : 3e6, s = Math.min(this.W / Math.min(...use.map(c => c.w)), Math.sqrt(max / ((x1 - x0) * (y1 - y0)))), w = Math.ceil((x1 - x0) * s), h = Math.ceil((y1 - y0) * s), rect: Level['rect'] = [x0, y0, x0 + w / s, y0 + h / s];
      const L: Level = { rect, s, w0: lo, w1: hi, lit: [], w, h }; const raw = newCanvas(w, h), c = raw.getContext('2d'), D = new Brush(s); c.scale(s, s); c.translate(-x0, -y0); world.paint(c, D, rect); for (const p of inDepth(stillParts)) if (meet(p.s, rect)) this.stamp(c, D, p);
      this.stateOf.forEach(q => { const cv = newCanvas(w, h), x = cv.getContext('2d'); x.drawImage(raw, 0, 0); x.globalCompositeOperation = 'multiply'; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(this.sheet(q, rect, s, q.key), 0, 0, w, h); L.lit.push(cv); }); this.levels.push(L);
    }
    if (v.rise) this.prepareRise(v);
    this.prepareCrowd(v);
  }

  /** Draws a part that is painted after all others (a door leaf), but leaves out what stands in front of it. */
  private stamp(c: Ctx, D: Brush, p: Part) {
    const s = D.scale, x0 = p.s[0] - 0.1, y0 = p.s[1] - 0.1, w = Math.ceil((p.s[2] - x0 + 0.1) * s), h = Math.ceil((p.s[3] - y0 + 0.1) * s), cv = newCanvas(w, h), x = cv.getContext('2d'); x.scale(s, s); x.translate(-x0, -y0); p.draw(x, D);
    x.globalCompositeOperation = 'destination-out'; for (const q of this.view.world.parts) if (q.b[5] > 0.05 && meet(q.s, p.s) && isInFront(q.b, p.b)) this.cut(x, q, s); c.drawImage(cv, x0, y0, w / s, h / s);
  }

  /** The light for a part of the sheet. Kept on disk, because it is the slowest step and most changes in a script do not change the light. */
  private sheet(q: { L: LightWorld; st: LightState }, r: Level['rect'], s: number, key: LightKey): Canvas {
    const w = r[2] - r[0], h = r[3] - r[1], most = this.fine ? 1.5e6 : 0.42e6, ls = Math.min(s, clamp(s * (this.fine ? 0.62 : 0.6), this.fine ? 30 : 15, this.fine ? 70 : 40), Math.sqrt(most / (w * h))), file = this.folder && path.join(this.folder, `${sha(JSON.stringify([LIGHT_VERSION, this.view.world.key, r.map(R4), R4(ls), key.power, key.open, this.view.movingDoors, key.time, this.fine]))}.light`);
    if (file && fs.existsSync(file)) try { const b = zlib.inflateSync(fs.readFileSync(file)), W = b.readUInt32LE(0), H = b.readUInt32LE(4), cv = newCanvas(W, H), c = cv.getContext('2d'), im = c.createImageData(W, H); im.data.set(b.subarray(8)); c.putImageData(im, 0, 0); return cv; } catch { /* a broken file is made again */ }
    const cv = q.L.bake({ x: r[0], y: r[1], w, h, s: ls }, q.st, this.fine ? 1 : 0.6);
    if (file) { fs.mkdirSync(path.dirname(file), { recursive: true }); const im = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height), b = Buffer.alloc(8 + im.data.length); b.writeUInt32LE(cv.width, 0); b.writeUInt32LE(cv.height, 4); b.set(im.data, 8); const tmp = `${file}.${process.pid}`; fs.writeFileSync(tmp, zlib.deflateSync(b, { level: 1 })); fs.renameSync(tmp, file); }
    return cv;
  }

  // ------------------------------------------------------------------ things in front of people
  /** The picture of one part on its own. Used to cut people who stand behind it. */
  private mask(p: Part, s: number): Sprite | null {
    const key = `${this.statics.indexOf(p)}|${s.toFixed(2)}`; let m = this.masks.get(key); if (m !== undefined) return m;
    const x = p.s[0] - 0.12, y = p.s[1] - 0.12, w = p.s[2] - x + 0.12, h = p.s[3] - y + 0.12, k = Math.min(s, Math.sqrt(4e6 / (w * h))); if (w * k < 1 || h * k < 1) m = null; else { const cv = newCanvas(w * k, h * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(-x, -y); p.draw(c, new Brush(k)); m = { cv, x, y, w: cv.width / k, h: cv.height / k }; }
    this.masks.set(key, m); return m;
  }
  private cut(c: Ctx, p: Part, s: number) { const m = this.mask(p, s); if (m) c.drawImage(m.cv, m.x, m.y, m.w, m.h); }
  private inFront(b: Box): Part[] { const s = sheetBox(b); return this.statics.filter(p => p.b[5] > b[2] + 0.03 && p.b[5] > 0.05 && meet(p.s, s) && isInFront(p.b, b)); }

  // ------------------------------------------------------------------ one person (or door leaf) with light, shadow and things in front
  private grow(cv: 'a' | 'b' | 'd', w: number, h: number): Ctx { const q = this[cv]; if (q.width < w || q.height < h) { this[cv] = newCanvas(Math.max(w, q.width), Math.max(h, q.height)); } const c = this[cv].getContext('2d'); resetCtx(c); c.clearRect(0, 0, w, h); return c; }
  private lightAt(x: number, y: number, z: number, i: number, j: number, k: number) {
    const A = this.stateOf[i].L.at(x, y, z, this.stateOf[i].st); if (k <= 0.01 || i === j) return A; const B = this.stateOf[j].L.at(x, y, z, this.stateOf[j].st), m = (p: P3, q: P3) => p.map((v, n) => lerp(v, q[n], k)) as P3;
    return { left: m(A.left, B.left), right: m(A.right, B.right), up: m(A.up, B.up), from: [...A.from.map(f => ({ ...f, k: f.k * (1 - k) })), ...B.from.map(f => ({ ...f, k: f.k * k }))].sort((p, q) => q.k - p.k).slice(0, 2) };
  }
  /** Leaves the finished person in canvas "d" and tells where it belongs on the sheet. s = pixels for one sheet metre. */
  private person(p: Actor, s: number, i: number, j: number, k: number): { x: number; y: number; w: number; h: number; pw: number; ph: number } {
    const size = p.scale ?? 1, H = tall(p.look) * size, [fx, fy] = flat(p.x, p.y, p.z), x0 = fx - Math.max(0.95, H * 0.85), y0 = fy - H * 1.32, w = 2 * (fx - x0), h = H * 1.32 + 0.62, W = Math.ceil(w * s), Hh = Math.ceil(h * s), D = new Brush(s), sit = p.pose.seat !== undefined && p.pose.seat > 0.02;
    const at = (c: Ctx) => { c.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); }, A = this.grow('a', W, Hh); at(A); A.translate(fx, fy); if (size !== 1) A.scale(size, size); if (p.look.near) { A.setTransform(1, 0, 0, 1, 0, 0); drawComicOnMap(A, p.look, p.pose, (fx - x0) * s, (fy - y0) * s, COMIC_TALL * size * s); at(A); } else drawDoll(A, D, p.look, p.pose);
    const light = this.lightAt(p.x, p.y, p.z + (sit ? 0.9 : 0.8), i, j, k), least = p.main ? 58 : 26, up = (q: P3, m: number) => q.map((v, n) => Math.min(255, Math.max(v, least * [0.86, 0.92, 1.12][n]) * m)), rgb = (q: number[]) => `rgb(${q.map(v => Math.round(v)).join(',')})`;
    const B = this.grow('b', W, Hh); B.drawImage(this.a, 0, 0, W, Hh, 0, 0, W, Hh); B.globalCompositeOperation = 'multiply'; at(B); const gr = B.createLinearGradient(fx - 0.24 * H, 0, fx + 0.24 * H, 0), L = up(light.left, 1.06), M = up(light.left.map((v, n) => (v + light.right[n]) / 2 * 0.75 + light.up[n] * 0.25) as P3, 1.04), Rr = up(light.right, 0.94); gr.addColorStop(0, rgb(L)); gr.addColorStop(0.5, rgb(M)); gr.addColorStop(1, rgb(Rr)); B.fillStyle = gr; B.fillRect(x0, y0, w, h); B.fillStyle = linear(B, 0, fy - H, 0, fy, [[0, 'rgb(255,255,255)'], [0.55, 'rgb(236,232,236)'], [1, 'rgb(178,168,184)']]); B.fillRect(x0, y0, w, h);
    if (p.ghost) { const G = this.grow('b', W, Hh); G.drawImage(this.a, 0, 0, W, Hh, 0, 0, W, Hh); G.globalCompositeOperation = 'source-atop'; G.fillStyle = 'rgba(120,190,255,0.6)'; G.fillRect(0, 0, W, Hh); G.globalCompositeOperation = 'lighter'; G.fillStyle = 'rgb(34,58,84)'; G.fillRect(0, 0, W, Hh); G.globalCompositeOperation = 'source-over'; }
    B.setTransform(1, 0, 0, 1, 0, 0); B.globalCompositeOperation = 'destination-in'; B.drawImage(this.a, 0, 0, W, Hh, 0, 0, W, Hh);
    // a bright edge on the side of the strongest lamp
    const f = light.from[0]; if (f && s > 24 && !p.ghost) { const [lx, ly] = flat(f.x, f.y, f.z), dx = lx - fx, dy = ly - (fy - H * 0.6), l = Math.hypot(dx, dy) || 1, r = Math.max(1, 0.017 * s), c = this.grow('d', W, Hh), e = clamp(f.k * 0.55, 0, 0.6) * (p.look.near ? 0.55 : 1); c.drawImage(this.a, 0, 0, W, Hh, 0, 0, W, Hh); c.globalCompositeOperation = 'destination-out'; c.drawImage(this.a, 0, 0, W, Hh, -dx / l * r, -dy / l * r, W, Hh); c.globalCompositeOperation = 'source-in'; c.fillStyle = `rgb(255,${f.z > 8 ? 226 : 214},${f.z > 8 ? 214 : 160})`; c.fillRect(0, 0, W, Hh); B.globalCompositeOperation = 'lighter'; B.globalAlpha = e; B.drawImage(this.d, 0, 0, W, Hh, 0, 0, W, Hh); B.globalAlpha = 1; }
    // shadow, person, then everything that stands in front is cut out
    const d = this.grow('d', W, Hh); at(d); d.save(); onFloor(d, p.x, p.y, p.z); d.scale(size, size); if (p.ghost) { d.fillStyle = radial(d, 0, 0, 0, 0.62, [[0, 'rgba(120,200,255,0.75)'], [0.5, 'rgba(110,190,255,0.25)'], [1, 'rgba(110,190,255,0)']]); d.fillRect(-0.7, -0.7, 1.4, 1.4); } else if (!sit) { d.fillStyle = radial(d, 0, 0, 0, 0.36, [[0, 'rgba(8,4,14,0.62)'], [0.5, 'rgba(8,4,14,0.36)'], [1, 'rgba(8,4,14,0)']]); d.fillRect(-0.4, -0.4, 0.8, 0.8); }
    if (!sit && !p.ghost) for (const q of light.from) { const dx = p.x - q.x, dy = p.y - q.y, m = Math.hypot(dx, dy) || 1, len = clamp(H * 1.1 * m / Math.max(0.6, q.z - H * 0.8), 0.25, 1.15), al = clamp(q.k * 0.5, 0.05, 0.4); d.save(); d.rotate(Math.atan2(dy, dx)); d.translate(len * 0.42, 0); d.scale(len * 0.62, 0.2); d.fillStyle = radial(d, 0, 0, 0, 1, [[0, `rgba(8,4,14,${al})`], [0.55, `rgba(8,4,14,${al * 0.62})`], [1, 'rgba(8,4,14,0)']]); d.fillRect(-1, -1, 2, 2); d.restore(); } d.restore();
    d.setTransform(1, 0, 0, 1, 0, 0); d.drawImage(this.b, 0, 0, W, Hh, 0, 0, W, Hh); at(d); d.globalCompositeOperation = 'destination-out'; const hs = p.z + (sit ? p.pose.seat! / V : 0), box: Box = [p.x - 0.17, p.y - 0.17, hs, p.x + 0.17, p.y + 0.17, p.z + H / V * 0.92]; for (const q of this.inFront(box)) this.cut(d, q, s);
    return { x: x0, y: y0, w: W / s, h: Hh / s, pw: W, ph: Hh };
  }

  // ------------------------------------------------------------------ the crowd
  private prepareCrowd(v: View) {
    if (!v.crowd.length) return; const near = this.levels[0], far = this.levels[this.levels.length - 1], s = this.levels.length > 1 ? Math.min(near.s, far.s * 1.6) : near.s, all = this.levels.map(l => l.rect);
    for (const g of v.crowd) { const [x, y] = flat(g.x, g.y, g.z); if (!all.some(r => x > r[0] - 0.6 && x < r[2] + 0.6 && y > r[1] - 0.2 && y - 1.6 < r[3])) continue; const lively = ['dance', 'garba', 'clap', 'cheer', 'wave', 'talk', 'drum'].includes(g.pose.act ?? ''), n = lively ? 7 : 3, step = lively ? 0.12 : 0.5, off = (hashStr(g.key) % 97) / 10;
      const frames = this.stateOf.map((_, i) => Array.from({ length: n }, (_x, f) => { const r = this.person({ id: g.key, look: g.look, x: g.x, y: g.y, z: g.z, pose: { ...g.pose, t: off + f * step, seed: hashStr(g.key) % 50, blink: 0 } }, s, i, i, 0), cv = newCanvas(r.pw, r.ph); cv.getContext('2d').drawImage(this.d, 0, 0, r.pw, r.ph, 0, 0, r.pw, r.ph); return { cv, x: r.x, y: r.y, w: r.w, h: r.h }; })); this.guests.push({ g, frames, x: g.x, y: g.y, z: g.z }); }
  }

  // ------------------------------------------------------------------ the model rises from the paper plan
  private prepareRise(v: View) {
    const L = this.levels[this.levels.length - 1], { world } = v, s = L.s, [x0, y0, x1, y1] = L.rect, cv = newCanvas(L.w, L.h), c = cv.getContext('2d'), D = new Brush(s), [bx0, by0, bx1, by1] = world.def.board, mid = [(bx0 + bx1) / 2, (by0 + by1) / 2];
    c.scale(s, s); c.translate(-x0, -y0); world.paintTable(c, D, L.rect); v.plan?.(c, D); this.riseFloor = cv; const k = this.stateOf[0], flatWorld = world.flatLight(); this.riseLight = [this.sheet({ L: flatWorld, st: { power: { desk: 1 }, mood: MOODS_OF_DAY.table } }, L.rect, s, { ...v.lights[0], power: { rise: 1 }, time: 'table' }), this.sheet(k, L.rect, s, v.lights[0])];
    const far = Math.hypot(bx1 - bx0, by1 - by0) / 2, stand = inDepth(this.statics).filter(p => p.b[5] > 0.02 && p.b[2] > -0.1 && p.b[0] >= bx0 && p.b[1] >= by0 && p.b[3] <= bx1 && p.b[4] <= by1 && meet(p.s, L.rect));
    this.riseParts = stand.map(p => { const b = p.b, h = b[5], hull = outline([[b[0], b[1]], [b[3], b[1]], [b[3], b[4]], [b[0], b[4]]].flatMap(([x, y]) => [flat(x, y, 0), flat(x, y, h + 0.1)])), wall = p.name === 'wall'; return { p, cv: this.mask(p, s), hull, h, order: (wall ? 0 : 0.42) + 0.38 * Math.hypot((b[0] + b[3]) / 2 - mid[0], (b[1] + b[4]) / 2 - mid[1]) / far + 0.08 * ((hashStr(p.name + b[0]) % 100) / 100) }; });
  }
  private drawRise(c: Ctx, k: number) {
    const L = this.levels[this.levels.length - 1], cv = this.grow('a', L.w, L.h), s = L.s, back = (u: number) => { const q = clamp(u), z = 1.35; return 1 + (z + 1) * Math.pow(q - 1, 3) + z * Math.pow(q - 1, 2); }; cv.drawImage(this.riseFloor!, 0, 0); cv.setTransform(s, 0, 0, s, -L.rect[0] * s, -L.rect[1] * s);
    const ground = smooth((k - 0.35) / 0.4); if (ground > 0) { cv.save(); cv.globalAlpha = ground; const [x0, y0, x1, y1] = this.view.world.def.board, r = lerp(0, Math.hypot(x1 - x0, y1 - y0) * 0.56, ground); onFloor(cv, 0, 0); cv.beginPath(); cv.arc((x0 + x1) / 2, (y0 + y1) / 2, r, 0, TAU); cv.clip(); cv.setTransform(s, 0, 0, s, -L.rect[0] * s, -L.rect[1] * s); cv.globalAlpha = 1; this.view.world.paintGround(cv, new Brush(s), L.rect); cv.restore(); }
    for (const q of this.riseParts) { const u = clamp((k * 1.28 - q.order * 0.95) / 0.3); if (u <= 0 || !q.cv) continue; if (u >= 1) { cv.drawImage(q.cv.cv, q.cv.x, q.cv.y, q.cv.w, q.cv.h); continue; } const up = back(u); cv.save(); trace(cv, q.hull); cv.clip(); cv.drawImage(q.cv.cv, q.cv.x, q.cv.y + (1 - up) * q.h * V, q.cv.w, q.cv.h); cv.restore(); }
    cv.setTransform(1, 0, 0, 1, 0, 0); cv.globalCompositeOperation = 'multiply'; cv.imageSmoothingEnabled = true; cv.imageSmoothingQuality = 'medium'; const e = smooth((k - 0.62) / 0.36), b = this.grow('b', L.w, L.h); b.imageSmoothingEnabled = true; b.drawImage(this.riseLight[0], 0, 0, L.w, L.h); if (e > 0) { b.globalAlpha = e; b.drawImage(this.riseLight[1], 0, 0, L.w, L.h); } cv.drawImage(this.b, 0, 0, L.w, L.h, 0, 0, L.w, L.h); c.drawImage(this.a, 0, 0, L.w, L.h, L.rect[0], L.rect[1], L.rect[2] - L.rect[0], L.rect[3] - L.rect[1]);
  }

  // ------------------------------------------------------------------ one picture
  /** Which light is on at a moment: from state i to state j, k of the way. */
  private lightNow(t: number): [number, number, number] { const K = this.view.lights; let n = 0; while (n < K.length - 1 && K[n + 1].t <= t) n++; const I = this.stateIx; if (!n) return [I[0], I[0], 0]; const k = K[n].dur <= 0 ? 1 : clamp((t - K[n].t) / K[n].dur); return k >= 1 || I[n] === I[n - 1] ? [I[n], I[n], 0] : [I[n - 1], I[n], smooth(k)]; }

  frame(M: Ctx, t: number, tc = t): Cam {
    const { view: v, W, H } = this, cam = v.cam(t), s = W / cam.w, [i, j, k] = this.lightNow(t), at = (c: Ctx) => { c.setTransform(1, 0, 0, 1, 0, 0); if (cam.roll) { c.translate(W / 2, H / 2); c.rotate(cam.roll); c.translate(-W / 2, -H / 2); } c.transform(s, 0, 0, s, W / 2 - cam.x * s, H / 2 - cam.y * s); }, D = new Brush(s);
    resetCtx(M); M.fillStyle = '#0a0a12'; M.fillRect(0, 0, W, H); at(M); M.imageSmoothingEnabled = true; const up = v.rise ? clamp(v.rise(t)) : 1;
    if (up < 1) { M.imageSmoothingQuality = 'medium'; this.drawRise(M, up); }
    else {
      const show = (L: Level, a: number) => { const [x0, y0, x1, y1] = L.rect; M.imageSmoothingQuality = s < L.s * 0.72 ? 'medium' : 'high'; const put = (cv: Canvas, al: number) => { if (al <= 0.003) return; M.globalAlpha = al; const pw = this.W / s, ph = this.H / s, q = 0.04 * pw, sx = clamp((cam.x - pw / 2 - q - x0) * L.s, 0, L.w - 1), sy = clamp((cam.y - ph / 2 - q - y0) * L.s, 0, L.h - 1), sw = Math.min(L.w - sx, (pw + 2 * q) * L.s), sh = Math.min(L.h - sy, (ph + 2 * q) * L.s); if (cam.roll) M.drawImage(cv, x0, y0, x1 - x0, y1 - y0); else M.drawImage(cv, sx, sy, sw, sh, x0 + sx / L.s, y0 + sy / L.s, sw / L.s, sh / L.s); M.globalAlpha = 1; }; put(L.lit[i], a); if (i !== j) put(L.lit[j], a * k); };
      let n = this.levels.findIndex(L => cam.w < L.w1); if (n < 0) n = this.levels.length - 1; const L = this.levels[n], next = this.levels[n + 1]; if (next && cam.w > L.w1 * 0.9) { show(next, 1); show(L, clamp((L.w1 - cam.w) / (L.w1 * 0.1))); } else show(L, 1);
    }
    at(M); if (v.floor && up >= 1) { M.save(); v.floor(M, D, t, cam); M.restore(); }
    // ---- people, moving doors, crowd: from the back to the front
    const pw = W / s, ph = H / s, seen = (x: number, y: number) => x > cam.x - pw / 2 - 1.3 && x < cam.x + pw / 2 + 1.3 && y > cam.y - ph / 2 - 0.7 && y < cam.y + ph / 2 + 2.6, todo: { d: number; f: () => void }[] = [];
    if (up >= 1 || !v.rise) {
      const put = (r: { x: number; y: number; w: number; h: number; pw: number; ph: number }, a = 1) => { at(M); M.globalAlpha = a; M.imageSmoothingQuality = 'high'; M.drawImage(this.d, 0, 0, r.pw, r.ph, r.x, r.y, r.w, r.h); M.globalAlpha = 1; };
      for (const a of v.actors(tc)) { const [x, y] = flat(a.x, a.y, a.z); if ((a.alpha ?? 1) > 0.01 && seen(x, y)) todo.push({ d: a.x + a.y + a.z * 0.4, f: () => put(this.person(a, s, i, j, k), a.alpha) }); }
      const n = Math.floor(tc * 12); for (const q of this.guests) { const [x, y] = flat(q.x, q.y, q.z); if (!seen(x, y)) continue; const al = v.crowdAt ? v.crowdAt(t, q.g) : 1; if (al <= 0.01) continue; todo.push({ d: q.x + q.y + q.z * 0.4, f: () => { const F = q.frames[i], m = F.length, slow = m > 4 ? 1.5 : 5, p = Math.floor((n + hashStr(q.g.key) % 24) / slow) % (2 * m - 2), f = p < m ? p : 2 * m - 2 - p, draw = (z: Sprite, a: number) => { M.globalAlpha = a; M.drawImage(z.cv, z.x, z.y, z.w, z.h); }; at(M); M.imageSmoothingQuality = 'medium'; draw(F[f], al); if (i !== j && k > 0.02) draw(q.frames[j][f], al * k); M.globalAlpha = 1; } }); }
      const open = v.doors(tc); for (const d of v.world.doors) if (v.movingDoors.includes(d.id)) todo.push({ d: d.x + d.y + 0.05, f: () => this.leaf(M, at, d, open[d.id] ?? d.open, s, i, j, k) });
      todo.sort((a, b) => a.d - b.d).forEach(q => q.f());
    }
    // ---- lamps and little bulbs shine
    at(M); M.globalCompositeOperation = 'lighter'; const gl = up >= 1 ? 1 : smooth((up - 0.7) / 0.3); if (gl > 0) for (let q = 0; q < v.world.glows.length; q++) { const g = v.world.glows[q], [x, y] = flat(g.x, g.y, g.z); if (x < cam.x - pw / 2 - g.r || x > cam.x + pw / 2 + g.r || y < cam.y - ph / 2 - g.r || y > cam.y + ph / 2 + g.r) continue; const P = lerp(this.stateOf[i].key.power[g.group] ?? 1, this.stateOf[j].key.power[g.group] ?? 1, i === j ? 0 : k) * lerp(LAMPS[this.stateOf[i].key.time] ?? 1, LAMPS[this.stateOf[j].key.time] ?? 1, k) * gl; if (P > 0.02) this.shine(M, g, x, y, P * (1 - g.twinkle + g.twinkle * (0.5 + 0.5 * Math.sin(t * (3 + (q % 5)) + q * 2.4) * (0.7 + 0.3 * Math.sin(t * 7.3 + q)))), s); }
    M.globalCompositeOperation = 'source-over'; M.globalAlpha = 1; if (v.above) { at(M); M.save(); v.above(M, D, t, cam); M.restore(); }
    this.lens(M, t, cam, v); return cam;
  }

  private shine(M: Ctx, g: Glow, x: number, y: number, P: number, s: number) {
    const key = g.color.join(); let cv = this.bulbs.get(key); if (!cv) { cv = newCanvas(96, 96); const c = cv.getContext('2d'), [r, a, b] = g.color; c.fillStyle = radial(c, 48, 48, 0, 48, [[0, `rgba(${r},${a},${b},1)`], [0.12, `rgba(${r},${a},${b},0.6)`], [0.35, `rgba(${r},${a},${b},0.24)`], [0.7, `rgba(${r},${a},${b},0.06)`], [1, `rgba(${r},${a},${b},0)`]]); c.fillRect(0, 0, 96, 96); this.bulbs.set(key, cv); }
    M.globalAlpha = clamp(0.62 * g.k * P); M.drawImage(cv, x - g.r, y - g.r, g.r * 2, g.r * 2); if (g.dot) { M.globalAlpha = clamp(P); M.fillStyle = '#fff3d2'; M.beginPath(); M.arc(x, y, Math.max(0.7 / s, g.dot), 0, TAU); M.fill(); } M.globalAlpha = 1;
  }

  /** A door leaf while it moves. */
  private leaf(M: Ctx, at: (c: Ctx) => void, door: Door, open: number, s: number, i: number, j: number, k: number) {
    for (const p of doorParts(door, open, this.view.world.wallH)) { const x0 = p.s[0] - 0.1, y0 = p.s[1] - 0.1, W = Math.ceil((p.s[2] - x0 + 0.1) * s), H = Math.ceil((p.s[3] - y0 + 0.1) * s), A = this.grow('a', W, H), D = new Brush(s); A.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); p.draw(A, D);
      const cx = (p.b[0] + p.b[3]) / 2, cy = (p.b[1] + p.b[4]) / 2, l = this.lightAt(cx + 0.12, cy + 0.12, 0.7, i, j, k), wide = p.b[3] - p.b[0] > p.b[4] - p.b[1], col = (wide ? l.left : l.right).map((v, n) => Math.min(255, v * 0.8 + l.up[n] * 0.2 + 8)), B = this.grow('b', W, H); B.drawImage(this.a, 0, 0, W, H, 0, 0, W, H); B.globalCompositeOperation = 'multiply'; B.fillStyle = `rgb(${col.map(v => Math.round(v)).join(',')})`; B.fillRect(0, 0, W, H); B.globalCompositeOperation = 'destination-in'; B.drawImage(this.a, 0, 0, W, H, 0, 0, W, H); B.globalCompositeOperation = 'destination-out'; B.setTransform(s, 0, 0, s, -x0 * s, -y0 * s); for (const q of this.inFront(p.b)) this.cut(B, q, s); at(M); M.drawImage(this.b, 0, 0, W, H, x0, y0, W / s, H / s); }
  }

  // ------------------------------------------------------------------ air and lens: haze, dust, soft edges like a photo of a small model, shine, dark corners
  private lens(M: Ctx, t: number, cam: Cam, v: View) {
    const { W, H } = this, a = v.air ?? {}, sm = this.soft, S = sm.getContext('2d'), s2 = this.soft2.getContext('2d'), w = sm.width, h = sm.height, night = ['night', 'dusk', 'table'].includes(v.lights[0].time); resetCtx(M); M.imageSmoothingEnabled = true; M.imageSmoothingQuality = 'medium';
    const haze = (a.haze ?? 1) * (night ? 1 : 0.6); if (haze > 0) { M.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) { const x = ((i * 0.37 + t * (0.006 + i * 0.002) + (hashStr(v.seed) % 100) / 100) % 1.5 - 0.25) * W, y = H * (0.1 + 0.27 * i + 0.03 * Math.sin(t * 0.3 + i)), r = W * (0.3 + 0.06 * i); M.save(); M.translate(x, y); M.scale(1, 0.42); M.fillStyle = radial(M, 0, 0, 0, r, [[0, night ? `rgba(96,116,170,${0.075 * haze})` : `rgba(255,226,180,${0.07 * haze})`], [1, 'rgba(90,110,160,0)']]); M.fillRect(-r, -r, 2 * r, 2 * r); M.restore(); } M.globalCompositeOperation = 'source-over'; }
    const bloom = a.bloom ?? 1; if (bloom > 0) { resetCtx(S); S.imageSmoothingEnabled = true; S.imageSmoothingQuality = 'medium'; S.drawImage(M.canvas as unknown as Canvas, 0, 0, w, h); S.globalCompositeOperation = 'multiply'; S.drawImage(sm, 0, 0); S.drawImage(sm, 0, 0); resetCtx(s2); s2.filter = `blur(${Math.max(1.5, w / 90)}px)`; s2.drawImage(sm, 0, 0); s2.filter = 'none'; M.globalCompositeOperation = 'lighter'; M.globalAlpha = 0.34 * bloom; M.drawImage(this.soft2, 0, 0, W, H); resetCtx(M); }
    const blur = a.blur ?? 1; if (blur > 0) { resetCtx(S); S.clearRect(0, 0, w, h); S.filter = `blur(${(w / 420) * (0.7 + 0.5 * blur)}px)`; S.drawImage(M.canvas as unknown as Canvas, 0, 0, w, h); S.filter = 'none'; S.globalCompositeOperation = 'destination-in'; S.fillStyle = linear(S, 0, 0, 0, h, [[0, `rgba(0,0,0,${Math.min(1, blur)})`], [0.2, `rgba(0,0,0,${0.35 * blur})`], [0.32, 'rgba(0,0,0,0)'], [0.74, 'rgba(0,0,0,0)'], [0.88, `rgba(0,0,0,${0.5 * blur})`], [1, `rgba(0,0,0,${Math.min(1, blur)})`]]); S.fillRect(0, 0, w, h); resetCtx(S); M.drawImage(sm, 0, 0, W, H); }
    const dust = (a.dust ?? 1); if (dust > 0) { M.globalCompositeOperation = 'lighter'; for (let i = 0; i < 46 * dust; i++) { const z = 0.4 + ((i * 0.618) % 1) * 0.9, x = (((i * 0.7549 + 0.01 * t * z + fbm(t * 0.12, i) * 0.03 - cam.x * 0.012 * z) % 1) + 1) % 1, y = (((i * 0.5698 - 0.012 * t * z + fbm(t * 0.13, i + 50) * 0.03 - cam.y * 0.018 * z) % 1) + 1) % 1, al = 0.1 + 0.22 * (0.5 + 0.5 * Math.sin(t * (0.7 + z) + i)); M.fillStyle = `rgba(255,222,168,${al * (night ? 0.9 : 0.7)})`; M.beginPath(); M.arc(x * W, y * H, z * W / 1500, 0, TAU); M.fill(); } M.globalCompositeOperation = 'source-over'; }
    const e = a.edge ?? 1; if (e > 0) { const R = Math.hypot(W, H) / 2; M.fillStyle = radial(M, W / 2, H * 0.5, R * 0.45, R * 1.04, [[0, 'rgba(10,7,18,0)'], [0.6, `rgba(10,7,18,${0.2 * e})`], [1, `rgba(8,5,14,${0.7 * e})`]]); M.fillRect(0, 0, W, H); }
  }
}
const LAMPS: Record<string, number> = { night: 1, dusk: 0.95, evening: 0.75, morning: 0.35, day: 0.25, table: 0.7 }, LIGHT_VERSION = 1;
const inDepth = (p: Part[]) => [...p].sort((a, b) => a.b[0] + a.b[1] + a.b[3] + a.b[4] - (b.b[0] + b.b[1] + b.b[3] + b.b[4]));

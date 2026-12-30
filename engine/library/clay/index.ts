// The 3D drawings at eye level: "clay" (a small handmade world, filmed like a stop-motion film) and "toon" (cartoon people in lit rooms). This file puts stage, light meter, words and time together for every frame.
// The people move twelve times a second (on twos). Between two pictures only the camera goes on, so the film is calm and still made by hand.
import path from 'node:path';
import type { Canvas, Ctx } from '../../src/draw.ts';
import { newCanvas, resetCtx } from '../../src/draw.ts';
import type { Film } from '../../src/film.ts';
import type { MouthSource } from '../../src/motion.ts';
import type { Quality, TimedShot, Timeline } from '../../src/types.ts';
import { ROOT, StudioError, clamp, fbm, prog, smooth } from '../../src/util.ts';
import { loadFonts } from '../../src/text.ts';
import { SIZE } from '../../src/camera.ts';
import { Scenes, type ClayBox, type Eye, type ShotPlan } from './scene.ts';
import { INSIDE, Meter, Stage } from './stage.ts';
import { Store } from './store.ts';
import { Title, Words } from './words.ts';
import { ToonTitle, ToonWords, magic } from './toonwords.ts';
import { dot, len, sub, type V3 } from './shape.ts';

/** Finished clay people and surfaces of all films lie here. The folder may be deleted at any time. */
export const STORE = path.join(ROOT, 'tmp', 'clay');
const four = (v: number) => Math.round(v / 4) * 4, EDGE = 0.014;

export class ClayRenderer {
  readonly W: number; readonly H: number; readonly scenes: Scenes; private film: Film; private tl: Timeline; private mouth: MouthSource; private stage: Stage; private meter: Meter; private words: Words | ToonWords; private title: Title | ToonTitle | null = null; private toon: boolean; private cv: Canvas; private M: Ctx; private pic: Canvas; private P: Ctx; private w: number; private h: number; private margin: number; private shown = ''; private eye: Eye | null = null; private skin: Record<string, string>;

  constructor(film: Film, tl: Timeline, quality: Quality, mouth: MouthSource) {
    if (!film.channel) throw new StudioError('This drawing needs a channel. Write "channel": "<name of the channel skill>" in film.json.'); loadFonts(); this.film = film; this.tl = tl; this.mouth = mouth; [this.W, this.H] = SIZE[tl.format][quality]; const box = film.channel.box as unknown as ClayBox, k = INSIDE[quality], fine = quality === 'final', store = new Store(STORE); this.skin = film.channel.skin ?? {}; this.toon = film.drawing === 'toon';
    // a little more than the picture is drawn, so that the camera can go on between two pictures
    this.w = four(this.W * k * (1 + 2 * EDGE)); this.h = four(this.H * k * (1 + 2 * EDGE)); this.margin = this.h / (this.H * k); this.scenes = new Scenes(box, film.spec.scenes, tl, film.people as never); this.stage = new Stage(box, this.w, this.h, store, fine ? 768 : 560, fine); this.meter = new Meter(box, this.W, this.H, store); this.words = new (this.toon ? ToonWords : Words)(this.W, this.H, tl.format, this.skin); this.cv = newCanvas(this.W, this.H); this.M = this.cv.getContext('2d'); this.pic = newCanvas(this.w, this.h); this.P = this.pic.getContext('2d');
  }
  private talk(shot: TimedShot) { return (who: string, t: number) => { const T = shot.start + t, l = shot.lines.find(q => q.who === who && T >= q.start && T < q.end); if (!l) return null; const m = this.mouth(l, T - l.start) as { open: number; round?: number }; return { line: l, open: m.open, round: m.round }; }; }
  private camAt = (p: ShotPlan, t: number) => p.cams.reduce((b, c, i) => (t >= c.t ? i : b), 0);

  render(frame: number): Canvas {
    const { tl, film, M, W, H } = this; let i = 0; while (i < tl.shots.length - 1 && tl.shots[i + 1].startFrame <= frame) i++; const shot = tl.shots[i], p = this.scenes.plans[i], n = frame - shot.startFrame, t = n / tl.fps, tc = film.settings.animateOnTwos ? Math.floor(n / 2) * 2 / tl.fps : t; resetCtx(M);
    if (shot.title && t < shot.title.seconds) { const key = `title|${tc}`; if (this.shown !== key) { this.title ??= new (this.toon ? ToonTitle : Title)(W, H, tl.format, film.spec.title, film.spec.episode ?? film.spec.subtitle, this.skin); const px = this.title.frame(tc, shot.title.seconds), im = M.createImageData(W, H); im.data.set(px); M.putImageData(im, 0, 0); this.shown = key; } this.black(shot, t); return this.cv; }
    const key = `${i}|${tc}`; if (this.shown !== key) { const px = this.stage.frame(this.scenes, p, tc, this.talk(shot), { margin: this.margin, ...this.meter.of(this.scenes, p, this.camAt(p, tc)) }), im = this.P.createImageData(this.w, this.h); im.data.set(px); this.P.putImageData(im, 0, 0); this.eye = this.stage.last!.eye; this.shown = key; }
    // ---- the picture, and the way of the camera since it was taken
    const k = this.H * this.margin / this.h, sw = this.w * k, sh = this.h * k, [z, dx, dy] = t > tc ? this.between(this.eye!, this.scenes.eye(p, t)) : [1, 0, 0]; M.imageSmoothingEnabled = true; M.imageSmoothingQuality = 'high'; const X = clamp(W / 2 + dx, W - sw * z / 2, sw * z / 2), Y = clamp(H / 2 + dy, H - sh * z / 2, sh * z / 2); M.setTransform(z, 0, 0, z, X, Y); M.drawImage(this.pic, -sw / 2, -sh / 2, sw, sh); resetCtx(M);
    this.weather(p, t, tc); this.magic(p, t); this.write(p, t, tc); this.black(shot, t, p); return this.cv;
  }
  /** Size and shift of the picture when the camera moved a little. A camera that goes along with somebody waits for the next picture, or the person would tremble. */
  private between(a: Eye, b: Eye): [number, number, number] {
    if (len(sub(a.subject, b.subject)) > 0.0015) return [1, 0, 0]; const see = (e: Eye, q: V3) => { const v = sub(q, e.lens.at), d = Math.max(0.05, dot(v, e.dir)), F = this.H / 2 / Math.tan(e.lens.fov * Math.PI / 360); return [dot(v, e.right) / d * F, -dot(v, e.up) / d * F, F / d] as const; }, [x0, y0, s0] = see(a, a.subject), [x1, y1, s1] = see(b, a.subject), z = clamp(s1 / s0, 0.985, 1.05); return [z, x1 - x0 * z, y1 - y0 * z];
  }
  private black(shot: TimedShot, t: number, p?: ShotPlan) {
    let v = Math.max(shot.fadeIn ? 1 - smooth(prog(t, 0, shot.fadeIn)) : 0, shot.fadeOut ? smooth(prog(t, shot.dur - shot.fadeOut, shot.dur - 1 / this.tl.fps)) : 0); for (const a of p?.fx ?? []) if (a.do === 'black' && t >= a.t && t < a.t + (a.dur ?? 0.5)) v = 1; if (v <= 0) return; this.M.fillStyle = `rgba(3,3,5,${v})`; this.M.fillRect(0, 0, this.W, this.H); if (shot.title && t < shot.title.seconds) this.shown = '';
  }
  /** Rain before the lens: three layers, near ones long and soft. Inside a house there is none. */
  private weather(p: ShotPlan, t: number, tc: number) {
    if (!p.rain) return; const e = this.eye!, from = p.cams[this.camAt(p, t)].spec.from, through = typeof from === 'string' && /^(window|door):/.test(from); if (p.place.roomAt(e.lens.at[0], e.lens.at[2]) || (!through && p.place.roomAt(e.subject[0], e.subject[2]))) return;   // a wall that is taken away for the camera is still a wall for the rain
    const { M, W, H } = this, u = H / 540; M.save(); M.lineCap = 'round'; for (let l = 0; l < 3; l++) { const n = Math.round([90, 60, 26][l] * p.rain * (W / H) / 1.78), L = [16, 30, 62][l] * u, v = [620, 900, 1500][l] * u, slant = 0.13 + 0.03 * fbm(t * 0.3, 5); M.strokeStyle = `rgba(${[150, 172, 190][0]},${172},${190},${[0.13, 0.12, 0.07][l]})`; M.lineWidth = [0.8, 1.2, 2.4][l] * u; M.beginPath(); for (let i = 0; i < n; i++) { const r = Math.sin(i * 127.1 + l * 311.7) * 43758.5, q = r - Math.floor(r), r2 = Math.sin(i * 269.5 + l * 183.3) * 43758.5, s = r2 - Math.floor(r2), y = ((s * (H + L) + t * v * (0.85 + 0.3 * q)) % (H + L)) - L, x = q * (W + 0.3 * H) - 0.15 * H + y * slant; M.moveTo(x, y); M.lineTo(x + L * slant, y + L); } M.stroke(); } M.restore(); void tc;
  }
  /** Bursts of light where the rule of the day happens. They lie over the picture, so nothing hides them. */
  private magic(p: ShotPlan, t: number) { for (const a of p.fx) if (a.do === 'magic' && t >= a.t) { const e = this.scenes.eye(p, t), D = a.dur ?? 1.1, q = this.scenes.magicAt(p, a, t), v = sub(q, e.lens.at), d = dot(v, e.dir), F = this.H / 2 / Math.tan(e.lens.fov * Math.PI / 360); if (d > 0.1 && t < a.t + D) magic(this.M, this.W / 2 + dot(v, e.right) / d * F, this.H / 2 - dot(v, e.up) / d * F, clamp(0.34 * Number(a.value ?? 1) * F / d, this.H * 0.07, this.H * 0.3), t - a.t, D, p.shot.index * 7 + Math.round(a.t * 10)); } }
  private write(p: ShotPlan, t: number, tc: number) {
    const { film, tl, words, M } = this, { shot } = p, T = shot.start + t; for (const c of p.cards) words.card(M, c, c.kind === 'word' ? tc : t); const left = shot.endCard ?? 0; if (left && film.spec.endCard && t > shot.dur - left) { words.end(M, film.spec.endCard, t - (shot.dur - left), left); return; }
    const caps = { ...film.settings.captions, ...(film.spec.captions ?? {}) }; if (!caps.burn || shot.spec.captions === false) return; for (const l of shot.lines) if (T >= l.start && T < l.end + 0.25) { const next = shot.lines[shot.lines.indexOf(l) + 1]; if (next && T >= next.start) continue; const q = p.people.find(z => z.id === l.who), dead = !!(film.people[l.who]?.look as { ghost?: boolean } | undefined)?.ghost || (!!q && this.scenes.person(p, q, t, null, false).dead); words.caption(M, tl.format, caps, l, T - l.start, dead); }
  }
}

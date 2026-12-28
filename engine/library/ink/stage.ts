// Puts one ink picture together: scenery layers, light, shadows, people, near things and paper grain.
// Every shot gets its scenery drawn new at the size of that shot (once), then the camera moves over it.
import type { Canvas, Ctx } from '../../src/draw.ts';
import { blob, glow, newCanvas, radial, resetCtx } from '../../src/draw.ts';
import type { SceneSpec, TimedShot } from '../../src/types.ts';
import type { View } from '../../src/camera.ts';
import type { ActorFrame, Plan } from '../../src/motion.ts';
import { clamp, css, lerp, mixc, smooth } from '../../src/util.ts';
import { solve } from '../characters/model.ts';
import { drawInkCharacter } from './people.ts';
import { inkPalette, type InkPalette } from './palette.ts';
import { INK_PLACES, makeInkPlace, type InkLayer, type InkPlace } from './places.ts';
import { Pen, type Line, type Pt } from './pen.ts';

interface Sheet { L: InkLayer; base?: Canvas; lit?: Canvas; r: [number, number, number, number] }
export interface InkShot { shot: TimedShot; scene: SceneSpec; actors: ActorFrame[]; plans: Plan[]; v: View; views: () => View[]; t: number; tc: number; T: number; power: number; indoor: boolean; grain: Canvas }

export class InkStage {
  private W: number; private H: number; private ref: number; private key = ''; private sheets: { back: Sheet[]; front: Sheet[] } = { back: [], front: [] };
  private backdrop?: Canvas;
  pal!: InkPalette; private place!: InkPlace;
  constructor(W: number, H: number) { this.W = W; this.H = H; this.ref = Math.min(W, H) / 1080; }

  private at(v: View, d: number) { const vh = Math.pow(v.vh, 1 - d * 0.85) * Math.pow(1080, d * 0.85), s = this.H / vh, cx = lerp(v.cx, 960, d), cy = lerp(v.cy, 540, d), w = this.W / s / 2, h = this.H / s / 2; return { s, cx, cy, r: [cx - w, cy - h, cx + w, cy + h] as [number, number, number, number] }; }
  private cam(c: Ctx, v: View, d: number) { const q = this.at(v, d); c.setTransform(q.s, 0, 0, q.s, this.W / 2 - q.cx * q.s, this.H / 2 - q.cy * q.s); return q; }
  private pen(c: Ctx, s: number, boil = 0, light?: [number, number], weight = 1) { return new Pen(c, { scale: s / this.ref, ink: this.pal.K, boil, light: light ?? this.place.light, weight }); }

  /** Draws the scenery of a shot, large enough for every moment of its camera move. */
  private prepare(o: InkShot) {
    this.pal = inkPalette(o.scene.place, o.scene.look, o.indoor); this.place = makeInkPlace(o.scene.place, this.pal); const views = o.views();
    const sheet = (L: InkLayer): Sheet => {
      const all = views.map(v => this.at(v, L.depth)), m = 12, r: [number, number, number, number] = [Math.min(...all.map(a => a.r[0])) - m, Math.min(...all.map(a => a.r[1])) - m, Math.max(...all.map(a => a.r[2])) + m, Math.max(...all.map(a => a.r[3])) + m], s0 = Math.max(...all.map(a => a.s)), w = r[2] - r[0], h = r[3] - r[1], s = Math.min(s0, Math.sqrt(9e6 / (w * h)));
      const make = (f: (p: Pen) => void) => { const cv = newCanvas(w * s, h * s), x = cv.getContext('2d'); x.setTransform(s, 0, 0, s, -r[0] * s, -r[1] * s); const p = this.pen(x, s, 0, undefined, L.depth > 0.4 ? 0.72 : L.depth > 0.02 ? 0.86 : 1); p.view = r; f(p); return cv; };
      return { L, r, base: L.paint ? make(L.paint) : undefined, lit: L.lit ? make(L.lit) : undefined };
    };
    this.sheets = { back: this.place.back.map(sheet), front: this.place.front.map(sheet) };
  }

  private put(c: Ctx, S: Sheet, o: InkShot, boil: number) {
    const q = this.cam(c, o.v, S.L.depth); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; const [a, b, x, y] = S.r;
    if (S.base) c.drawImage(S.base, a, b, x - a, y - b); if (S.lit && o.power > 0.5) c.drawImage(S.lit, a, b, x - a, y - b);
    if (S.L.animate) { const p = this.pen(c, q.s, boil, undefined, S.L.depth > 0.02 ? 0.86 : 1); p.view = q.r; S.L.animate(p, o.T, o.power); }
  }

  /** Keep the actor layer sharp while the scenery and distant lights move behind it. */
  private focusBackground(c: Ctx, o: InkShot) {
    const { W, H } = this;
    const small = this.backdrop ??= newCanvas(W / 5, H / 5);
    const layer = small.getContext('2d');
    layer.drawImage(c.canvas, 0, 0, small.width, small.height);
    resetCtx(c);
    c.save();
    const close = ['extreme', 'close'].includes(o.shot.spec.camera?.framing ?? '');
    const blur = W * (close ? 0.013 : 0.005);
    c.filter = `blur(${blur}px)`;
    c.drawImage(small, -blur, -blur, W + 2 * blur, H + 2 * blur);
    c.filter = 'none';
    c.fillStyle = 'rgba(12, 9, 34, 0.17)';
    c.fillRect(0, 0, W, H);
    // Lamp reflections along the waterline, seen as discs when out of focus.
    if (o.scene.place.type === 'ghat' && close) {
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 13; i++) {
        const x = W * ((i * 0.618 + 0.09) % 1) + (960 - o.v.cx) * this.ref * 0.2;
        const y = H * (0.46 + 0.14 * Math.sin(i * 17) + 0.01 * Math.sin(i + o.T));
        const r = W * (0.014 + 0.007 * (i % 5));
        glow(c, x, y, r * 3, [255, 140, 53], 0.31);
        blob(c, '#ffc66566', x, y, r, r);
      }
    }
    c.restore();
  }

  private light(c: Ctx, o: InkShot) {
    const { W, H } = this;
    const lamp = o.indoor || this.pal.night > 0.7;
    const right = this.place.light[0] > 0;
    c.save();
    c.globalCompositeOperation = 'screen';
    const x = W * (right ? 1.08 : -0.08);
    const y = H * (lamp ? 0.26 : 0.38);
    glow(c, x, y, W * 0.83, [255, 135, 46], lamp ? 0.28 : 0.36);
    glow(c, W - x, H * 0.75, W, [43, 92, 166], 0.3);
    // Two depths of dust in the incident light. Positions depend only on time.
    for (let i = 0; i < 32; i++) {
      const drift = o.T * (i % 2 ? 0.009 : 0.017);
      const dx = ((i * 0.618 + drift) % 1) * W * 0.69;
      const dy = ((i * 0.387 - drift % 1 + 1) % 1) * H;
      const opacity = (1 - dx / W) * Math.sin(Math.PI * dy / H) ** 2;
      const px = right ? W - dx : dx;
      glow(c, px, dy, this.ref * (i % 2 ? 5 : 11), [255, 197, 96], opacity * 0.65);
    }
    c.restore();
  }

  render(c: Ctx, o: InkShot) {
    const { W, H } = this, key = `${o.shot.index}|${o.shot.hash}`; if (key !== this.key) { this.prepare(o); this.key = key; }
    const pal = this.pal, boil = Math.floor(o.tc * 7.5) % 3, dark = o.power <= 0.5; resetCtx(c); c.fillStyle = pal.sky[3]; c.fillRect(0, 0, W, H);
    for (const S of this.sheets.back) this.put(c, S, o, boil);
    const focus = o.shot.spec.camera?.dof;
    if (focus) this.focusBackground(c, o);
    const q = this.cam(c, o.v, 0), fr = o.shot.spec.camera?.framing ?? 'wide';
    if (!focus && (fr === 'close' || fr === 'extreme' || fr === 'medium')) this.feeling(c, o, boil, q, fr !== 'medium');
    // ---- people: their shadow first, then the drawing. In a hug the bigger person is in front, but one arm goes behind the other one.
    const people = dark ? { ...pal, rim: pal.cool, hot: pal.cool, tone: (x: string) => css(mixc(pal.tone(x), '#0d1636', 0.55)) } : pal, lightOf = (a: ActorFrame): [number, number] => { const l = this.place.lamp; if (!l) return this.place.light; const x = l.x - a.x, y = l.y - (a.headY + 120), m = Math.hypot(x, y) || 1; return [clamp(x / m, -0.92, 0.92) || 0.3, Math.min(-0.3, y / m)]; };
    for (const a of o.actors) this.shadow(c, a, lightOf(a), q, boil, o);
    const arms = o.actors.filter(a => a.over).map(a => ({ ...a, rig: { ...a.rig, only: 'far' as const } })), list: ActorFrame[] = [...arms, ...o.actors.map(a => (a.over ? { ...a, rig: { ...a.rig, arms: { ...a.rig.arms, far: { ...a.rig.arms.far, hide: true } } } } : a))];
    for (const a of list) {
      this.cam(c, o.v, 0); c.translate(a.x, a.y); c.scale(a.scale * a.facing, a.scale); const l = lightOf(a), p = this.pen(c, q.s * a.scale, boil, [l[0] * a.facing, l[1]]), x0 = (q.r[0] - a.x) / a.scale, x1 = (q.r[2] - a.x) / a.scale; p.view = [a.facing > 0 ? x0 : -x1, (q.r[1] - a.y) / a.scale, a.facing > 0 ? x1 : -x0, (q.r[3] - a.y) / a.scale];
      drawInkCharacter(p, a.puppet, a.rig, o.tc, people);
    }
    for (const S of this.sheets.front) this.put(c, S, o, boil);
    if (focus) {
      resetCtx(c);
      this.light(c, o);
    }
    if (dark) { resetCtx(c); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#4a5690'; c.fillRect(0, 0, W, H); }
    resetCtx(c); const R = Math.hypot(W, H) / 2; c.globalCompositeOperation = 'multiply'; c.fillStyle = radial(c, W / 2, H * 0.45, R * 0.52, R * 1.05, [[0, '#ffffff'], [1, css(mixc('#ffffff', pal.K, pal.night > 0.3 ? 0.72 : 0.42))]]); c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'soft-light'; c.globalAlpha = 0.42; c.drawImage(o.grain, 0, 0); resetCtx(c);
  }

  /** Behind a close face the drawing shows the feeling: lines that run to the face, weight from above, or warm rays. */
  private feeling(c: Ctx, o: InkShot, boil: number, q: { s: number; r: [number, number, number, number] }, near: boolean) {
    const inside = o.actors.filter(a => a.x > q.r[0] && a.x < q.r[2]), a = inside.sort((x, y) => Math.abs(x.x - o.v.cx) - Math.abs(y.x - o.v.cx))[0]; if (!a) return; const plan = o.plans.find(p => p.id === a.id)!, moods = plan.moods.filter(m => m.t <= o.t), now = moods.at(-1), mood = now?.mood ?? 'neutral', k = moods.length > 1 ? smooth((o.t - now!.t) / 0.25) : 1;
    const pal = this.pal, p = this.pen(c, q.s, boil), sk = solve(a.puppet.b, a.rig), x = a.x + sk.head.x * a.scale * a.facing, y = a.y + sk.head.y * a.scale, R = a.puppet.b.headRy * a.scale, far = Math.hypot(q.r[2] - q.r[0], q.r[3] - q.r[1]); if (near) { c.globalAlpha = pal.panel[1]; c.fillStyle = pal.panel[0]; c.fillRect(q.r[0], q.r[1], q.r[2] - q.r[0], q.r[3] - q.r[1]); c.globalAlpha = 1; }
    if (['shocked', 'scared', 'surprised', 'angry'].includes(mood)) { p.seed('burst'); p.burst(x, y, R * (2.3 - 0.35 * k), far, 64, R * 0.2, [pal.K, pal.K, pal.K, mood === 'angry' ? pal.accent : pal.rim]); }
    else if (['sad', 'crying', 'tired'].includes(mood)) { p.seed('weight', true); for (let i = 0; i < 46; i++) { const px = lerp(q.r[0], q.r[2], (i + p.rnd()) / 46), e = Math.abs(px - x) / (q.r[2] - q.r[0]) * 2, l = R * (0.9 + 1.5 * p.rnd() + 1.9 * e); p.brush([[px, q.r[1] - 4], [px + 1, q.r[1] + l * 0.5], [px, q.r[1] + l]], t => R * 0.055 * (1 - t) + 0.05, p.rnd() < 0.8 ? pal.K : pal.cool); } }
    else if (!near) return;
    else if (['worried', 'thinking', 'sly'].includes(mood)) { p.seed('doubt', true); for (let i = 0; i < 40; i++) { const u = i / 40, l = R * (0.5 + 1.1 * p.rnd()) * (1 - u * 0.55), px = q.r[0] + u * (q.r[2] - q.r[0]) * 0.8, py = q.r[1] + (1 - u) * (q.r[3] - q.r[1]) * 0.36; p.brush([[px - l * 0.7, py - l * 0.7], [px + l * 0.4, py + l * 0.4]], t => R * 0.05 * (1 - t) + 0.05, pal.K); } }
    else { p.seed('warm', true); p.burst(x, y, R * 1.7, far, 26, R * 0.34, [pal.glow[2], pal.glow[3], pal.rim]); }
  }

  /** The shadow on the floor: one flat black shape, long when the light is low. */
  private shadow(c: Ctx, a: ActorFrame, l: [number, number], q: { s: number; r: [number, number, number, number] }, boil: number, o: InkShot) {
    const b = a.puppet.b, s = a.scale, w = b.hipW * 1.5 * s, low = Math.abs(l[1]) < 0.5 && !o.indoor, dir = l[0] > 0 ? -1 : 1, L = (low ? 1.0 : 0.34) * b.height * s * (0.4 + Math.abs(l[0])), y = a.y + 6 * s, h = 11 * s, d = low ? 0.13 : 0.1; if (y - 40 > q.r[3]) return; const p = this.pen(c, q.s, boil); p.view = q.r; p.seed(`shadow${a.id}`);
    const col = this.pal.night > 0.3 || this.pal.low ? this.pal.K : css(mixc(this.pal.ground, this.pal.K, 0.72)), P: Pt[] = [[a.x - dir * w * 0.9, y - h * 0.2], [a.x - dir * w * 0.4, y - h], [a.x + dir * L * 0.5, y - h * 0.7 + L * d * 0.4], [a.x + dir * L * 0.84, y - h * 0.9 + L * d * 0.8], [a.x + dir * L, y + L * d], [a.x + dir * L * 0.86, y + h * 0.7 + L * d * 0.95], [a.x + dir * L * 0.45, y + h * 0.9 + L * d * 0.55], [a.x - dir * w * 0.5, y + h * 0.8]], Q: Line = p.curve(P);
    p.fill(Q.map(([x, yy]) => [x + (p.rnd() - 0.5) * 3 * s, yy + (p.rnd() - 0.5) * 2 * s]), col); for (let i = 0; i < 7; i++) { const u = 0.25 + i * 0.11, x = a.x + dir * L * u; p.brush([[x, y + L * d * u + (i % 2 ? h : -h)], [x + dir * L * 0.2, y + L * d * (u + 0.2) + (i % 2 ? h * 1.1 : -h * 1.05)]], t => 5 * s * Math.sin(Math.PI * clamp(t + 0.04)), col); }
  }
}
export const inkKnows = (type: string) => type in INK_PLACES;

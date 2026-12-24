// Draws one finished frame: scenery, actors with light, weather, colour, captions.
import type { Film } from './film.ts';
import type { Quality, TimedShot, Timeline, PlaceSpec } from './types.ts';
import type { Canvas, Ctx } from './draw.ts';
import { blob, contactShadow, glow, newCanvas, radial, resetCtx } from './draw.ts';
import { SIZE, cameraAt, type View } from './camera.ts';
import { drawCaption, drawTitle, loadFonts } from './text.ts';
import { actorFrame, endStates, planShot, type ActorFrame, type MouthSource, type Plan } from './motion.ts';
import { bodyOf, colorsOf, solve } from '../library/characters/model.ts';
import { drawCharacter, outfitOf, type Puppet } from '../library/characters/draw.ts';
import { makePlace, type Layer, type Light, type Place } from '../library/places/index.ts';
import type { ActorSpec } from './types.ts';
import { PROPS, UMBRELLA_R, UMBRELLA_UP, propScale } from '../library/props/index.ts';
import { clamp, css, fbm, lerp, prog, rnd, smooth, type RGB } from './util.ts';

const X0 = -480, Y0 = -260, LW = 2880, LH = 1600;
const GRADE: Record<string, [string, number]> = { sad: ['#3b5a8c', 0.2], tender: ['#e09a5b', 0.14], hopeful: ['#f0b060', 0.18], happy: ['#ffc870', 0.16], scary: ['#1f4a4a', 0.28], tense: ['#2f4668', 0.24], mystery: ['#4a3f86', 0.22], calm: ['#6fa0a8', 0.1] };

export function makePuppets(film: Film): Record<string, Puppet> {
  return Object.fromEntries(Object.entries(film.cast).map(([id, dna]) => { const b = bodyOf(dna); return [id, { dna, b, col: colorsOf(dna), fit: outfitOf(dna, b) }]; }));
}

/** Plans for every shot; actors keep their position, mood and props from the previous shot in the same scene. */
export function planAll(film: Film, tl: Timeline, puppets = makePuppets(film)): Plan[][] {
  const places = new Map<number, Place>(); let carry: Record<string, Partial<ActorSpec>> = {}, scene = -1;
  return tl.shots.map(shot => {
    if (shot.scene !== scene) { carry = {}; scene = shot.scene; }
    if (!places.has(scene)) places.set(scene, makePlace(film.spec.scenes[scene].place));
    const g = places.get(scene)!.ground, plans = planShot(shot, puppets, g, carry);
    carry = { ...carry, ...endStates(plans, g, shot.dur) };
    return plans;
  });
}

export class Renderer {
  readonly W: number; readonly H: number;
  private film: Film; private tl: Timeline; private plans: Plan[][]; private mouth: MouthSource;
  private main: Canvas; private M: Ctx; private a: Canvas; private A: Ctx; private b: Canvas; private B: Ctx; private small: Canvas; private S: Ctx;
  private places = new Map<string, { place: Place; bitmaps: Map<Layer, Canvas> }>();
  private q: number;

  constructor(film: Film, tl: Timeline, quality: Quality, mouth: MouthSource) {
    loadFonts(); this.film = film; this.tl = tl; this.mouth = mouth; this.plans = planAll(film, tl);
    [this.W, this.H] = SIZE[tl.format][quality]; this.q = Math.min(1.5, (this.H / 1080) * 1.15);
    this.main = newCanvas(this.W, this.H); this.M = this.main.getContext('2d'); this.a = newCanvas(this.W, this.H); this.A = this.a.getContext('2d'); this.b = newCanvas(this.W, this.H); this.B = this.b.getContext('2d');
    this.small = newCanvas(this.W / 4, this.H / 4); this.S = this.small.getContext('2d');
  }

  private place(spec: PlaceSpec) {
    const key = JSON.stringify(spec); let e = this.places.get(key);
    if (!e) { if (this.places.size > 1) this.places.delete(this.places.keys().next().value!); e = { place: makePlace(spec), bitmaps: new Map() }; this.places.set(key, e); }
    return e;
  }
  /** Camera transform for something at a given depth (0 = with the actors, 1 = infinitely far). */
  private cam(c: Ctx, v: View, depth: number, k = 1) {
    const vh = Math.pow(v.vh, 1 - depth * 0.85) * Math.pow(1080, depth * 0.85), s = (this.H / vh) * k, cx = lerp(v.cx, 960, depth), cy = lerp(v.cy, 540, depth);
    c.setTransform(s, 0, 0, s, (this.W * k) / 2 - cx * s, (this.H * k) / 2 - cy * s); return s;
  }
  private layer(c: Ctx, L: Layer, bm: Map<Layer, Canvas>, v: View, t: number, k = 1) {
    if (L.paint) {
      let cv = bm.get(L);
      if (!cv) { cv = newCanvas(LW * this.q, LH * this.q); const x = cv.getContext('2d'); x.setTransform(this.q, 0, 0, this.q, -X0 * this.q, -Y0 * this.q); L.paint(x); if (L.depth < 0) { const soft = newCanvas(cv.width, cv.height), y = soft.getContext('2d'); y.filter = `blur(${5 * this.q}px)`; y.drawImage(cv, 0, 0); cv = soft; } bm.set(L, cv); }
      this.cam(c, v, L.depth, k); c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high'; c.drawImage(cv, X0, Y0, LW, LH);
    }
    if (L.animate) { this.cam(c, v, L.depth, k); L.animate(c, t); }
  }

  render(frame: number): Canvas {
    const { tl, film, M, W, H } = this; let lo = 0; while (lo < tl.shots.length - 1 && tl.shots[lo + 1].startFrame <= frame) lo++;
    const shot = tl.shots[lo], n = frame - shot.startFrame, t = n / tl.fps, scene = film.spec.scenes[shot.scene], plans = this.plans[lo], { place, bitmaps } = this.place(scene.place), g = place.ground;
    const tc = film.settings.animateOnTwos ? Math.floor(n / 2) * 2 / tl.fps : t;    // people move "on twos", like hand-drawn animation
    const v = cameraAt(shot, plans, g, t, tl.format, film.settings.handheld), power = this.power(shot, t), weather = scene.place.weather ?? 'clear', raining = weather === 'rain' || weather === 'storm', T = shot.start + t;
    const ctx = { t: tc, ground: g, plans, mouth: this.mouth, wet: place.wet }, actors = plans.map(p => actorFrame(p, ctx)).filter(a => a.visible).sort((x, y) => y.z - x.z);
    resetCtx(M); M.fillStyle = '#05060c'; M.fillRect(0, 0, W, H);

    // ---- scenery (softly out of focus in close shots)
    const dof = shot.spec.camera?.dof ?? v.vh < 560;
    const D = dof ? this.S : M, k = dof ? 0.25 : 1; if (dof) { resetCtx(D); D.fillStyle = '#05060c'; D.fillRect(0, 0, W, H); }
    place.back.forEach((L, i) => { resetCtx(D); if (dof) D.filter = `blur(${(W / 1920) * 1.1}px)`; this.layer(D, L, bitmaps, v, T, k); if (i === 0 && raining && place.indoor) { resetCtx(D); if (dof) D.scale(0.25, 0.25); this.rain(D, T, 0.7, weather === 'storm', [], 0); } });
    resetCtx(D); if (power < 0.99) { D.fillStyle = `rgba(7,9,26,${0.72 * (1 - power)})`; D.fillRect(0, 0, W, H); }
    this.cam(D, v, 0.06, k); D.globalCompositeOperation = 'lighter'; place.glows(D, T, power);
    if (dof) { resetCtx(M); M.imageSmoothingEnabled = true; M.imageSmoothingQuality = 'high'; M.drawImage(this.small, -4, -4, W + 8, H + 8); }
    resetCtx(M); if (raining && !place.indoor) this.rain(M, T, 0.55, weather === 'storm', [], 1);

    // ---- people, and the lamps they carry
    const held = this.heldLights(actors, tc); for (const l of held) { this.cam(M, v, 0); glow(M, l.x, l.y, l.r * 0.62, l.color, 0.3 * l.k * (0.35 + 0.65 * place.pal.night)); }
    for (const a of actors) { this.cam(M, v, 0); contactShadow(M, a.x, a.y + 2, a.puppet.b.shW * 1.75 * a.scale, 15 * a.scale + 5, place.indoor ? 0.55 : 0.48); }
    const dry: [number, number, number, number][] = [];
    for (const a of actors) this.actor(a, v, place, tc, power, dry, held);
    for (const l of held) { this.cam(M, v, 0); glow(M, l.x, l.y, 46 * l.s, l.color, 0.75 * l.k); glow(M, l.x, l.y, 150 * l.s, l.color, 0.32 * l.k); }
    resetCtx(M); M.globalAlpha = 1;
    if (raining && !place.indoor) this.rain(M, T, 1, weather === 'storm', dry, 2);
    for (const L of place.front) { resetCtx(M); this.layer(M, L, bitmaps, v, T); }
    this.air(M, v, place, weather, T);

    // ---- colour, vignette, lightning, fades
    resetCtx(M); const gr = GRADE[scene.mood ?? '']; if (gr) { M.globalCompositeOperation = 'soft-light'; M.fillStyle = css(gr[0], Math.min(1, gr[1] * 2.2)); M.fillRect(0, 0, W, H); M.globalCompositeOperation = 'source-over'; }
    const R = Math.hypot(W, H) / 2; M.fillStyle = radial(M, W / 2, H * 0.48, R * 0.5, R * 1.06, [[0, 'rgba(6,5,16,0)'], [1, `rgba(6,5,16,${0.42 + 0.16 * place.pal.night})`]]); M.fillRect(0, 0, W, H);
    for (const a of shot.actions) if (a.do === 'lightning' && t >= a.t && t < a.t + 0.7) { const d = t - a.t, f = Math.max(Math.exp(-d / 0.07), d > 0.16 ? 0.7 * Math.exp(-(d - 0.16) / 0.1) : 0); M.globalCompositeOperation = 'screen'; M.fillStyle = `rgba(205,220,255,${0.6 * f * (place.indoor ? 0.5 : 1)})`; M.fillRect(0, 0, W, H); M.globalCompositeOperation = 'source-over'; }
    const black = Math.max(shot.fadeIn ? 1 - smooth(prog(t, 0, shot.fadeIn)) : 0, shot.fadeOut ? smooth(prog(t, shot.dur - shot.fadeOut, shot.dur - 1 / tl.fps)) : 0);
    if (black > 0) { M.fillStyle = `rgba(4,4,10,${black})`; M.fillRect(0, 0, W, H); }

    // ---- words
    if (lo === 0 && film.spec.titleCard !== false) drawTitle(M, W, H, tl.format, film.spec.title, film.spec.subtitle, t, typeof film.spec.titleCard === 'object' ? film.spec.titleCard.seconds ?? 3.2 : 3.2, typeof film.spec.titleCard === 'object' ? film.spec.titleCard.y : undefined);
    const caps = { ...film.settings.captions, ...(film.spec.captions ?? {}) };
    if (caps.burn && shot.spec.captions !== false) for (const l of shot.lines) if (T >= l.start && T < l.end + 0.25) { const next = shot.lines[shot.lines.indexOf(l) + 1]; if (!next || T < next.start) { resetCtx(M); drawCaption(M, W, H, tl.format, caps, l, T - l.start); } }
    resetCtx(M); return this.main;
  }

  /** Lamp brightness: "lights" actions switch it, with a short flicker. */
  private power(shot: TimedShot, t: number) {
    let p = 1; for (const a of shot.actions) if (a.do === 'lights' && t >= a.t) { const on = a.value !== 'off' && a.value !== false; if (a.value === 'flicker') { const d = t - a.t; p = d < (a.dur ?? 1.2) ? (rnd(Math.floor(d * 14) + 3) > 0.45 ? 1 : 0.25) : 1; } else { const d = clamp((t - a.t) / 0.14); p = on ? d : 1 - d; } }
    return p;
  }

  private heldLights(actors: ActorFrame[], t: number): (Light & { s: number })[] {
    return actors.flatMap(a => (['far', 'near'] as const).flatMap(side => { const L = PROPS[a.rig.props[side] ?? '']?.light; if (!L) return []; const sk = solve(a.puppet.b, a.rig), u = propScale(a.puppet.b.headRy) * a.scale, f = 1 + L.flicker * (fbm(t * 6, a.z * 50 + 3) + 0.4 * Math.sin(t * 29)); return [{ x: a.x + sk.hand[side].x * a.scale * a.facing + L.dx * u * a.facing, y: a.y + sk.hand[side].y * a.scale + L.dy * u, r: L.r * u, color: L.color, k: L.k * f, s: u }]; }));
  }

  private actor(a: ActorFrame, v: View, place: Place, t: number, power: number, dry: [number, number, number, number][], held: Light[]) {
    const { M, A, B, W, H } = this, b = a.puppet.b, umb = a.rig.props.far === 'umbrella' || a.rig.props.near === 'umbrella';
    const s = this.H / v.vh, sx = (x: number) => W / 2 + (x - v.cx) * s, sy = (y: number) => H / 2 + (y - v.cy) * s, reachX = (umb ? 330 : 260) * a.scale, topY = a.y - (b.height + (umb ? 250 : 130)) * a.scale;
    const x0 = Math.floor(clamp(sx(a.x - reachX), 0, W)), x1 = Math.ceil(clamp(sx(a.x + reachX), 0, W)), y0 = Math.floor(clamp(sy(topY), 0, H)), y1 = Math.ceil(clamp(sy(a.y + 40 * a.scale), 0, H)), bw = x1 - x0, bh = y1 - y0;
    if (bw <= 0 || bh <= 0) return;
    if (umb) { const sk = solve(b, a.rig), side = a.rig.props.far === 'umbrella' ? 'far' : 'near', hx = a.x + sk.hand[side].x * a.scale * a.facing, hy = a.y + sk.hand[side].y * a.scale; const uu = propScale(b.headRy) * a.scale; dry.push([sx(hx - UMBRELLA_R * uu), sx(hx + UMBRELLA_R * uu), sy(hy - (UMBRELLA_UP + 40) * uu), sy(a.y)]); }
    for (const c of [A, B]) { resetCtx(c); c.clearRect(x0, y0, bw, bh); c.save(); c.beginPath(); c.rect(x0, y0, bw, bh); c.clip(); }
    this.cam(A, v, 0); A.translate(a.x, a.y); A.scale(a.scale * a.facing, a.scale); drawCharacter(A, a.puppet, a.rig, t, place.wet);
    A.setTransform(1, 0, 0, 1, 0, 0); A.globalCompositeOperation = 'source-over'; A.globalAlpha = 1; B.drawImage(this.a, x0, y0, bw, bh, x0, y0, bw, bh);
    // light: the place's own light plus every lamp nearby
    const L: RGB = place.lights.some(l => l.electric) ? [place.pal.amb[0] * lerp(0.5, 1, power), place.pal.amb[1] * lerp(0.5, 1, power), place.pal.amb[2] * lerp(0.68, 1, power)] : [...place.pal.amb] as RGB; let rimX: number = place.pal.dir, best = 0, rimC: RGB = place.pal.key;
    for (const l of [...place.lights, ...held]) { const d = Math.hypot(a.x - l.x, a.y - 300 * a.scale - l.y), f = l.k * (l.electric ? power : 1) * Math.pow(clamp(1 - d / l.r), 1.2); L[0] += l.color[0] * f; L[1] += l.color[1] * f; L[2] += l.color[2] * f; if (f > best) { best = f; rimX = l.x >= a.x ? 1 : -1; rimC = l.color; } }
    for (let i = 0; i < 3; i++) L[i] *= 1.1;   // faces sit a little brighter than the scenery, so eyes go to them first
    A.globalCompositeOperation = 'multiply'; A.fillStyle = css(L); A.fillRect(x0, y0, bw, bh);
    const gx = A.createLinearGradient(rimX > 0 ? x1 : x0, 0, rimX > 0 ? x0 : x1, 0); gx.addColorStop(0.25, 'rgba(255,255,255,1)'); gx.addColorStop(0.8, 'rgb(196,190,214)'); A.fillStyle = gx; A.fillRect(x0, y0, bw, bh);
    A.globalCompositeOperation = 'destination-in'; A.drawImage(this.b, x0, y0, bw, bh, x0, y0, bw, bh);
    resetCtx(M); M.drawImage(this.a, x0, y0, bw, bh, x0, y0, bw, bh);
    // thin edge of light on the side of the lamp or moon
    const e = 3.2 * a.scale * s; B.globalCompositeOperation = 'destination-out'; B.drawImage(this.a, x0, y0, bw, bh, x0 - rimX * e, y0 + e * 0.5, bw, bh); B.globalCompositeOperation = 'source-in'; B.fillStyle = css(rimC); B.fillRect(x0, y0, bw, bh);
    M.globalCompositeOperation = 'lighter'; M.globalAlpha = clamp((0.24 + 0.4 * place.pal.night * (0.5 + best)) * (place.indoor ? 0.6 : 1)); M.drawImage(this.b, x0, y0, bw, bh, x0, y0, bw, bh); resetCtx(M);
    A.restore(); B.restore();
  }

  private rain(c: Ctx, t: number, near: number, heavy: boolean, dry: [number, number, number, number][], salt: number) {
    const { W, H } = this, n = Math.round((heavy ? 420 : 270) * (near < 1 ? 1.2 : 0.62) * (W / H > 1 ? 1 : 0.7)), len = H * (0.035 + 0.05 * near), wind = heavy ? 0.26 : 0.12;
    c.strokeStyle = `rgba(212,225,248,${near < 1 ? 0.26 : 0.4})`; c.lineWidth = Math.max(0.8, (H / 1080) * (near < 1 ? 1.2 : 2)); c.lineCap = 'round'; c.beginPath();
    for (let i = 0; i < n; i++) {
      const sp = (1.7 + rnd(i + salt * 500) * 0.7) * (0.6 + near * 0.6), cyc = t * sp + rnd(i * 1.7 + salt), row = Math.floor(cyc), y = (cyc - row) * (H + len * 2) - len, x = rnd(i * 3.1 + row * 7.7 + salt * 91) * (W * 1.3) - y * wind;
      if (dry.some(([a, b, d, e]) => x > a && x < b && y > d && y < e)) continue; c.moveTo(x, y); c.lineTo(x - len * wind, y + len);
    }
    c.stroke();
  }

  /** Dust in rooms, fireflies on clear nights, drifting fog. */
  private air(c: Ctx, v: View, place: Place, weather: string, t: number) {
    resetCtx(c); this.cam(c, v, 0);
    if (weather === 'fog') for (let i = 0; i < 9; i++) { const x = ((rnd(i) * 3400 + t * (14 + 10 * rnd(i + 3))) % 3400) - 760, y = 640 + rnd(i + 7) * 340, r = 380 + rnd(i + 9) * 240; c.save(); c.translate(x, y); c.scale(1, 0.34); c.fillStyle = radial(c, 0, 0, 0, r, [[0, css(place.pal.haze, 0.36)], [1, css(place.pal.haze, 0)]]); c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
    c.globalCompositeOperation = 'lighter';
    if (place.indoor) for (let i = 0; i < 34; i++) { const x = 200 + rnd(i) * 1500 + fbm(t * 0.12, i) * 60, y = 160 + rnd(i + 50) * 760 + fbm(t * 0.1, i + 60) * 46; blob(c, `rgba(255,232,190,${0.1 + 0.22 * Math.max(0, Math.sin(t * 0.7 + i))})`, x, y, 1.3 + rnd(i + 9) * 1.6); }
    else if (place.pal.night > 0.6 && (weather === 'clear' || weather === 'cloudy')) for (let i = 0; i < 16; i++) { const on = Math.max(0, Math.sin(t * (1 + rnd(i)) + i * 2)); glow(c, 100 + rnd(i) * 1720 + fbm(t * 0.25, i) * 130, 640 + rnd(i + 20) * 260 + fbm(t * 0.3, i + 30) * 70, 15, [215, 255, 130], on * 0.8); }
    resetCtx(c);
  }
}

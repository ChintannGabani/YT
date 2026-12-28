// Draws one finished frame: scenery, actors with light, weather, colour, captions.
import type { Film } from './film.ts';
import type { Quality, TimedAction, TimedShot, Timeline, PlaceSpec } from './types.ts';
import type { Canvas, Ctx } from './draw.ts';
import { blob, contactShadow, glow, linear, newCanvas, poly, radial, resetCtx } from './draw.ts';
import { SIZE, cameraAt, type View } from './camera.ts';
import { drawCaption, drawCard, drawEndCard, drawTitle, loadFonts } from './text.ts';
import { actorFrame, endStates, planShot, type ActorFrame, type MouthSource, type Plan } from './motion.ts';
import { bodyOf, colorsOf, solve } from '../library/characters/model.ts';
import { drawCharacter, outfitOf, type Puppet } from '../library/characters/draw.ts';
import { makePlace, type Layer, type Light, type Place } from '../library/places/index.ts';
import type { ActorSpec } from './types.ts';
import { LOOKS, type Look } from '../library/looks.ts';
import { sunAt } from '../library/places/kit.ts';
import { InkStage } from '../library/ink/stage.ts';
import { letterInsert } from './letter.ts';
import { inkBody } from '../library/ink/people.ts';
import { inkPalette } from '../library/ink/palette.ts';
import { filmTitle, inkCaption, inkCard, inkEnd, inkTitle } from '../library/ink/words.ts';
import { PROPS, UMBRELLA_R, UMBRELLA_UP, propScale } from '../library/props/index.ts';
import { clamp, css, fbm, lerp, mixc, prog, rnd, rng, smooth, type RGB } from './util.ts';

const X0 = -480, Y0 = -260, LW = 2880, LH = 1600, CARD_SECONDS = 1.8;
const GRADE: Record<string, [string, number]> = { sad: ['#3b5a8c', 0.2], tender: ['#e09a5b', 0.14], hopeful: ['#f0b060', 0.18], happy: ['#ffc870', 0.16], scary: ['#1f4a4a', 0.28], tense: ['#2f4668', 0.24], mystery: ['#4a3f86', 0.22], calm: ['#6fa0a8', 0.1] };

export function makePuppets(film: Film): Record<string, Puppet> {
  return Object.fromEntries(Object.entries(film.cast).map(([id, dna]) => { const b = film.drawing === 'ink' ? inkBody(dna) : bodyOf(dna); return [id, { dna, b, col: colorsOf(dna), fit: outfitOf(dna, b) }]; }));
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
  private main: Canvas; private M: Ctx; private a: Canvas; private A: Ctx; private b: Canvas; private B: Ctx; private small: Canvas; private S: Ctx; private soft: Canvas; private F: Ctx;
  private places = new Map<string, { place: Place; bitmaps: Map<Layer, Canvas> }>();
  private q: number; private ink: InkStage | null;   // ink = the comic drawing, see library/ink

  constructor(film: Film, tl: Timeline, quality: Quality, mouth: MouthSource) {
    loadFonts(); this.film = film; this.tl = tl; this.mouth = mouth; this.plans = planAll(film, tl);
    [this.W, this.H] = SIZE[tl.format][quality]; this.ink = film.drawing === 'ink' ? new InkStage(this.W, this.H) : null; this.q = Math.min(1.5, (this.H / 1080) * 1.15);
    this.main = newCanvas(this.W, this.H); this.M = this.main.getContext('2d'); this.a = newCanvas(this.W, this.H); this.A = this.a.getContext('2d'); this.b = newCanvas(this.W, this.H); this.B = this.b.getContext('2d');
    this.small = newCanvas(this.W / 4, this.H / 4); this.S = this.small.getContext('2d'); this.soft = newCanvas(this.W / 4, this.H / 4); this.F = this.soft.getContext('2d');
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

  /** What the camera sees. Ink, vertical, wide shot: people stand higher, so the captions are under their feet; they stand lower under a title or a big card, and move down when the end card comes. */
  private look(shot: TimedShot, plans: Plan[], g: Place['ground'], t: number): View {
    const v = cameraAt(shot, plans, g, t, this.tl.format, this.film.settings.handheld); if (!this.ink || this.tl.format !== 'short' || (shot.spec.camera?.framing ?? 'wide') !== 'wide') return v;
    const end = shot.endCard ? smooth(prog(t, shot.dur - shot.endCard - 0.9, shot.dur - shot.endCard + 0.1)) : 0; const words = shot.title || shot.actions.some(a => a.do === 'card' && a.style !== 'place'); return { ...v, cy: v.cy + v.vh * lerp(words ? 0.05 : 0.2, -0.03, end) };
  }

  render(frame: number): Canvas {
    const { tl, film, M, W, H } = this; let lo = 0; while (lo < tl.shots.length - 1 && tl.shots[lo + 1].startFrame <= frame) lo++;
    const shot = tl.shots[lo], n = frame - shot.startFrame, t = n / tl.fps, scene = film.spec.scenes[shot.scene], plans = this.plans[lo], { place, bitmaps } = this.place(scene.place), g = place.ground;
    const tc = film.settings.animateOnTwos ? Math.floor(n / 2) * 2 / tl.fps : t;    // people move "on twos", like hand-drawn animation
    const v = this.look(shot, plans, g, t), power = this.power(shot, t), weather = scene.place.weather ?? 'clear', look = LOOKS[scene.look ?? film.spec.look ?? film.settings.look ?? 'cinema'] ?? LOOKS.cinema, raining = weather === 'rain' || weather === 'storm', T = shot.start + t;
    const ctx = { t: tc, ground: g, plans, mouth: this.mouth, wet: place.wet }, actors = plans.map(p => actorFrame(p, ctx)).filter(a => a.visible).sort((x, y) => y.z - (y.over ? 0.3 : 0) - (x.z - (x.over ? 0.3 : 0)));
    if (this.ink) this.ink.render(M, { shot, scene, actors, plans, v, views: () => Array.from({ length: 13 }, (_, i) => this.look(shot, plans, g, shot.dur * i / 12)), t, tc, T, power, indoor: place.indoor, grain: this.paper ??= paperSheet(W, H) });
    else {
    resetCtx(M); M.fillStyle = '#05060c'; M.fillRect(0, 0, W, H);

    // ---- scenery (softly out of focus in close shots)
    const dof = shot.spec.camera?.dof ?? v.vh < 560;
    const D = dof ? this.S : M, k = dof ? 0.25 : 1; if (dof) { resetCtx(D); D.fillStyle = '#05060c'; D.fillRect(0, 0, W, H); }
    place.back.forEach((L, i) => { resetCtx(D); if (dof) D.filter = `blur(${(W / 1920) * 1.1}px)`; this.layer(D, L, bitmaps, v, T, k); if (i === 0 && raining && place.indoor) { resetCtx(D); if (dof) D.scale(0.25, 0.25); this.rain(D, T, 0.7, weather === 'storm', [], 0); } });
    resetCtx(D); if (power < 0.99) { D.fillStyle = `rgba(7,9,26,${0.72 * (1 - power)})`; D.fillRect(0, 0, W, H); }
    this.cam(D, v, 0.06, k); D.globalCompositeOperation = 'lighter'; place.glows(D, T, power);
    if (dof) { resetCtx(M); M.imageSmoothingEnabled = true; M.imageSmoothingQuality = 'high'; M.drawImage(this.small, -4, -4, W + 8, H + 8); }
    resetCtx(M); if (raining && !place.indoor) this.rain(M, T, 0.55, weather === 'storm', [], 1);

    if (look.rays) this.rays(M, v, place, weather, T, look.rays * 0.85, false);

    // ---- people, and the lamps they carry
    const held = this.heldLights(actors, tc); for (const l of held) { this.cam(M, v, 0); glow(M, l.x, l.y, l.r * 0.62, l.color, (look.pool ? 0.46 : 0.3) * l.k * (0.35 + 0.65 * place.pal.night)); if (look.pool && place.pal.night > 0.2) { M.save(); M.translate(l.x, actors[0].y + 6); M.scale(1, 0.24); glow(M, 0, 0, l.r * 0.72, l.color, 0.5 * l.k * place.pal.night); M.restore(); } }
    for (const a of actors) { this.cam(M, v, 0); contactShadow(M, a.x, a.y + 2, a.puppet.b.shW * 1.75 * a.scale, 15 * a.scale + 5, place.indoor ? 0.55 : 0.48); }
    const dry: [number, number, number, number][] = [];
    // in a hug the bigger person is in front, but their far arm goes behind the other one
    const arms = actors.filter(a => a.over).map(a => ({ ...a, rig: { ...a.rig, only: 'far' as const } })), paint = [...arms, ...actors.map(a => (a.over ? { ...a, rig: { ...a.rig, arms: { ...a.rig.arms, far: { ...a.rig.arms.far, hide: true } } } } : a))];
    for (const a of paint) this.actor(a, v, place, tc, power, dry, held, look, scene.place.time ?? 'day');
    for (const l of held) { this.cam(M, v, 0); glow(M, l.x, l.y, 46 * l.s, l.color, 0.75 * l.k); glow(M, l.x, l.y, 150 * l.s, l.color, 0.32 * l.k); }
    resetCtx(M); M.globalAlpha = 1;
    if (raining && !place.indoor) this.rain(M, T, 1, weather === 'storm', dry, 2);
    for (const L of place.front) { resetCtx(M); this.layer(M, L, bitmaps, v, T); }
    this.air(M, v, place, weather, T);
    if (look.rays) this.rays(M, v, place, weather, T, look.rays * 0.28, true);
    this.finish(M, v, actors, place, look);

    // ---- colour, vignette, lightning, fades
    resetCtx(M); const gr = GRADE[scene.mood ?? '']; if (gr) { M.globalCompositeOperation = 'soft-light'; M.fillStyle = css(gr[0], Math.min(1, gr[1] * 2.2 * look.mood)); M.fillRect(0, 0, W, H); M.globalCompositeOperation = 'source-over'; }
    const R = Math.hypot(W, H) / 2; M.fillStyle = radial(M, W / 2, H * 0.48, R * 0.5, R * 1.06, [[0, css(look.edge, 0)], [1, css(look.edge, Math.min(0.95, (0.42 + 0.16 * place.pal.night) * look.vignette))]]); M.fillRect(0, 0, W, H);
    }
    for (const a of shot.actions) if (a.do === 'lightning' && t >= a.t && t < a.t + 0.7) { const d = t - a.t, f = Math.max(Math.exp(-d / 0.07), d > 0.16 ? 0.7 * Math.exp(-(d - 0.16) / 0.1) : 0); M.globalCompositeOperation = 'screen'; M.fillStyle = `rgba(205,220,255,${0.6 * f * (place.indoor ? 0.5 : 1)})`; M.fillRect(0, 0, W, H); M.globalCompositeOperation = 'source-over'; }
    const black = Math.max(shot.fadeIn ? 1 - smooth(prog(t, 0, shot.fadeIn)) : 0, shot.fadeOut ? smooth(prog(t, shot.dur - shot.fadeOut, shot.dur - 1 / tl.fps)) : 0);
    if (black > 0) { M.fillStyle = `rgba(4,4,10,${black})`; M.fillRect(0, 0, W, H); }

    this.words(M, W, H, shot, t, plans, place); resetCtx(M); return this.main;
  }

  /** Title, cards, end card and captions. Also used by the picture check, on an empty picture. */
  private words(M: Ctx, W: number, H: number, shot: TimedShot, t: number, plans: Plan[], place: Place, pal = this.ink?.pal) {
    const { tl, film } = this, T = shot.start + t;
    const cinema = pal && film.spec.scenes[shot.scene].look === 'cinema';
    if (shot.title) {
      if (cinema && !film.spec.subtitle) filmTitle(M, W, H, film.spec.title, t, shot.title.seconds, shot.title.y);
      else if (pal) inkTitle(M, W, H, tl.format, film.spec.title, film.spec.subtitle, t, shot.title.seconds, pal, shot.title.y);
      else drawTitle(M, W, H, tl.format, film.spec.title, film.spec.subtitle, t, shot.title.seconds, shot.title.y);
    }
    for (const a of shot.actions) {
      const duration = a.dur ?? CARD_SECONDS;
      if (a.do !== 'card' || t < a.t || t >= a.t + duration) continue;
      if (a.style === 'letter') {
        letterInsert(M, W, H, a.text ?? '', a.sub ?? '', t - a.t, duration);
        continue;
      }
      const card = { ...a, ...this.freeSpot(a, shot, plans, place) };
      if (pal) inkCard(M, W, H, tl.format, card, t - a.t, duration, pal);
      else drawCard(M, W, H, tl.format, card, t - a.t, duration);
    }
    if (shot.endCard && film.spec.endCard) {
      const elapsed = t - (shot.dur - shot.endCard);
      if (cinema && !film.spec.endCard.sub) filmTitle(M, W, H, film.spec.endCard.text, elapsed, shot.endCard);
      else if (pal) inkEnd(M, W, H, tl.format, film.spec.endCard, elapsed, shot.endCard, pal);
      else drawEndCard(M, W, H, tl.format, film.spec.endCard, elapsed, shot.endCard);
    }
    const caps = { ...film.settings.captions, ...(film.spec.captions ?? {}) };
    if (caps.burn && shot.spec.captions !== false) for (const l of shot.lines) if (T >= l.start && T < l.end + 0.25) { const next = shot.lines[shot.lines.indexOf(l) + 1]; if (!next || T < next.start) { resetCtx(M); if (pal) inkCaption(M, W, H, tl.format, caps, l, T - l.start, pal); else drawCaption(M, W, H, tl.format, caps, l, T - l.start); } }
  }

  /** What is in the picture at one moment of a shot, without drawing it: the camera, the people, and the words on their own. */
  peek(i: number, t: number) {
    const shot = this.tl.shots[i], plans = this.plans[i], scene = this.film.spec.scenes[shot.scene], { place } = this.place(scene.place), g = place.ground, pal = this.ink ? inkPalette(scene.place, scene.look, place.indoor) : undefined;
    return { shot, plans, g, view: this.look(shot, plans, g, t), actors: plans.map(p => actorFrame(p, { t, ground: g, plans, mouth: this.mouth, wet: false, plain: true })).filter(a => a.visible), words: (c: Ctx, w: number, h: number) => this.words(c, w, h, shot, t, plans, place, pal) };
  }

  private spots = new Map<TimedAction, { x: number; y: number }>();
  /** Where a card can stand without covering a face. Chosen once per card, so it never jumps. */
  private freeSpot(a: TimedAction, shot: TimedShot, plans: Plan[], place: Place): { x?: number; y?: number } {
    if (a.y !== undefined || a.style === 'place') return {}; const hit = this.spots.get(a); if (hit) return hit; const { tl, W, H } = this, short = tl.format === 'short', heads: [number, number, number, number][] = [];
    for (const t of [a.t + 0.2, a.t + (a.dur ?? CARD_SECONDS) * 0.9]) { const v = this.look(shot, plans, place.ground, t), s = H / v.vh, fc = { t, ground: place.ground, plans, mouth: this.mouth, wet: false }; for (const p of plans) { const f = actorFrame(p, fc); if (!f.visible) continue; const x = W / 2 + (f.x - v.cx) * s, y = H / 2 + (f.headY - v.cy) * s, r = f.puppet.b.headRy * f.scale * s; heads.push([x - r, y - r * 1.5, x + r, y + r * 1.05]); } }
    const w = W * (short ? 0.62 : 0.34), h = H * (short ? 0.15 : 0.26), all = short ? [[0.5, 0.15], [0.5, 0.1], [0.5, 0.45]] : [[0.5, 0.2], [0.24, 0.32], [0.76, 0.32], [0.5, 0.62]];
    const cover = ([x, y]: number[]) => heads.reduce((m, [x0, y0, x1, y1]) => m + Math.max(0, Math.min(x1, x * W + w / 2) - Math.max(x0, x * W - w / 2)) * Math.max(0, Math.min(y1, y * H + h / 2) - Math.max(y0, y * H - h / 2)), 0);
    let best = all[0], low = Infinity; for (const p of all) { const n = cover(p); if (n < low - 1) { low = n; best = p; } } const spot = { x: best[0], y: best[1] }; this.spots.set(a, spot); return spot;
  }

  /** Lamp brightness: "lights" actions switch it, with a short flicker. */
  private power(shot: TimedShot, t: number) {
    let p = 1; for (const a of shot.actions) if (a.do === 'lights' && t >= a.t) { const on = a.value !== 'off' && a.value !== false; if (a.value === 'flicker') { const d = t - a.t; p = d < (a.dur ?? 1.2) ? (rnd(Math.floor(d * 14) + 3) > 0.45 ? 1 : 0.25) : 1; } else { const d = clamp((t - a.t) / 0.14); p = on ? d : 1 - d; } }
    return p;
  }

  private heldLights(actors: ActorFrame[], t: number): (Light & { s: number })[] {
    return actors.flatMap(a => (['far', 'near'] as const).flatMap(side => { const L = PROPS[a.rig.props[side] ?? '']?.light; if (!L) return []; const sk = solve(a.puppet.b, a.rig), u = propScale(a.puppet.b.headRy) * a.scale, f = 1 + L.flicker * (fbm(t * 6, a.z * 50 + 3) + 0.4 * Math.sin(t * 29)); return [{ x: a.x + sk.hand[side].x * a.scale * a.facing + L.dx * u * a.facing, y: a.y + sk.hand[side].y * a.scale + L.dy * u, r: L.r * u, color: L.color, k: L.k * f, s: u }]; }));
  }

  private actor(a: ActorFrame, v: View, place: Place, t: number, power: number, dry: [number, number, number, number][], held: Light[], look: Look, time: string) {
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
    if (look.form) { const hy = sy(a.y - b.height * a.scale), fy = sy(a.y); A.fillStyle = linear(A, 0, hy, 0, fy, [[0.3, 'rgb(255,255,255)'], [1, css(mixc('#ffffff', '#a99cc4', 0.62 * Math.min(1, look.form)))]]); A.fillRect(x0, y0, bw, bh); }
    A.globalCompositeOperation = 'destination-in'; A.drawImage(this.b, x0, y0, bw, bh, x0, y0, bw, bh);
    if (!a.rig.only) this.onFloor(place, look, time, rimX, best, sy(a.y), [x0, y0, bw, bh]);
    resetCtx(M); M.drawImage(this.a, x0, y0, bw, bh, x0, y0, bw, bh);
    // soft shade on the side away from the light, so people look round and not cut from paper
    // the person's own shape, moved a little; where the frame cuts the person, the shape goes on, so no light line appears on the picture's edge
    const moved = (dx: number, dy: number) => { B.drawImage(this.a, x0, y0, bw, bh, x0 + dx, y0 + dy, bw, bh); const ex = Math.abs(dx) + 2, ey = Math.abs(dy) + 2; if (dx < 0 && x0 + bw >= W) B.drawImage(this.a, W - 2, y0, 1, bh, W - ex, y0 + dy, ex, bh); if (dx > 0 && x0 <= 0) B.drawImage(this.a, 1, y0, 1, bh, 0, y0 + dy, ex, bh); if (dy > 0 && y0 <= 0) B.drawImage(this.a, x0, 1, bw, 1, x0 + dx, 0, bw, ey); if (dy < 0 && y0 + bh >= H) B.drawImage(this.a, x0, H - 2, bw, 1, x0 + dx, H - ey, bw, ey); };
    if (look.form) { const w = 15 * a.scale * s; B.globalCompositeOperation = 'source-over'; B.clearRect(x0, y0, bw, bh); B.drawImage(this.a, x0, y0, bw, bh, x0, y0, bw, bh); B.globalCompositeOperation = 'destination-out'; moved(rimX * w, -w * 0.35); B.globalCompositeOperation = 'source-in'; B.fillStyle = '#3a2350'; B.fillRect(x0, y0, bw, bh); M.globalCompositeOperation = 'multiply'; M.globalAlpha = clamp(0.3 * look.form); M.drawImage(this.b, x0, y0, bw, bh, x0, y0, bw, bh); resetCtx(M); B.globalCompositeOperation = 'source-over'; B.clearRect(x0, y0, bw, bh); B.drawImage(this.a, x0, y0, bw, bh, x0, y0, bw, bh); }
    // thin edge of light on the side of the lamp or moon
    const e = 3.2 * a.scale * s; B.globalCompositeOperation = 'destination-out'; moved(-rimX * e, e * 0.5); B.globalCompositeOperation = 'source-in'; B.fillStyle = css(rimC); B.fillRect(x0, y0, bw, bh);
    M.globalCompositeOperation = 'lighter'; M.globalAlpha = clamp((0.24 + 0.4 * place.pal.night * (0.5 + best)) * (place.indoor ? 0.6 : 1)); M.drawImage(this.b, x0, y0, bw, bh, x0, y0, bw, bh); resetCtx(M);
    A.restore(); B.restore();
  }

  /** The shadow a person throws and, on wet or polished floors, their reflection. Drawn small and stretched, which makes them soft. */
  private onFloor(place: Place, look: Look, time: string, light: number, lamp: number, fy: number, [x0, y0, bw, bh]: [number, number, number, number]) {
    const { M, S, W, H } = this; if (!look.shadow || fy > H * 1.02) return;
    const put = (len: number, skew: number, alpha: number, dark: boolean) => {
      resetCtx(S); S.clearRect(0, 0, W, H); if (dark) S.filter = 'blur(1.4px)'; S.setTransform(0.25, 0, -skew * 0.25, -len * 0.25, skew * fy * 0.25, fy * (1 + len) * 0.25); S.drawImage(this.a, x0, y0, bw, bh, x0, y0, bw, bh); resetCtx(S);
      const end = fy + (fy - y0) * len; S.globalCompositeOperation = dark ? 'source-in' : 'destination-in'; S.fillStyle = linear(S, 0, fy * 0.25, 0, end * 0.25, [[0, dark ? 'rgba(14,9,30,1)' : 'rgba(0,0,0,1)'], [1, dark ? 'rgba(14,9,30,0.25)' : 'rgba(0,0,0,0)']]); S.fillRect(0, 0, W, H);
      resetCtx(M); M.globalAlpha = alpha; M.imageSmoothingEnabled = true; const top = Math.max(0, Math.floor((fy - 8) / 4)), h = Math.min(H / 4, Math.ceil(end / 4) + 4) - top; if (h > 0) M.drawImage(this.small, 0, top, W / 4, h, 0, top * 4, W, h * 4); resetCtx(M);
    };
    const low = time === 'dawn' || time === 'evening', night = place.pal.night > 0.5;
    if (place.indoor) put(0.2, -light * 0.42, 0.26 * look.shadow, true); else if (!place.wet) put(low ? 0.62 : night ? 0.44 : 0.3, -light * (low ? 0.75 : 0.5), (low ? 0.4 : night ? 0.2 + 0.3 * Math.min(1, lamp) : 0.36) * look.shadow, true);
    const gloss = place.wet ? 0.26 : place.gloss ?? 0; if (gloss) put(0.9, 0, gloss, false);
  }

  /** Beams of light: from the sun or moon outside, through windows inside. */
  private rays(c: Ctx, v: View, place: Place, weather: string, t: number, k: number, front: boolean) {
    resetCtx(c); c.globalCompositeOperation = 'lighter';
    if (place.shafts) { this.cam(c, v, 0.05); for (const [i, s] of place.shafts.entries()) for (const w of [1, 0.86, 0.7, 0.52, 0.32]) { const f = s.k * k * 0.22 * (0.9 + 0.1 * Math.sin(t * 0.6 + i)); c.fillStyle = linear(c, 0, s.y, 0, s.y + s.len, [[0, css(s.color ?? place.pal.key, f)], [0.75, css(s.color ?? place.pal.key, f * 0.4)], [1, css(s.color ?? place.pal.key, 0)]]); poly(c, [[s.x - s.w0 / 2 * w, s.y], [s.x + s.w0 / 2 * w, s.y], [s.x + s.dx + s.w1 / 2 * w, s.y + s.len], [s.x + s.dx - s.w1 / 2 * w, s.y + s.len]]); c.fill(); } }
    else if (!place.indoor && weather === 'clear') {
      const sun = sunAt(place.pal, 610), n = place.pal.night, a = (n > 0.5 ? 0.05 : n > 0.1 ? 0.13 : 0.075) * k; this.cam(c, v, 0.7);
      for (let i = 0; i < 7; i++) { const ang = -1.15 * place.pal.dir + (i - 3) * 0.24 + Math.sin(t * 0.09 + i * 1.7) * 0.05, L = 1700, w = 0.035 + 0.05 * rnd(i + 5), f = a * (0.55 + 0.45 * Math.sin(t * 0.35 + i * 2.1)); c.fillStyle = radial(c, sun.x, sun.y, 40, L, [[0, css(place.pal.key, f * 0.34)], [0.5, css(place.pal.key, f * 0.17)], [1, css(place.pal.key, 0)]]); for (const m of [1, 0.75, 0.5, 0.28]) { const q = w * m; poly(c, [[sun.x, sun.y], [sun.x + Math.sin(ang - q) * L, sun.y + Math.cos(ang - q) * L], [sun.x + Math.sin(ang + q) * L, sun.y + Math.cos(ang + q) * L]]); c.fill(); } }
      if (n < 0.5 && front) { this.cam(c, v, 0); for (let i = 0; i < 26; i++) { const x = ((rnd(i) * 2200 + t * (9 + 8 * rnd(i + 4))) % 2200) - 140, y = 300 + rnd(i + 30) * 640 + fbm(t * 0.2, i) * 60; blob(c, css(place.pal.key, 0.12 + 0.24 * Math.max(0, Math.sin(t * 0.9 + i * 1.9))), x, y, 1.6 + rnd(i + 8) * 2.6); } }
    }
    resetCtx(c);
  }

  /** The look: light gathers on the people, bright things glow, colours are mixed, and it all sits on paper. */
  private paper?: Canvas;   // the paper texture at picture size, made once
  private finish(c: Ctx, v: View, actors: ActorFrame[], place: Place, look: Look) {
    const { W, H, S, F } = this, s = H / v.vh;
    if (look.pool) {
      let x = W / 2, y = H * 0.46, r = H * 0.62; if (actors.length) { const xs = actors.map(a => W / 2 + (a.x - v.cx) * s), ys = actors.map(a => H / 2 + (a.headY + a.puppet.b.height * 0.16 * a.scale - v.cy) * s), mean = (q: number[]) => q.reduce((m, z) => m + z, 0) / q.length; x = clamp(mean(xs), W * 0.22, W * 0.78); y = clamp(mean(ys), H * 0.24, H * 0.66); r = Math.max(H * 0.46, (Math.max(...xs) - Math.min(...xs)) * 0.8 + 210 * s); }
      const k = clamp(look.pool * (0.82 + 0.4 * place.pal.night)), R = Math.hypot(W, H) * 0.72; c.globalCompositeOperation = 'multiply'; c.fillStyle = radial(c, x, y, r * 0.5, Math.max(R, r * 1.25), [[0, '#ffffff'], [0.42, css(mixc('#ffffff', look.poolColor, k * 0.42))], [1, css(mixc('#ffffff', look.poolColor, k))]]); c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'soft-light'; c.fillStyle = radial(c, x, y, 0, r * 1.05, [[0, 'rgba(255,238,205,0.34)'], [1, 'rgba(255,238,205,0)']]); c.fillRect(0, 0, W, H); resetCtx(c);
    }
    if (look.bloom) {
      const w = W / 4, h = H / 4; resetCtx(S); S.imageSmoothingEnabled = true; S.drawImage(this.main, 0, 0, w, h);
      c.globalCompositeOperation = 'soft-light'; c.globalAlpha = clamp(look.contrast); c.imageSmoothingEnabled = true; c.drawImage(this.small, 0, 0, W, H); resetCtx(c);   // deeper darks, richer colours
      S.globalCompositeOperation = 'multiply'; S.drawImage(this.main, 0, 0, w, h); S.drawImage(this.main, 0, 0, w, h);
      resetCtx(F); F.filter = `blur(${(H / 1080) * 7}px)`; F.drawImage(this.small, 0, 0); resetCtx(F); c.globalCompositeOperation = 'screen'; c.globalAlpha = clamp(look.bloom); c.imageSmoothingEnabled = true; c.drawImage(this.soft, 0, 0, W, H); resetCtx(c);
    }
    const flat = (op: 'saturation' | 'screen' | 'soft-light', color: string, a: number) => { if (a <= 0) return; c.globalCompositeOperation = op; c.fillStyle = css(color, Math.min(1, a)); c.fillRect(0, 0, W, H); };
    flat('saturation', '#808080', look.grey); flat('screen', look.lift[0], look.lift[1] * 2.2); flat('soft-light', look.wash[0], look.wash[1] * 2);
    if (look.paper) { c.globalCompositeOperation = 'soft-light'; c.globalAlpha = clamp(look.paper * 0.5); c.drawImage(this.paper ??= paperSheet(W, H), 0, 0); }
    resetCtx(c);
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

let paper: Canvas | null = null;
/** A tile of our own painted paper: fine grain, a few fibres and soft uneven patches. */
function paperTile(): Canvas {
  if (paper) return paper; const n = 640, cv = newCanvas(n, n), c = cv.getContext('2d'), r = rng(404); c.fillStyle = '#808080'; c.fillRect(0, 0, n, n);
  const at = (x: number, y: number, draw: (x: number, y: number) => void) => { for (const dx of [-n, 0, n]) for (const dy of [-n, 0, n]) draw(x + dx, y + dy); };
  for (let i = 0; i < 70; i++) { const R = 60 + r() * 120, col = r() > 0.5 ? '255,255,255' : '0,0,0', a = 0.05 + r() * 0.07; at(r() * n, r() * n, (x, y) => { if (x < -R || y < -R || x > n + R || y > n + R) return; c.fillStyle = radial(c, x, y, 0, R, [[0, `rgba(${col},${a})`], [1, `rgba(${col},0)`]]); c.fillRect(x - R, y - R, R * 2, R * 2); }); }
  for (let i = 0; i < 26000; i++) { c.fillStyle = r() > 0.5 ? `rgba(255,255,255,${0.05 + r() * 0.13})` : `rgba(0,0,0,${0.05 + r() * 0.13})`; c.fillRect(r() * n, r() * n, 1 + r() * 1.6, 1 + r() * 1.6); }
  c.lineWidth = 1; for (let i = 0; i < 420; i++) { const x = r() * n, y = r() * n, a = r() * 6.3, l = 6 + r() * 20; c.strokeStyle = r() > 0.4 ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.12)'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(a) * l * 0.5 + (r() - 0.5) * 6, y + Math.sin(a) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  return (paper = cv);
}
function paperSheet(W: number, H: number): Canvas {
  const cv = newCanvas(W, H), c = cv.getContext('2d') as Ctx, p = c.createPattern(paperTile(), 'repeat'), k = H / 1080 * 1.2; c.scale(k, k); if (p) { c.fillStyle = p; c.fillRect(0, 0, W / k, H / k); } return cv;
}

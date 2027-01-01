// Puts one picture together: painted layers from far to near, the light of the hour, lamps with their glow, shadows, people, fog and dust.
// A place says in its own file what comes after what (box/paint/<place>.ts); here are the tools that it calls.
import type { Canvas, Ctx } from '../../src/draw.ts';
import { TAU, clamp, css, hex, lerp, mixc, noise1, rnd, rng, shade, smooth } from '../../src/util.ts';
import { INK, curve, dab, fogTile, glowAt, oval, part, poly, sheet, type P2, type Sheet, type V3 } from './kit.ts';
import { JOINTS, type Side } from './moves.ts';
import { drawComic } from './comic/index.ts';
import { mirrored } from './comic/mirror.ts';
import { drawPerson, type Doing, type Drawn } from './people.ts';
import type { Look, Pen } from './pen.ts';
import type { PaintPlace, Painting, Tone } from './place.ts';
import type { Actor, FallenNow } from './scene.ts';
import { THINGS, drawStool } from './things.ts';
import { depthOf, sx, sy, zOf, type View } from './view.ts';

/** A lamp at this moment, in metres of the room. */
export interface LampNow {
  id: string;
  at: V3;
  color: string;
  power: number;
  carried: boolean;
}

/** Everything the stage must know for one picture. */
export interface Scene {
  place: PaintPlace;
  id: string;
  sheets: Record<string, Painting>;
  time: string;
  view: View;
  actors: Actor[];
  lamps: LampNow[];
  /** Things that lie on the ground or fall. */ fallen: FallenNow[];
  /** Stools under people who sit. */ stools: { at: V3; high: number }[];
  /** Seconds of the film and of the shot, and how long the shot is. */ T: number;
  t: number;
  dur: number;
  /** Mark of the pose: as long as it is the same, the drawn people can be used again. */ pose: string;
  state(name: string): number;
  kind: 'stage' | 'face' | 'detail';
  look: string;
  shot: number;
  /** The camera at another second of this shot. */ viewAt(t: number): View;
  /** How all people of the box look: for dolls and pictures of them. */ people: Record<string, Look>;
}

/** How far a lamp reaches on a kind of layer: metres, power, and whether it is the bright middle. */
type Reach = [metres: number, power: number, core?: boolean][];
const REACH: Record<string, Reach> = {
  wall: [
    [2.9, 1.5],
    [1, 0.6, true],
  ],
  ground: [[2.7, 1.45]],
  people: [[2.2, 1.5]],
  face: [[0.9, 1.55]],
  far: [[2.5, 0.4]],
};

/** The comic people have their own drawing. */
const draw = (p: Pen, doing: Doing): Drawn => (p.look.comic ? drawComic(p, doing) : drawPerson(p, doing));

interface Figure {
  key: string;
  c: Canvas;
  x: number;
  y: number;
  v: View;
  drawn: Drawn | null;
  depth: number;
}

export class Stage {
  readonly W: number;
  readonly H: number;
  readonly u: number;
  readonly g: Ctx;
  readonly c: Canvas;
  now!: Scene;
  private sheets = new Map<string, Sheet>();
  private figures = new Map<string, Figure>();
  private shadows = new Map<string, { key: string; c: Canvas; v: View }>();
  private fogs: Canvas[] | null = null;
  private grain: Canvas | null = null;
  private edges: Canvas | null = null;
  private soft: { key: string; c: Canvas; k: number } | null = null;
  constructor(W: number, H: number) {
    this.W = W;
    this.H = H;
    this.u = Math.min(W, H) / 1080;
    const s = sheet(W, H);
    this.c = s.c;
    this.g = s.g;
  }

  // ---------------------------------------------------------------- short names for the code of a place
  get v() {
    return this.now.view;
  }

  get T() {
    return this.now.T;
  }

  get t() {
    return this.now.t;
  }

  /** How much of a thing is there: 0 to 1. Films change it with show, hide, move and lights. */ is(name: string) {
    return this.now.state(name);
  }

  x(metres: number, depth = 1) {
    return sx(this.v, metres, depth);
  }

  y(metres: number, depth = 1) {
    return sy(this.v, metres, depth);
  }

  sheet(name: string): Painting {
    return this.now.sheets[name];
  }

  /** Colours of the hour for a layer. */ tone(name: string): Tone {
    const all = this.now.place.tones,
      set = all[this.now.time] ?? all.night;
    return set[name] ?? all.night[name] ?? ['#ffffff', '#ffffff'];
  }

  /** An empty sheet of the size of the picture (or smaller). It is used again for every picture. */
  blank(name: string, w = this.W, h = this.H): Sheet {
    w = Math.max(1, Math.ceil(w));
    h = Math.max(1, Math.ceil(h));
    let s = this.sheets.get(name);
    if (!s || s.w < w || s.h < h) {
      s = sheet(Math.max(w, s?.w ?? 0), Math.max(h, s?.h ?? 0));
      this.sheets.set(name, s);
    }
    const g = s.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.filter = 'none';
    g.shadowColor = 'rgba(0,0,0,0)';
    g.clearRect(0, 0, s.w, s.h);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    return s;
  }

  // ---------------------------------------------------------------- light
  /** The light of a layer as a small picture of colours. Everything is multiplied with it: white = as painted. */
  light(name: string, tone: Tone, spots: { x: number; y: number; r: number; color: string; power: number; flat?: number }[]): Canvas {
    const q = 0.25,
      w = Math.ceil(this.W * q),
      h = Math.ceil(this.H * q),
      { c, g } = this.blank(`light-${name}`, w, h),
      sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, tone[0]);
    sky.addColorStop(1, tone[1]);
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'screen';
    for (const l of spots) {
      if (l.power <= 0.01 || l.r <= 1) continue;
      const e = g.createRadialGradient(0, 0, 0, 0, 0, l.r * q);
      for (let i = 0; i <= 8; i++) {
        const a = i / 8;
        e.addColorStop(a, css(shade(l.color, Math.min(1, (l.power * Math.pow(1 - a, 1.5)) / (1 + 2.2 * a * a)))));
      }
      g.save();
      g.translate(l.x * q, l.y * q);
      g.scale(1, l.flat ?? 1);
      g.fillStyle = e;
      g.beginPath();
      g.arc(0, 0, l.r * q, 0, TAU);
      g.fill();
      g.restore();
    }
    return c;
  }

  /** All lamps as light spots on a layer. "near" = the reach of a lamp in the hand, when the picture shows only a face. */
  spots(depth: number, reach: Reach, near?: Reach) {
    return this.now.lamps.flatMap(l =>
      (l.carried && near ? near : reach).map(([r, p, core]) => ({
        x: this.x(l.at[0], depth),
        y: this.y(l.at[1], depth),
        r: r * this.v.k * depth,
        power: p * l.power,
        color: core ? css(mixc(l.color, '#ffffff', 0.4)) : l.color,
      })),
    );
  }

  /** Lays a small light picture over a sheet, only where something is painted. */
  private shine(b: Sheet, light: Canvas, name: string, dx = 0, dy = 0, w = this.W, h = this.H) {
    const m = this.blank(`${name}-shape`, w, h);
    m.g.drawImage(b.c, 0, 0, w, h, 0, 0, w, h);
    const g = b.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.filter = 'none';
    g.globalCompositeOperation = 'multiply';
    g.drawImage(light, 0, 0, Math.ceil(this.W * 0.25), Math.ceil(this.H * 0.25), -dx, -dy, this.W, this.H);
    g.globalCompositeOperation = 'destination-in';
    g.drawImage(m.c, 0, 0, w, h, 0, 0, w, h);
    g.globalCompositeOperation = 'source-over';
  }

  /** Draws a layer in its light and puts it on the picture. "shadow": the big shadow of the people falls on it. */
  lit(
    name: string,
    depth: number,
    draw: (g: Ctx) => void,
    o: {
      tone?: string;
      reach?: keyof typeof REACH | Reach;
      shadow?: boolean;
      more?: { x: number; y: number; r: number; color: string; power: number; flat?: number }[];
    } = {},
  ) {
    const b = this.blank(`layer-${name}`);
    draw(b.g);
    if (o.shadow) this.wallShadow(b.g, depth);
    const reach = typeof o.reach === 'string' || o.reach === undefined ? REACH[o.reach ?? 'wall'] : o.reach;
    this.shine(b, this.light(name, this.tone(o.tone ?? name), [...this.spots(depth, reach), ...(o.more ?? [])]), name);
    this.g.drawImage(b.c, 0, 0, this.W, this.H, 0, 0, this.W, this.H);
  }

  // ---------------------------------------------------------------- layers
  /** A painted sheet at its place in the room. */
  painting(g: Ctx, name: string, depth: number) {
    const p = this.sheet(name),
      s = (this.v.k * depth) / p.S;
    g.drawImage(p.c, this.x(p.x, depth), this.y(p.top, depth), p.c.width * s, p.c.height * s);
  }

  /** The sky: it nearly stands still. */
  sky(name = 'sky', slide = 9) {
    const p = this.sheet(name),
      u = this.u,
      q = (this.v.k / (300 * u) - 1) * 0.12 + 1,
      w = (p.c.width / p.S) * u * q,
      h = (p.c.height / p.S) * u * q;
    this.g.drawImage(p.c, this.W / 2 - w / 2 - this.v.x * slide * u, -30 * u - (q - 1) * 300 * u, w, h);
  }

  /** Far land that stands on the horizon. "foot" = which line of the sheet lies there. Gives the place of the sheet for things on it. */
  land(name: string, o: { slide: number; foot: number; drop?: number; shift?: number }) {
    const p = this.sheet(name),
      u = this.u,
      q = (this.v.k / (300 * u) - 1) * 0.25 + 1,
      s = (u * q) / p.S,
      x = this.W / 2 - (p.c.width * s) / 2 + ((o.shift ?? 0) - this.v.x * o.slide) * u,
      y = this.v.horizon + (o.drop ?? 0) * u - o.foot * u * q;
    this.g.drawImage(p.c, x, y, p.c.width * s, p.c.height * s);
    return { x, y, s: u * q };
  }

  /** Fog that drifts. up = its upper edge over the horizon, in points of a big picture. */
  fog(kind: 0 | 1 | 2, up: number, high: number, speed: number, strong: number, colour?: [string, string, string]) {
    this.fogs ??= [
      fogTile(1024, 420, 3, colour?.[0] ?? '#7fb0b4', 1.9, 0.9),
      fogTile(1024, 420, 8, colour?.[1] ?? '#9cc3c0', 2.3, 0.8),
      fogTile(1024, 420, 12, colour?.[2] ?? '#5f8f9a', 1.7, 0.9),
    ];
    const g = this.g,
      u = this.u,
      h = high * u,
      w = Math.round(h * 2.7),
      off = Math.round((((this.T * speed * u - this.v.x * 40 * u) % w) + w) % w);
    g.save();
    g.globalCompositeOperation = 'screen';
    g.globalAlpha = clamp(strong);
    for (let x = -off; x < this.W; x += w) g.drawImage(this.fogs[kind], x, this.v.horizon - up * u, w, h);
    g.restore();
  }

  /** The ground in stripes, each one a little nearer and larger. "from" = depth where it begins (at the wall). */
  ground(name: string, o: { from?: number; tone?: string } = {}) {
    const from = o.from ?? 0.86,
      y0 = this.y(0, from) - 6 * this.u,
      y1 = this.H + 10 * this.u,
      v = this.v,
      p = this.sheet(name);
    if (y0 >= this.H) return;
    const b = this.blank('layer-ground'),
      n = 120, // few stripes give steps at the edge of a carpet
      line = (d: number) => clamp((d - from + 0.02) / 1.1) * (p.c.height - 2),
      at = (y: number) => (y - v.horizon) / (v.eye * v.k);
    b.g.imageSmoothingQuality = 'medium';
    for (let i = 0; i < n; i++) {
      const a = lerp(y0, y1, i / n),
        e = lerp(y0, y1, (i + 1) / n),
        d = at(a),
        v0 = line(d),
        v1 = line(at(e));
      b.g.drawImage(p.c, 0, v0, p.c.width, Math.max(1, v1 - v0), this.x(p.x, d), a, (p.c.width / p.S) * v.k * d, e - a + 1);
    }
    this.footShadows(b.g, from);
    const spots = this.now.lamps.map(l => ({
      x: this.x(l.at[0]),
      y: this.y(0, 1.02),
      r: 2.7 * v.k,
      color: l.color,
      power: 1.4 * l.power * clamp(1.6 - l.at[1] * 0.45),
      flat: 0.26,
    }));
    this.shine(b, this.light('ground', this.tone(o.tone ?? 'ground'), spots), 'ground');
    this.g.drawImage(b.c, 0, 0, this.W, this.H, 0, 0, this.W, this.H);
  }

  // ---------------------------------------------------------------- shadows
  /** The lamp that makes the shadows: the one with the most light. */
  private main(): LampNow | null {
    let m: LampNow | null = null;
    for (const l of this.now.lamps) if (l.power > 0.2 && (!m || l.power > m.power)) m = l;
    return m;
  }

  /** The big shadow of a person on the wall behind. */
  private wallShadow(g: Ctx, depth: number) {
    const l = this.main(),
      v = this.v,
      wall = zOf(depth);
    if (!l) return;
    const front = l.carried ? 1.05 : l.at[2];
    for (const a of this.now.actors) {
      if (a.shown < 0.5 || a.look.ghost || a.z < wall || front < a.z + 0.25 || Math.abs(l.at[0] - a.x) > 3.2) continue;
      const key = this.now.pose,
        had = this.shadows.get(a.id),
        W = Math.ceil(this.W / 2),
        H = Math.ceil(this.H / 2);
      let s = had;
      if (!s || s.key !== key || Math.abs(s.v.k / v.k - 1) > 0.02) {
        const c = had?.c.width === W ? had.c : sheet(W, H).c,
          q = c.getContext('2d');
        q.setTransform(1, 0, 0, 1, 0, 0);
        q.filter = 'none';
        q.clearRect(0, 0, W, H);
        const m0 = (front - wall) / Math.max(0.2, front - a.z),
          P = (p: V3): P2 => {
            const m = (front - wall) / Math.max(0.2, front - clamp(a.z + p[2], a.z - 0.4, a.z + 0.4)),
              X = a.x + p[0];
            return [this.x(l.at[0] + (X - l.at[0]) * m, depth) / 2, this.y(l.at[1] + (p[1] - l.at[1]) * m, depth) / 2];
          };
        const pen: Pen = { ...this.pen(a, q), P, k: (v.k * depth * m0) / 2, flat: '#0a0812', light: [0, 0] };
        draw(pen, { ...a.doing, lampLater: true });
        s = { key, c, v };
        this.shadows.set(a.id, s);
      }
      const [x, y, k] = this.moved(s.v, depth);
      g.save();
      g.globalCompositeOperation = 'source-atop';
      g.globalAlpha = 0.74 * clamp(l.power) * clamp(1.5 - Math.abs(l.at[0] - a.x) * 0.4);
      g.filter = `blur(${5 * this.u}px)`;
      g.drawImage(s.c, x, y, this.W * k, this.H * k);
      g.restore();
    }
  }

  /** Where a picture that was drawn with an older camera lies now, and how much larger. */
  private moved(old: View, depth: number): [number, number, number] {
    const v = this.v,
      k = v.k / old.k;
    return [(v.W / 2) * (1 - k) + (old.x - v.x) * v.k * depth, v.horizon - old.horizon * k, k];
  }

  /** Where the cord of the receiver begins that this person holds. Only after the person is drawn. */
  cordOf(a: Actor): P2 | null {
    const f = this.figures.get(a.id);
    if (!f?.drawn?.cord) return null;
    const [mx, my, k] = this.moved(f.v, depthOf(a.z));
    return [f.drawn.cord[0] * k + mx, f.drawn.cord[1] * k + my];
  }

  /** Short shadows under the feet and long ones away from the lamp. */
  private footShadows(to: Ctx, from: number) {
    // all shadows go on one sheet of half the size, which is blurred once: a blur for each foot took half the time of a picture
    const soft = this.blank('shadows', this.W / 2, this.H / 2),
      g = soft.g,
      l = this.main(),
      v = this.v,
      on = (x: number, z: number): P2 => {
        const d = depthOf(z);
        return [this.x(x, d), this.y(0, d)];
      };
    g.save();
    g.scale(0.5, 0.5);
    for (const s of this.now.stools) {
      const [x, y] = on(s.at[0], s.at[2]);
      g.fillStyle = 'rgba(6,5,12,.7)';
      g.beginPath();
      g.ellipse(x, y, v.k * 0.27, v.k * 0.045, 0, 0, TAU);
      g.fill();
    }
    for (const a of this.now.actors) {
      if (a.shown < 0.5 || depthOf(a.z) < from) continue;
      const b = a.body,
        sits = b.Hips[1] < 0.42 * a.size;
      if (sits) {
        const [x, y] = on(a.x + b.Hips[0], a.z + 0.05);
        g.fillStyle = 'rgba(6,5,12,.62)';
        g.beginPath();
        g.ellipse(x, y, v.k * 0.42 * a.size, v.k * 0.07, 0, 0, TAU);
        g.fill();
      }
      if (!b.crossed)
        for (const side of ['Left', 'Right'] as Side[]) {
          const f = b[`${side}Foot`],
            x = a.x + f[0],
            z = a.z + (a.look.comic ? 0 : f[2]), // a comic person is drawn flat, so a knee or foot to the front does not come nearer
            lifted = Math.max(0, f[1] - 0.09);
          if (l && !sits) {
            const u = (Math.sign(x - l.at[0]) || -1) * clamp(1 - (l.at[1] - 2.6) * 2, 0.3, 1), // a lamp at the ceiling makes short shadows
              p = [on(x - 0.1, z + 0.04), on(x + 0.16, z + 0.05), on(x + 0.16 + u * 2.1, z - 0.45), on(x - 0.12 + u * 2.3, z - 0.18)],
              e = g.createLinearGradient(p[0][0], 0, p[3][0], 0);
            e.addColorStop(0, `rgba(8,6,14,${0.8 * clamp(1 - lifted * 3) * clamp(l.power)})`);
            e.addColorStop(1, 'rgba(8,6,14,0)');
            g.fillStyle = e;
            g.fill(poly(p).path);
          }
          const [X, Y] = on(x + 0.05 * a.dir, z);
          g.fillStyle = `rgba(6,5,12,${0.7 * clamp(1 - lifted * 4)})`;
          g.beginPath();
          g.ellipse(X, Y, v.k * 0.16 * a.size, v.k * 0.026, 0, 0, TAU);
          g.fill();
        }
    }
    g.restore();
    to.save();
    to.filter = `blur(${4 * this.u}px)`;
    to.drawImage(soft.c, 0, 0, this.W / 2, this.H / 2, 0, 0, this.W, this.H);
    to.restore();
  }

  // ---------------------------------------------------------------- people
  /** The pen for a person at the place where they stand. */
  pen(a: Actor, g: Ctx): Pen {
    const v = this.v,
      d = depthOf(a.z),
      k = v.k * d,
      own = a.lamp ? ([a.x + a.lamp.at[0], a.lamp.at[1], a.z] as V3) : this.nearLamp(a),
      line = k * 0.0066 * (k > 700 * this.u ? Math.pow((700 * this.u) / k, 0.35) : 1);
    return {
      g,
      P: p => [sx(v, a.x + p[0], d), sy(v, p[1], d)],
      k,
      line: Math.max(0.8, line),
      light: own ? [sx(v, own[0], d), sy(v, own[1], d)] : [this.W * 0.8, -this.H * 0.4],
      b: a.body,
      look: a.look,
      face: a.face,
      t: this.T,
      dir: a.dir,
      size: a.size,
    };
  }

  private nearLamp(a: Actor): V3 | null {
    let best: V3 | null = null,
      m = 1e9;
    for (const l of this.now.lamps) {
      const d = Math.hypot(l.at[0] - a.x, l.at[1] - 1) / Math.max(0.05, l.power);
      if (d < m) {
        m = d;
        best = l.at;
      }
    }
    return best;
  }

  /** Draws everybody, far ones first. A lamp in a hand is drawn after the light, so that it shines. "only": not all people; "things": stools and what lies on the ground too. */
  people(only?: (a: Actor) => boolean, things = !only) {
    const all = this.now.actors
      .filter(a => a.shown > 0.01 && (!only || only(a)))
      .map(a => ({
        z: a.z,
        draw: () => {
          this.person(a);
        },
      }));
    if (things) for (const s of this.now.stools) all.push({ z: s.at[2], draw: () => this.stool(s.at, s.high) });
    for (const x of all.sort((p, q) => p.z - q.z)) x.draw();
    if (things) for (const f of this.now.fallen) this.lying(f);
  }

  /** People as a mirror on the back wall shows them. glass = depth of the mirror. The place cuts the picture to the glass (kamra.ts of Raaz Ka Naksha). */
  reflected(glass: number, only?: (a: Actor) => boolean) {
    const z = zOf(glass),
      all = this.now.actors.filter(a => a.shown > 0.01 && a.z > z && (!only || only(a))).map(a => mirrored(a, z));
    for (const a of all.filter(q => q !== null).sort((p, q) => p.z - q.z)) this.person(a);
  }

  /** The pen for a thing that stands or lies in the room. */
  private thingPen(g: Ctx, at: V3): Pen {
    const v = this.v,
      d = depthOf(at[2]),
      k = v.k * d;
    return {
      g,
      P: (p: V3): P2 => [sx(v, p[0], d), sy(v, p[1], d)],
      k,
      line: Math.max(0.8, k * 0.0066),
      light: [sx(v, at[0], d), sy(v, at[1], d) - 200 * this.u],
      t: this.T,
      dir: 1,
      size: 1,
    } as unknown as Pen;
  }

  private stool(at: V3, high: number) {
    const b = this.blank('fallen');
    drawStool(this.thingPen(b.g, at), at, high);
    this.shine(b, this.light('people', this.tone('people'), this.spots(depthOf(at[2]), REACH.people)), 'fallen');
    this.g.drawImage(b.c, 0, 0, this.W, this.H, 0, 0, this.W, this.H);
  }

  /** A thing that somebody let fall. A flame shines by itself, everything else gets the light of the room. */
  private lying(f: FallenNow) {
    const d = depthOf(f.at[2]),
      [x, y] = [sx(this.v, f.at[0], d), sy(this.v, f.at[1], d)],
      name = f.name.split(':')[0],
      thing = THINGS[name],
      b = this.blank('fallen'),
      shines = thing.light && f.on > 0.04,
      pen = this.thingPen(b.g, f.at);
    b.g.translate(x, y);
    b.g.rotate(f.angle);
    b.g.translate(-x, -y);
    thing.draw(pen, { name, swing: 0, on: f.on, foot: [f.at[0], f.at[1] - f.grip, f.at[2]] }, f.at, 'Right');
    if (!shines) this.shine(b, this.light('people', this.tone('people'), this.spots(d, REACH.people)), 'fallen');
    this.g.drawImage(b.c, 0, 0, this.W, this.H, 0, 0, this.W, this.H);
  }

  person(a: Actor, o: { bust?: boolean; tone?: string } = {}): Drawn | null {
    const v = this.v,
      g = this.g,
      d = depthOf(a.z),
      key = `${this.now.pose}|${a.shown.toFixed(2)}`,
      had = this.figures.get(a.id);
    let f = had && had.key === key && Math.abs(had.v.k / v.k - 1) < 0.02 ? had : null;
    if (!f) {
      f = this.figure(a, key, o);
      this.figures.set(a.id, f);
    }
    const [mx, my, k] = this.moved(f.v, d);
    if (f.c.width > 1) {
      g.save();
      g.globalAlpha = clamp(a.shown);
      g.imageSmoothingEnabled = true;
      g.drawImage(f.c, f.x * k + mx, f.y * k + my, f.c.width * k, f.c.height * k);
      g.restore();
    }
    if (a.lamp && a.shown > 0.5 && !o.bust) {
      const h = a.doing.held[a.lamp.side]!;
      THINGS[h.name].draw({ ...this.pen(a, g) }, h, a.body[`${a.lamp.side}Hand`], a.lamp.side);
    }
    if (f.drawn && this.now.place.breath && !a.look.ghost && a.shown > 0.5)
      this.breath(a, [f.drawn.mouth[0] * k + mx, f.drawn.mouth[1] * k + my]);
    return f.drawn;
  }

  /** One person in the light of this moment, on a sheet that is only as large as the person. */
  private figure(a: Actor, key: string, o: { bust?: boolean; tone?: string }): Figure {
    const v = this.v,
      pen = this.pen(a, this.g),
      pts = JOINTS.map(n => pen.P(a.body[n])),
      m = 0.46 * pen.k * a.size,
      out = 0.06 * this.W,
      tails = (a.doing.tails ?? []).flat().map(pen.P);
    const all = [...pts, ...tails],
      x0 = Math.floor(clamp(Math.min(...all.map(p => p[0])) - m, -out, this.W + out)),
      x1 = Math.ceil(clamp(Math.max(...all.map(p => p[0])) + m, -out, this.W + out)),
      y0 = Math.floor(clamp(Math.min(...all.map(p => p[1])) - m, -out, this.H + out)),
      y1 = Math.ceil(clamp(Math.max(...all.map(p => p[1])) + m, -out, this.H + out)),
      w = x1 - x0,
      h = y1 - y0;
    if (w < 4 || h < 4) return { key, c: sheet(1, 1).c, x: x0, y: y0, v, drawn: null, depth: 1 };
    const s = sheet(w, h);
    s.g.imageSmoothingQuality = 'high';
    s.g.translate(-x0, -y0);
    const drawn = draw({ ...pen, g: s.g }, { ...a.doing, bust: o.bust, lampLater: true });
    s.g.setTransform(1, 0, 0, 1, 0, 0);
    const shape = this.blank('fig-mask', w, h);
    shape.g.drawImage(s.c, 0, 0);
    this.shine(
      s,
      this.light('people', this.tone(o.tone ?? 'people'), [
        ...this.spots(depthOf(a.z), REACH.people, o.bust ? REACH.face : undefined),
        ...this.moonOn(a),
      ]),
      'fig',
      x0,
      y0,
      w,
      h,
    );
    this.rim(s, shape, w, h, v.k);
    return { key, c: s.c, x: x0, y: y0, v, drawn, depth: depthOf(a.z) };
  }

  /** Who stands far from every lamp gets soft light of the moon on face and shoulders, so that we still see the eyes. A place asks for it with the tone "moon". */
  private moonOn(a: Actor) {
    if (!(this.now.place.tones[this.now.time] ?? this.now.place.tones.night).moon) return [];
    const near = Math.max(0, ...this.now.lamps.map(l => l.power * clamp(1.25 - Math.abs(l.at[0] - a.x) / 2))),
      d = depthOf(a.z),
      head = a.body.Head;
    return [
      {
        x: this.x(a.x + head[0], d),
        y: this.y(head[1], d),
        r: 1.5 * this.v.k * d,
        color: css(this.tone('moon')[0]),
        power: 0.95 * clamp(1 - near),
      },
    ];
  }

  /** The thin cold edge that the moon (or a window) gives to a person. */
  private rim(s: Sheet, shape: Sheet, w: number, h: number, k: number) {
    const col = this.tone('rim');
    if (col[0] === '#000000') return;
    const e = Math.sqrt(k / (300 * this.u)) * 2 * this.u,
      r = this.blank('fig-rim', w, h),
      q = r.g;
    q.drawImage(shape.c, 0, 0, w, h, 0, 0, w, h);
    q.globalCompositeOperation = 'source-in';
    q.fillStyle = col[0];
    q.fillRect(0, 0, w, h);
    q.globalCompositeOperation = 'destination-out';
    q.drawImage(shape.c, 0, 0, w, h, e, e * 1.25, w, h);
    s.g.save();
    s.g.globalCompositeOperation = 'screen';
    s.g.globalAlpha = 0.5;
    s.g.drawImage(r.c, 0, 0, w, h, 0, 0, w, h);
    s.g.restore();
  }

  private breath(a: Actor, [mx, my]: P2) {
    const g = this.g,
      k = this.v.k * depthOf(a.z),
      much = a.speaks ? 0.42 : 0.28;
    for (let i = 0; i < 3; i++) {
      const age = (this.T * 0.62 + i * 0.09 + a.x) % 1,
        X = mx + a.dir * k * (0.05 + age * 0.36),
        Y = my - k * (0.02 + age * 0.15),
        R = k * (0.03 + age * 0.13),
        e = g.createRadialGradient(X, Y, 0, X, Y, R);
      e.addColorStop(0, `rgba(225,232,228,${much * (1 - age) * smooth(age * 6)})`);
      e.addColorStop(1, 'rgba(225,232,228,0)');
      g.fillStyle = e;
      g.fillRect(X - R, Y - R, R * 2, R * 2);
    }
  }

  // ---------------------------------------------------------------- air
  /** The glow of every lamp in the damp air. near = for a picture of one face, where the air between us and the face stays clear. */
  glow(strong = 1, near = false) {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'screen';
    for (const l of this.now.lamps) {
      const d = depthOf(l.carried ? 0 : l.at[2]),
        x = this.x(l.at[0], d),
        y = this.y(l.at[1], d);
      for (const [r, a] of near
        ? [
            [0.14, 0.5],
            [0.46, 0.42],
          ]
        : [
            [0.2, 0.95],
            [0.62, 0.42],
            [1.9, 0.26],
          ])
        glowAt(g, x, y, r * this.v.k * d, l.color, a * l.power * strong);
    }
    g.restore();
  }

  /** Dust that one sees only in the light. */
  dust(n = 46) {
    const g = this.g,
      u = this.u,
      W = this.W * 1.1;
    for (let i = 0; i < n; i++) {
      const X = ((((rnd(i) * 2400 * u + this.T * (14 + 20 * rnd(i + 3)) * u - this.v.x * this.v.k * 1.1) % W) + W) % W) - 0.05 * W,
        Y = this.H * (0.24 + 0.67 * rnd(i + 7)) + 16 * u * Math.sin(this.T * 1.2 + i);
      let a = 0;
      for (const l of this.now.lamps)
        a = Math.max(a, clamp(1 - Math.hypot(X - this.x(l.at[0]), Y - this.y(l.at[1])) / (1.5 * this.v.k)) * l.power);
      if (a <= 0.02) continue;
      g.fillStyle = `rgba(255,222,160,${0.75 * a * (0.5 + 0.5 * Math.sin(this.T * 3 + i))})`;
      g.beginPath();
      g.arc(X, Y, (1.4 + 1.8 * rnd(i + 2)) * u, 0, TAU);
      g.fill();
    }
  }

  /** A sheet before everything, out of focus: leaves above, a wheel below. It fills the height of the picture and slides faster than all others. */
  curtain(name: string, depth: number, at = 0) {
    const p = this.sheet(name),
      h = this.H * 1.053,
      w = (h * p.c.width) / p.c.height;
    this.g.drawImage(p.c, this.W / 2 - w / 2 - (this.v.x - at) * this.v.k * depth, -8 * this.u, w, h);
  }

  // ---------------------------------------------------------------- the three kinds of pictures
  frame(n: Scene): Canvas {
    this.now = n;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    g.filter = 'none';
    g.shadowColor = 'rgba(0,0,0,0)';
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#05080e';
    g.fillRect(0, 0, this.W, this.H);
    if (n.kind === 'detail') n.place.details![n.look].draw(this);
    else if (n.kind === 'face') this.face();
    else n.place.draw(this);
    this.finish();
    return this.c;
  }

  /** One face very near. The place behind is out of focus, it was drawn once for this shot. A lamp that the person carries lights the face from below. */
  private face() {
    this.now = {
      ...this.now,
      lamps: this.now.lamps.map(l => {
        const q = l.carried ? this.now.actors.find(a => a.id === l.id && a.id === this.now.look) : null;
        return q ? { ...l, at: [q.x + q.body.Head[0] + q.dir * 0.36, Math.min(l.at[1], q.body.Head[1] - 0.2), l.at[2]] } : l;
      }),
    };
    const n = this.now,
      g = this.g,
      v = n.view,
      ids = n.look.split(','), // comic people: two of them can stand in one near picture
      a = n.actors.find(q => q.id === ids[0])!,
      // the door opens, the light goes out: then it is another picture
      now = Object.keys(n.place.things ?? {}).map(q => this.is(q).toFixed(1)),
      key = `${n.shot}|${n.look}|${now}`;
    if (this.soft?.key !== key) {
      const wide = { ...v, k: v.k * 0.4, horizon: this.H * 0.5 + (v.horizon - this.H * 0.5) * 0.4 },
        all = n.actors;
      this.now = { ...n, view: wide, actors: all.filter(q => !ids.includes(q.id) && q.z < a.z - 0.3), kind: 'stage' };
      g.save();
      n.place.draw(this);
      g.restore();
      this.now = n;
      const s = sheet(this.W * 0.5, this.H * 0.5);
      s.g.filter = `blur(${5 * this.u}px)`;
      s.g.drawImage(this.c, -8, -8, s.w + 16, s.h + 16);
      this.soft = { key, c: s.c, k: v.k };
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.filter = 'none';
    }
    const z = 1.03 + (v.k / this.soft.k - 1) * 0.35,
      w = this.W * z,
      h = this.H * z;
    g.drawImage(this.soft.c, (this.W - w) / 2, (this.H - h) / 2, w, h);
    g.fillStyle = `rgba(4,7,14,${0.5 * (n.place.gloom ?? 1)})`;
    g.fillRect(0, 0, this.W, this.H);
    if (a.look.comic) {
      this.company(a);
      return;
    }
    const d = this.person(a, { bust: v.k * 0.9 > this.H });
    if (d && ['scared', 'shock'].includes(a.face.mood) && v.k > 1500 * this.u) this.sweat(d);
    this.glow(0.8, true);
  }

  /** Comic people near the camera: who stands next to this person is sharp too, and somebody before them is a dark soft shape at the edge. */
  private company(a: Actor) {
    const g = this.g,
      v = this.v,
      only = v.k * 0.9 > this.H; // only this face
    let d: Drawn | null = null;
    for (const q of this.now.actors.filter(b => b.shown > 0.01 && (b === a || (!only && b.z >= a.z - 0.3))).sort((x, y) => x.z - y.z)) {
      const before = q.z > a.z + 0.6;
      g.save();
      if (before) g.filter = `blur(${11 * this.u}px) brightness(62%)`;
      const drawn = this.person(q);
      g.restore();
      if (q === a) d = drawn;
    }
    if (d && ['scared', 'shock'].includes(a.face.mood) && v.k > 1500 * this.u) this.sweat(d);
    this.glow(0.5, true);
  }

  /** Drops of fear run down over the skin. */
  private sweat(d: Drawn) {
    const g = this.g,
      q = d.R / 350;
    g.save();
    d.sweat.forEach(([x, y], i) => {
      const k = clamp((this.t - 0.3 - i * 0.2) / 1.1);
      if (k <= 0) return;
      const Y = y + k * k * d.R * 0.42,
        X = x + (x - d.head[0]) * 0.06 * k;
      g.fillStyle = 'rgba(200,226,232,.85)';
      g.fill(
        curve([
          [X, Y - 20 * q],
          [X + 9 * q, Y],
          [X, Y + 11 * q],
          [X - 9 * q, Y],
        ]).path,
      );
      g.fillStyle = 'rgba(255,255,255,.9)';
      g.fillRect(X - 3 * q, Y - 2 * q, 3 * q, 5 * q);
    });
    g.restore();
  }

  /** Dark edges and the grain of film. */
  finish() {
    const { g, W, H } = this;
    if (!this.edges) {
      const s = sheet(W, H),
        m = Math.max(W, H) / 1920,
        e = s.g.createRadialGradient(W / 2, H / 2, 454 * m, W / 2, H / 2, 1134 * m);
      e.addColorStop(0, 'rgba(2,5,12,0)');
      e.addColorStop(1, 'rgba(2,5,12,.80)');
      s.g.fillStyle = e;
      s.g.fillRect(0, 0, W, H);
      this.edges = s.c;
    }
    if (!this.grain) {
      const s = sheet(512, 512),
        d = s.g.createImageData(512, 512),
        r = rng(4);
      for (let i = 0; i < 512 * 512; i++) {
        const q = r() * 255;
        d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = q;
        d.data[i * 4 + 3] = 26;
      }
      s.g.putImageData(d, 0, 0);
      this.grain = s.c;
    }
    const gloom = this.now.place?.gloom ?? 1;
    g.globalAlpha = gloom;
    g.drawImage(this.edges, 0, 0);
    g.globalAlpha = 1;
    g.save();
    g.globalAlpha = 0.4 + 0.6 * gloom; // the grain
    g.globalCompositeOperation = 'overlay';
    const o = Math.floor(this.T * 12);
    for (let x = -((o * 137) % 512); x < W; x += 512) for (let y = -((o * 211) % 512); y < H; y += 512) g.drawImage(this.grain, x, y);
    g.restore();
  }
}

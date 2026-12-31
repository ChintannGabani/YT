// A film of the map channel can have two kinds of pictures:
//   from above   the lit model of the place (library/map): where is what, who walked where, clues and marks
//   near         a painted place at eye level (library/paint): people who talk, doubt, lie and get afraid
// A scene is "near" when its place is a painted place of the box (box/paint/<place>.ts). Nothing else has to be written.
//
// This file cuts the film into two smaller films, one for each drawing. Each drawing sees only its own scenes and works as always.
// Between them the camera dives: down from the map into the painted place, and up again.
import type { Staging } from './audio/staging.ts';
import { isNear, paintedLooks } from './channel.ts';
import { newCanvas, resetCtx, type Canvas } from './draw.ts';
import type { Film } from './film.ts';
import type { MouthSource } from './motion.ts';
import type { Quality, TimedShot, Timeline } from './types.ts';
import { smooth } from './util.ts';
import { MapRenderer } from '../library/map/index.ts';
import { mapStaging } from '../library/map/sound.ts';
import { PaintRenderer } from '../library/paint/index.ts';
import { paintStaging } from '../library/paint/sound.ts';

/** One of the two smaller films. Times stay the same, only the numbers of scenes and shots begin at 0 again. */
export interface Part {
  film: Film;
  tl: Timeline;
  /** The number of a scene in this smaller film. */
  scene(i: number): number;
  /** The same shot in this smaller film. */
  shot(s: TimedShot): TimedShot;
}

export const hasNear = (film: Film) => film.spec.scenes.some(sc => isNear(film.channel, film.drawing, sc.place.type));

export function partOf(film: Film, tl: Timeline, near: boolean): Part {
  const scenes = film.spec.scenes,
    mine = scenes.map((_, i) => i).filter(i => isNear(film.channel, film.drawing, scenes[i].place.type) === near),
    scene = (i: number) => mine.indexOf(i),
    shots = tl.shots.filter(s => mine.includes(s.scene)).map((s, index) => ({ ...s, index, scene: scene(s.scene) }));
  const small: Film = { ...film, spec: { ...film.spec, scenes: mine.map(i => scenes[i]) } };
  if (near) {
    small.drawing = 'paint';
    const seen = new Set(
      small.spec.scenes
        .flatMap(sc => [sc, ...sc.shots])
        .flatMap(q => [...(q.actors ?? []), ...('lines' in q ? (q.lines ?? []) : [])].map(a => a.who)),
    );
    small.people = paintedLooks(Object.fromEntries(Object.entries(film.people).filter(([id]) => seen.has(id))), film.channel!.people); // the others need no painted look
    small.channel = { ...film.channel!, box: { ...film.channel!.box, people: paintedLooks(film.channel!.box.people, film.channel!.people) } };
  }
  return { film: small, tl: { ...tl, shots }, scene, shot: s => shots.find(q => q.id === s.id)! };
}

// ------------------------------------------------------------------ pictures
/** Seconds of the dive between the map and a near scene. */
const DIVE = 0.5;

export class NearAndMap {
  readonly W: number;
  readonly H: number;
  private film: Film;
  private tl: Timeline;
  private map: MapRenderer;
  private near: PaintRenderer;
  private isNear: boolean[];
  private out: Canvas;
  private before: { shot: number; c: Canvas } | null = null;

  constructor(film: Film, tl: Timeline, quality: Quality, mouth: MouthSource) {
    this.film = film;
    this.tl = tl;
    const above = partOf(film, tl, false),
      near = partOf(film, tl, true),
      captions = { ...film.settings.captions, burn: false }; // both kinds of pictures get the captions and the end card of the map
    this.map = new MapRenderer(above.film, above.tl, quality, mouth);
    this.near = new PaintRenderer(
      {
        ...near.film,
        settings: { ...film.settings, captions, animateOnTwos: true },
        spec: { ...near.film.spec, captions: undefined, endCard: undefined },
      },
      near.tl,
      quality,
      mouth,
    );
    this.isNear = tl.shots.map(s => isNear(film.channel, film.drawing, film.spec.scenes[s.scene].place.type));
    this.W = this.map.W;
    this.H = this.map.H;
    this.out = newCanvas(this.W, this.H);
  }

  render(frame: number): Canvas {
    let i = 0;
    while (i < this.tl.shots.length - 1 && this.tl.shots[i + 1].startFrame <= frame) i++;
    const shot = this.tl.shots[i],
      t = (frame - shot.startFrame) / this.tl.fps;
    if (!shot.dive || t >= DIVE) return this.picture(i, frame);
    if (this.before?.shot !== i) this.before = { shot: i, c: this.copy(this.picture(i - 1, shot.startFrame - 1)) };
    return this.dive(this.before.c, this.picture(i, frame), t / DIVE, this.isNear[i]);
  }

  /** A picture of the map or of a near scene, with the captions. */
  private picture(i: number, frame: number): Canvas {
    if (!this.isNear[i]) return this.map.render(frame);
    const c = this.near.render(frame),
      g = c.getContext('2d'),
      shot = this.tl.shots[i],
      t = (frame - shot.startFrame) / this.tl.fps;
    this.map.end(g, shot, t);
    this.map.captions(g, shot, shot.start + t);
    return c;
  }

  private copy(c: Canvas): Canvas {
    const q = newCanvas(this.W, this.H);
    q.getContext('2d').drawImage(c, 0, 0);
    return q;
  }

  /** Down: the old picture rushes past us, the new one comes to rest. Up: the same the other way round. */
  private dive(old: Canvas, fresh: Canvas, u: number, down: boolean): Canvas {
    const g = this.out.getContext('2d'),
      { W, H } = this,
      k = smooth(u),
      put = (c: Canvas, zoom: number, a: number) => {
        g.globalAlpha = a;
        g.drawImage(c, (W - W * zoom) / 2, (H - H * zoom) / 2, W * zoom, H * zoom);
      };
    resetCtx(g);
    put(fresh, down ? 1 + 0.16 * (1 - k) : 1 + 0.5 * (1 - k) ** 2, 1);
    // some pictures over each other, each a little larger: that looks like speed
    for (let j = 0; j < 5; j++) put(old, (down ? 1 + 1.6 * k * k : 1 + 0.5 * k) * (1 + 0.05 * j * k), (1 - k) * (j ? 1 / (j + 1) : 1));
    g.globalAlpha = 1;
    return this.out;
  }
}

// ------------------------------------------------------------------ sound
/** Every scene sounds like its own drawing; the dive has a soft rush of air. */
export function nearStaging(film: Film, tl: Timeline): Staging {
  const above = partOf(film, tl, false),
    near = partOf(film, tl, true),
    A = mapStaging(above.film, above.tl),
    B = paintStaging(near.film, near.tl),
    of = (scene: number): [Staging, Part] => (near.scene(scene) >= 0 ? [B, near] : [A, above]);
  const ask = <T,>(scene: number, f: (q: Staging, own: number) => T): T => {
    const [q, part] = of(scene);
    return f(q, part.scene(scene));
  };
  return {
    indoor: i => ask(i, (q, n) => q.indoor(n)),
    background: i => ask(i, (q, n) => q.background(n)),
    life: i => ask(i, (q, n) => q.life(n)),
    voice(s, l) {
      const [q, part] = of(s.scene);
      return q.voice(part.shot(s), l);
    },
    cues(s) {
      const [q, part] = of(s.scene),
        cues = q.cues(part.shot(s));
      return s.dive ? [...cues, { name: 'whoosh', t: 0, gain: -7 }] : cues;
    },
  };
}

// "paint": the look of a hand-drawn film. People in ink and flat colour with the movements of real people, before painted places with real light.
// The people move twelve times a second (like in drawn films), the camera moves in every picture.
import type { Canvas, Ctx } from '../../src/draw.ts';
import { resetCtx } from '../../src/draw.ts';
import type { Film } from '../../src/film.ts';
import type { MouthSource } from '../../src/motion.ts';
import type { ActionSpec, Quality, TimedShot, Timeline } from '../../src/types.ts';
import { SIZE } from '../../src/camera.ts';
import { loadFonts } from '../../src/text.ts';
import { StudioError, clamp, noise1, prog, rnd, smooth } from '../../src/util.ts';
import { Words } from '../clay/words.ts';
import { paintingsOf, type Painting } from './place.ts';
import type { Look } from './pen.ts';
import { Scenes, type Actor, type PaintBox, type ShotPlan, type Talk } from './scene.ts';
import { Stage, type LampNow, type Scene } from './stage.ts';
import { THINGS } from './things.ts';
import { PaintTitle } from './title.ts';

export class PaintRenderer {
  readonly W: number;
  readonly H: number;
  readonly scenes: Scenes;
  private film: Film;
  private tl: Timeline;
  private mouth: MouthSource;
  private stage: Stage;
  private words: Words;
  private title: PaintTitle | null = null;
  private box: PaintBox;
  private half: boolean;
  private looks: Record<string, Look>;
  private actors: { key: string; list: Actor[] } = { key: '', list: [] };

  constructor(film: Film, tl: Timeline, quality: Quality, mouth: MouthSource) {
    if (!film.channel)
      throw new StudioError('The painted look needs a channel. Write "channel": "<name of the channel skill>" in film.json.');
    loadFonts();
    this.film = film;
    this.tl = tl;
    this.mouth = mouth;
    [this.W, this.H] = SIZE[tl.format][quality];
    this.half = quality === 'preview';
    this.box = film.channel.box as unknown as PaintBox;
    this.looks = Object.fromEntries(Object.entries(this.box.people).map(([id, q]) => [id, { ...q.look, name: id }]));
    this.scenes = new Scenes(this.box, film.spec.scenes, tl, film.people as never);
    this.stage = new Stage(this.W, this.H);
    this.words = new Words(this.W, this.H, tl.format, film.channel.skin ?? {});
  }

  sheets(p: ShotPlan): Record<string, Painting> {
    return paintingsOf(p.placeId, p.place, this.box.marks[p.placeId], this.looks, this.half);
  }

  render(frame: number): Canvas {
    const { tl, film, stage } = this;
    let i = 0;
    while (i < tl.shots.length - 1 && tl.shots[i + 1].startFrame <= frame) i++;
    const shot = tl.shots[i],
      n = frame - shot.startFrame,
      t = n / tl.fps,
      held = film.settings.animateOnTwos ? (Math.floor(n / 2) * 2) / tl.fps : t,
      g = stage.g;
    if (shot.title && t < shot.title.seconds) {
      stage.now = { T: frame / tl.fps } as Scene;
      this.title ??= new PaintTitle(stage, film.spec.title, film.spec.episode ?? film.spec.subtitle, film.channel!.skin ?? {});
      const c = this.title.draw(frame / tl.fps, t, shot.title.seconds);
      this.fade(g, shot, t, []);
      return c;
    }
    const p = this.scenes.plans[i],
      c = stage.frame(this.sceneAt(p, i, t, held));
    resetCtx(g);
    if (['rain', 'storm'].includes(p.weather) && !p.place.indoor) this.rain(g, frame / tl.fps, p.weather === 'storm' ? 1.5 : 1);
    this.flashes(g, p, t);
    this.write(g, p, t);
    this.fade(g, shot, t, p.fx);
    return c;
  }

  /** Everything that the stage must know at a second. "held" = the second of the last drawn pose of the people. */
  sceneAt(p: ShotPlan, i: number, t: number, held = t): Scene {
    const key = `${i}|${held}`,
      T = p.shot.start + t;
    if (this.actors.key !== key) this.actors = { key, list: p.tracks.map(tr => this.scenes.person(p, tr, held, this.talk(p.shot))) };
    const hand = this.film.settings.handheld,
      viewAt = (s: number) => this.scenes.view(p, s, this.W, this.H, hand),
      kind = this.scenes.kind(p, t),
      { spec } = this.scenes.camera(p, t);
    return {
      place: p.place,
      id: p.placeId,
      sheets: this.sheets(p),
      time: p.time,
      view: viewAt(t),
      viewAt,
      actors: this.actors.list,
      lamps: this.lamps(p, t, T, this.actors.list),
      fallen: this.scenes.fallen(p, t),
      stools: this.scenes.stools(p),
      T,
      t,
      dur: p.shot.dur,
      people: this.looks,
      pose: key,
      state: name => this.scenes.state(p, name, t),
      kind,
      look: String(spec.look ?? ''),
      shot: i,
    };
  }

  /** Who speaks now, and how far the mouth is open. */
  private talk(shot: TimedShot): Talk {
    return (who, t) => {
      const T = shot.start + t,
        line = shot.lines.find(l => l.who === who && T >= l.start && T < l.end);
      if (!line) return null;
      const m = this.mouth(line, T - line.start);
      return { line, open: m.open, round: m.round };
    };
  }

  /** The lamps of the place and the lamps in the hands. A flame is never quite still. */
  private lamps(p: ShotPlan, t: number, T: number, actors: Actor[]): LampNow[] {
    const burns = (power: number, restless: number, seed: number) =>
        power * (1 - 0.07 * restless + (0.07 * noise1(T * 9, seed) + 0.04 * noise1(T * 23, seed + 1)) * restless * (power < 0.6 ? 2.6 : 1)),
      out: LampNow[] = [];
    for (const a of actors)
      if (a.lamp && a.shown > 0.5)
        out.push({
          id: a.id,
          at: [a.x + a.lamp.at[0], a.lamp.at[1], a.z + a.lamp.at[2]],
          color: a.lamp.color,
          power: burns(a.lamp.power, 1, 1),
          carried: true,
        });
    for (const f of this.scenes.fallen(p, t)) {
      const light = THINGS[f.name.split(':')[0]].light;
      if (light && f.on > 0.04)
        out.push({
          id: `fallen-${f.name}`,
          at: [f.at[0], Math.max(0.08, f.at[1] - light.down), f.at[2]],
          color: light.color,
          power: f.on * light.power,
          carried: false,
        });
    }
    (p.place.lamps ?? []).forEach((l, i) => {
      const power = burns((l.power ?? 1) * this.scenes.state(p, l.id, t), 0.6 + (l.flicker ?? 0.4) * 2, 20 + i * 7);
      if (power > 0.01) out.push({ id: l.id, at: l.at, color: l.color ?? '#ffb266', power, carried: false });
    });
    return out;
  }

  // ---------------------------------------------------------------- over the picture
  private rain(g: Ctx, T: number, much: number) {
    const { W, H } = this,
      u = Math.min(W, H) / 1080;
    g.save();
    g.lineCap = 'round';
    for (let layer = 0; layer < 3; layer++) {
      const n = Math.round([90, 60, 26][layer] * much),
        long = [32, 60, 124][layer] * u,
        fast = [1240, 1800, 3000][layer] * u,
        slant = 0.13 + 0.03 * noise1(T * 0.3, 5);
      g.strokeStyle = `rgba(150,172,190,${[0.13, 0.12, 0.07][layer]})`;
      g.lineWidth = [1.6, 2.4, 4.8][layer] * u;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const a = rnd(i + layer * 97),
          b = rnd(i * 3 + layer * 31),
          y = ((b * (H + long) + T * fast * (0.85 + 0.3 * a)) % (H + long)) - long,
          x = a * (W + 0.3 * H) - 0.15 * H + y * slant;
        g.moveTo(x, y);
        g.lineTo(x + long * slant, y + long);
      }
      g.stroke();
    }
    g.restore();
  }

  /** Lightning, a white flash, and the dark. */
  private flashes(g: Ctx, p: ShotPlan, t: number) {
    let dim = 0;
    for (const a of p.fx) {
      const s = t - a.t;
      if (s < 0) continue;
      if (a.do === 'lightning' && s < 0.7) {
        const v = s < 0.09 ? 0.75 : s < 0.16 ? 0.12 : 0.55 * Math.exp(-(s - 0.16) * 7);
        g.save();
        g.globalCompositeOperation = 'screen';
        g.fillStyle = `rgba(186,214,255,${v})`;
        g.fillRect(0, 0, this.W, this.H);
        g.restore();
      }
      if (a.do === 'flash' && s < 0.4) {
        g.fillStyle = `rgba(255,250,235,${0.9 * (1 - s / 0.4)})`;
        g.fillRect(0, 0, this.W, this.H);
      }
      if (a.do === 'dim') dim = Number(a.value ?? 0.6) * (a.dur ? smooth(s / a.dur) : 1);
    }
    if (dim > 0) {
      g.fillStyle = `rgba(3,6,12,${clamp(dim)})`;
      g.fillRect(0, 0, this.W, this.H);
    }
  }

  private write(g: Ctx, p: ShotPlan, t: number) {
    const { film, tl, words } = this,
      { shot } = p,
      T = shot.start + t,
      left = shot.endCard ?? 0;
    for (const c of p.cards) words.card(g, c as never, t);
    if (left && film.spec.endCard && t > shot.dur - left) {
      words.end(g, film.spec.endCard, t - (shot.dur - left), left);
      return;
    }
    const caps = { ...film.settings.captions, ...(film.spec.captions ?? {}) };
    if (!caps.burn || shot.spec.captions === false) return;
    for (const l of shot.lines)
      if (T >= l.start && T < l.end + 0.25) {
        const next = shot.lines[shot.lines.indexOf(l) + 1];
        if (next && T >= next.start) continue;
        words.caption(g, tl.format, caps, l, T - l.start, !!(film.people[l.who]?.look as { ghost?: boolean } | undefined)?.ghost);
      }
  }

  private fade(g: Ctx, shot: TimedShot, t: number, fx: ActionSpec[]) {
    let v = Math.max(
      shot.fadeIn ? 1 - smooth(prog(t, 0, shot.fadeIn)) : 0,
      shot.fadeOut ? smooth(prog(t, shot.dur - shot.fadeOut, shot.dur - 1 / this.tl.fps)) : 0,
    );
    for (const a of fx as (ActionSpec & { t: number })[]) if (a.do === 'black' && t >= a.t && t < a.t + (a.dur ?? 0.5)) v = 1;
    if (v > 0) {
      g.fillStyle = `rgba(3,3,5,${v})`;
      g.fillRect(0, 0, this.W, this.H);
    }
  }
}

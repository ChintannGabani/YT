// The "map" drawing: puts stage, marks and screen things together for every frame of a film.
import path from 'node:path';
import type { Canvas, Ctx } from '../../src/draw.ts';
import { newCanvas, resetCtx } from '../../src/draw.ts';
import type { Film } from '../../src/film.ts';
import type { MouthSource } from '../../src/motion.ts';
import type { Quality, TimedLine, TimedShot, Timeline } from '../../src/types.ts';
import { StudioError, prog, smooth } from '../../src/util.ts';
import { loadFonts } from '../../src/text.ts';
import { SIZE } from '../../src/camera.ts';
import { V } from './iso.ts';
import { sameOnMap, sayAt } from './comic.ts';
import { tall } from './dolls.ts';
import { Stage, type Cam } from './stage.ts';
import { Scenes, type ShotPlan } from './scene.ts';
import { SKIN, aboveMarks, floorMarks, type MarkView } from './marks.ts';
import { HudLayer } from './hud.ts';

export class MapRenderer {
  readonly W: number; readonly H: number; readonly scenes: Scenes; private film: Film; private tl: Timeline; private mouth: MouthSource; private stage: Stage; private hud: HudLayer; private cv: Canvas; private M: Ctx; private now = -1; private skin: typeof SKIN;

  constructor(film: Film, tl: Timeline, quality: Quality, mouth: MouthSource) {
    if (!film.channel) throw new StudioError('The "map" drawing needs a channel. Write "channel": "<name of the channel skill>" in film.json.'); loadFonts(); film = { ...film, people: sameOnMap(film.people, film.channel.people) }; this.film = film; this.tl = tl; this.mouth = mouth; [this.W, this.H] = SIZE[tl.format][quality]; const { box } = film.channel!; this.skin = { ...SKIN, ...film.channel!.skin };
    this.scenes = new Scenes(box, film.spec.scenes, tl, film.people); this.stage = new Stage(this.W, this.H, quality === 'final', path.join(film.paths.cache, 'light')); this.hud = new HudLayer(this.W, this.H, tl.format, { pieces: box.pieces, clues: box.clues, people: film.people, skin: this.skin, words: film.channel!.words ?? {} }); this.cv = newCanvas(this.W, this.H); this.M = this.cv.getContext('2d');
  }

  private line(shot: TimedShot, t: number, who?: string): TimedLine | undefined { const T = shot.start + t; return shot.lines.find(l => (who === undefined || l.who === who) && T >= l.start && T < l.end); }
  private enter(i: number) {
    if (this.now === i) return; this.now = i; const p = this.scenes.plans[i], { shot } = p, short = this.tl.format === 'short', near = Math.min(this.W, this.H) / 1080;
    const look = (cam: Cam, t: number): MarkView => ({ t, cam, u: near * cam.w / this.W, big: (short ? 1.4 : 1.24) * Math.min(1.12, Math.max(1, Math.pow(15 / cam.w, 0.16))), skin: this.skin, who: id => { const q = p.people.find(z => z.id === id); if (!q) return null; const a = this.scenes.actor(q, t, null); if (!a || (a.alpha ?? 1) < 0.3) return null; const sit = a.pose.seat; return { x: a.x, y: a.y, z: a.z, top: a.z + (sit !== undefined ? sit / V + tall(q.look) * 0.56 / V : tall(q.look) * 0.98 / V) }; } });
    this.stage.prepare(this.scenes.view(i, (id, t) => { const l = this.line(shot, t, id), T = shot.start + t; if (l) return { line: l, open: this.mouth(l, T - l.start).open, say: sayAt(T - l.start, l.end - T), T };
      const heard = shot.lines.find(q => q.who !== id && T >= q.start && T < q.end + 1.6 && p.people.some(z => z.id === q.who)); return heard ? { line: heard, open: 0, hears: true, T } : null; }, t => HudLayer.shift(p.huds, t, this.tl.format), {
      floor: (c, D, t, cam) => floorMarks(c, D, p.marks, look(cam, t)), above: (c, D, t, cam) => aboveMarks(c, D, p.marks, look(cam, t)), air: { ...this.film.channel!.air, ...(p.scene.place.air as Record<string, number> | undefined) } }));
  }

  render(frame: number): Canvas {
    const { tl, film, M, W, H } = this; let i = 0; while (i < tl.shots.length - 1 && tl.shots[i + 1].startFrame <= frame) i++; this.enter(i);
    const shot = tl.shots[i], p = this.scenes.plans[i], n = frame - shot.startFrame, t = n / tl.fps, tc = film.settings.animateOnTwos ? Math.floor(n / 2) * 2 / tl.fps : t; this.stage.frame(M, t, tc); this.hud.effects(M, p.fx, t); this.words(M, p, t); resetCtx(M);
    const black = Math.max(shot.fadeIn ? 1 - smooth(prog(t, 0, shot.fadeIn)) : 0, shot.fadeOut ? smooth(prog(t, shot.dur - shot.fadeOut, shot.dur - 1 / tl.fps)) : 0); if (black > 0) { M.fillStyle = `rgba(4,4,10,${black})`; M.fillRect(0, 0, W, H); } return this.cv;
  }
  /** Cards, title, end card, portrait and captions. */
  private words(M: Ctx, p: ShotPlan, t: number) {
    const { film, tl, hud } = this, { shot } = p, T = shot.start + t; hud.draw(M, p.huds, t);
    if (shot.title && t < shot.title.seconds) { M.save(); resetCtx(M); const k = 0.5 * smooth(t / 0.4) * smooth((shot.title.seconds - t) / 0.4); M.fillStyle = `rgba(7,6,14,${k})`; M.fillRect(0, 0, this.W, this.H); hud.title(M, film.spec.title, film.spec.subtitle, t, shot.title.seconds, film.spec.episode, shot.title.y !== undefined ? shot.title.y * (tl.format === 'short' ? 1920 : 1080) : undefined); M.restore(); }
    this.end(M, shot, t);
    // somebody who speaks but does not stand on the map is seen in a round window
    for (const l of shot.lines) { const q = film.people[l.who], on = p.people.some(z => z.id === l.who); if (!q || on || l.spec.portrait === false || (l.who === 'narrator' && !l.spec.portrait) || T < l.start - 0.25 || T > l.end + 0.35) continue; const m = this.mouth(l, T - l.start); hud.portrait(M, q.look, q.name, T - l.start + 0.25, l.end + 0.35 - T, T, T >= l.start && T < l.end ? m.open : 0, (l.spec.mood ?? 'calm') as 'calm'); }
    this.captions(M, shot, T);
  }
  /** The card at the end of the film. Near scenes use it too (src/near.ts). */
  end(M: Ctx, shot: TimedShot, t: number) {
    const card = this.film.spec.endCard,
      from = shot.dur - (shot.endCard ?? 0);
    if (card && shot.endCard && t > from) this.hud.end(M, card.text, card.sub, t - from, shot.endCard);
  }
  /** The words of the line that is spoken at second T of the film. Near scenes use them too (src/near.ts). */
  captions(M: Ctx, shot: TimedShot, T: number) {
    const { film, tl, hud } = this, caps = { ...film.settings.captions, ...(film.spec.captions ?? {}) }; if (!caps.burn || shot.spec.captions === false) return;
    for (const l of shot.lines) if (T >= l.start && T < l.end + 0.25) { const next = shot.lines[shot.lines.indexOf(l) + 1]; if (!next || T < next.start) hud.caption(M, tl.format, caps, l, T - l.start); }
  }
}

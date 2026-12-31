// Builds the film's timeline from the voice: every shot lasts as long as its spoken lines need,
// so picture, captions, mouths and sound effects always line up with the audio.
import path from 'node:path';
import fs from 'node:fs';
import { in3D, ownWorld, type ActionSpec, type Drawing, type TimedAction, type TimedLine, type TimedShot, type Timeline, type Word } from './types.ts';
import { isNear, usesBox } from './channel.ts';
import type { Film } from './film.ts';
import { spokenText } from './film.ts';
import { ROOT, StudioError, hashSources, sha, writeJson } from './util.ts';

export interface VoiceResult { key: string; duration: number; words: Word[]; wav: string; mouth: string; recorded: boolean }

const codeHash: Record<string, string> = {};
/** Only the code that can change a picture: editing sound, checks or commands never forces a redraw. */
export const PICTURE_CODE = ['util', 'types', 'film', 'channel', 'timeline', 'motion', 'camera', 'frame', 'drawing', 'text', 'draw', 'letter', 'near'].map(f => path.join(ROOT, 'src', `${f}.ts`));
/** The 3D drawings (clay, toon) have their own code: a change there does not touch the films in the other drawings, and the other way round. The map has near scenes and people of the painted look, so it watches both. */
const LIB = path.join(ROOT, 'library'), CLAY = [path.join(LIB, 'clay'), path.join(LIB, 'map', 'world.ts')], PAINT = [path.join(LIB, 'paint'), path.join(LIB, 'clay', 'words.ts'), path.join(ROOT, 'assets', 'moves')], APART = ['clay', 'paint'];
export function engineHash(drawing: Drawing = 'soft'): string {
  const group = in3D(drawing) ? 'clay' : drawing === 'paint' ? 'paint' : drawing === 'map' ? 'map' : 'all', flat = () => fs.readdirSync(LIB).filter(n => !APART.includes(n)).sort().map(n => path.join(LIB, n)), own = group === 'clay' ? CLAY : group === 'paint' ? PAINT : group === 'map' ? [...flat(), ...PAINT] : flat();
  return (codeHash[group] ??= hashSources([...PICTURE_CODE, ...own], group === 'paint' || group === 'map' ? ['.ts', '.json'] : ['.ts']));
}

/** Rough speaking time for a line, used before the real voice exists ("draft" mode). */
export function estimateLine(text: string, speed = 1): { duration: number; words: Word[] } {
  const words = text.split(/\s+/).filter(Boolean);
  const chars = words.reduce((s, w) => s + w.length, 0) || 1;
  const duration = (0.25 + chars * 0.1) / speed;
  let t = 0.08;
  const span = duration - 0.16;
  return { duration, words: words.map(w => { const d = span * w.length / chars, o = { w, start: t, end: t + d }; t += d; return o; }) };
}

const ANCHOR = /^(start|end|L\d+|[A-Za-zऀ-ॿ][\wऀ-ॿ-]*)(?:\.(start|end|w\d+))?\s*([+-]\s*\d*\.?\d+)?$/;

export function resolveAnchor(at: number | string, shotDur: number, lines: TimedLine[], shotStart: number, where: string): number {
  if (typeof at === 'number') return at;
  // "L1:खाली" = when this word of the line is spoken (the start of the word is enough); safer than counting words
  const said = /^([^:]+):(\S+?)\s*([+-]\s*\d*\.?\d+)?$/.exec(at.trim());
  if (said) {
    const line = lines.find(l => l.id === said[1]) ?? (/^L\d+$/.test(said[1]) ? lines[+said[1].slice(1) - 1] : undefined), clean = (s: string) => s.replace(/^[^\p{L}\p{N}]+/u, ''), i = line?.words.findIndex(w => clean(w.w).startsWith(said[2])) ?? -1;
    if (!line) throw new StudioError(`${where}: "at": "${at}" points to a line that is not in this shot.`);
    if (i < 0) throw new StudioError(`${where}: "at": "${at}": the word "${said[2]}" is not in the line "${line.text}".`);
    return line.start - shotStart + line.words[i].start + (said[3] ? parseFloat(said[3].replace(/\s/g, '')) : 0);
  }
  const m = ANCHOR.exec(at.trim());
  if (!m) throw new StudioError(`${where}: "at": "${at}" is not understood. Use seconds (1.5), "start", "end", "L2", "L2.end", "L2.w3", "L2:word", or a line id, with an optional +0.5 / -0.3.`);
  const [, base, part, off] = m;
  const offset = off ? parseFloat(off.replace(/\s/g, '')) : 0;
  if (base === 'start') return offset;
  if (base === 'end') return shotDur + offset;
  const line = lines.find(l => l.id === base) ?? (/^L\d+$/.test(base) ? lines[+base.slice(1) - 1] : undefined);
  if (!line) throw new StudioError(`${where}: "at": "${at}" points to a line that is not in this shot.`);
  const ls = line.start - shotStart;
  if (!part || part === 'start') return ls + offset;
  if (part === 'end') return line.end - shotStart + offset;
  const wi = +part.slice(1) - 1, w = line.words[Math.min(wi, line.words.length - 1)];
  return ls + (w ? w.start : 0) + offset;
}

export function buildTimeline(film: Film, voices: Map<string, VoiceResult> | null, save = true): Timeline {
  const { spec, settings, fps } = film;
  const tc = typeof spec.titleCard === 'object' ? spec.titleCard : {}, titleLen = spec.titleCard === false ? 0 : tc.seconds ?? (tc.shot ? 2.4 : 3.2), endSec = spec.endCard ? spec.endCard.seconds ?? 3.4 : 0;
  const shots: TimedShot[] = [], lines: TimedLine[] = [], sceneStarts: number[] = [];
  let draft = false, cursor = 0, frameCursor = 0, index = 0;
  const code = engineHash(film.drawing), boxed = usesBox(film.drawing);
  const nearScene = (si: number) => isNear(film.channel, film.drawing, spec.scenes[si].place.type);
  const allShots = spec.scenes.flatMap((sc, si) => sc.shots.map(sh => ({ sc, si, sh })));

  allShots.forEach(({ sc, si, sh }, k) => {
    const titled = titleLen > 0 && (tc.shot ? sh.id === tc.shot : k === 0), titleSec = titled ? titleLen : 0, cold = !!tc.shot && tc.shot !== allShots[0].sh.id, ends = k === allShots.length - 1 ? endSec : 0;   // cold = the story starts at once, the title comes later
    const first = k === 0, sceneFirst = k === 0 || allShots[k - 1].si !== si, sceneLast = k === allShots.length - 1 || allShots[k + 1].si !== si;
    if (sceneFirst) sceneStarts.push(frameCursor / fps);
    // ---- lines, back to back with natural pauses
    const local: { line: TimedLine; s: number; e: number }[] = [];
    let t = (sh.lead ?? (first && cold ? 0.12 : settings.shotLead)) + titleSec;
    (sh.lines ?? []).forEach((ls, i) => {
      const voice = film.voiceOf(ls.who, ls.voice), say = spokenText(film, ls.text, ls.say), v = voices?.get(ls.id!);
      const est = v ? null : estimateLine(say, voice.speed ?? 1);
      if (!v) draft = true;
      const duration = v ? v.duration : est!.duration;
      let words = v ? v.words : est!.words;
      // captions show "text"; if the spoken words differ in count, spread caption words over the spoken time
      const shown = ls.text.split(/\s+/).filter(Boolean);
      if (shown.length !== words.length && words.length) {
        const a = words[0].start, b = words[words.length - 1].end, chars = shown.reduce((s, w) => s + w.length, 0) || 1;
        let c = a; words = shown.map(w => { const d = (b - a) * w.length / chars, o = { w, start: c, end: c + d }; c += d; return o; });
      } else words = words.map((w, j) => ({ ...w, w: shown[j] ?? w.w }));
      const pause = ls.pause ?? settings.linePause;
      const line: TimedLine = { id: ls.id!, who: ls.who, text: ls.text, say, voice, shot: sh.id, start: 0, end: 0, words, wav: v?.wav, mouth: v?.mouth, pause, recorded: !!v?.recorded, spec: ls };
      local.push({ line, s: t, e: t + duration });
      t += duration + (i < (sh.lines!.length - 1) ? pause : 0);
    });
    const spoken = local.length ? t + (sh.hold ?? settings.shotHold) : 0;
    const want = Math.max(spoken, sh.seconds ?? (local.length ? 0 : 3), titleSec ? titleSec + (cold ? 0 : 0.6) : 0) + ends;
    const startFrame = frameCursor, endFrame = Math.round((cursor + want) * fps);
    const frames = Math.max(1, endFrame - startFrame), start = startFrame / fps, dur = frames / fps;
    for (const l of local) { l.line.start = start + l.s; l.line.end = start + l.e; lines.push(l.line); }
    const shotLines = local.map(l => l.line);

    // ---- actions, with anchors resolved to seconds from shot start
    const where = `scene "${sc.id}" › shot "${sh.id}"`;
    const actions: TimedAction[] = [];
    (sh.actions ?? []).forEach((a: ActionSpec, ai) => actions.push({ ...a, t: resolveAnchor(a.at, dur - ends, shotLines, start, `${where} › action ${ai + 1} (${a.do})`) }));
    for (const l of shotLines) {
      const ls = l.start - start;
      if (l.spec.mood) actions.push({ at: ls, who: l.who, do: 'mood', name: l.spec.mood, t: ls });
      if (l.spec.gesture) actions.push({ at: ls, who: l.who, do: l.spec.gesture, t: ls + 0.05 });
    }
    const own = ownWorld(film.drawing);   // it brings its own sounds for the title and the end
    if (titled && !own && (cold || film.drawing === 'map')) actions.push({ at: 0.1, do: 'sfx', name: 'title', gain: -2, t: 0.1 });
    for (const a of [...actions]) if (a.do === 'card' && a.style !== 'place' && a.style !== 'letter') actions.push({ at: a.t, do: 'sfx', name: 'pop', gain: -6, t: a.t });
    if (ends && !own) actions.push({ at: dur - ends, do: 'sfx', name: 'chime', gain: -4, t: dur - ends + 0.2 });
    actions.sort((a, b) => a.t - b.t);

    // between the map and a near scene the camera dives, if the script says nothing else
    const dives = (n: number) => n > 0 && n < allShots.length && !allShots[n].sh.transition && nearScene(allShots[n].si) !== nearScene(allShots[n - 1].si), dive = dives(k), near = nearScene(si);
    const fadeIn = dive || sh.transition === 'cut' ? 0 : sh.transition === 'fade' || sh.transition === 'dissolve' ? 0.45 : first && cold ? 0 : sceneFirst ? (first ? 0.8 : 0.45) : 0;
    const nextT = allShots[k + 1]?.sh.transition;
    const fadeOut = k === allShots.length - 1 ? 1.1 : nextT === 'fade' || nextT === 'dissolve' || (sceneLast && nextT !== 'cut' && !dives(k + 1)) ? 0.4 : 0;
    const hash = sha(JSON.stringify({
      code: near ? engineHash('paint') : code, dive: dive ? shots[k - 1].hash : undefined, sh, prior: shots.filter(s => s.scene === si).map(s => [s.spec.actors, s.actions]), place: sc.place, mood: sc.mood, ...(boxed ? { box: [film.channel!.hash, film.drawing === 'paint' || near ? film.channel!.box.marks[sc.place.type] : film.channel!.box.places[sc.place.type], film.people, sc.actors, sc.crowd, sc.lights, sc.doors, sc.locked, spec.episode], sceneShots: sc.shots.slice(0, sc.shots.indexOf(sh)).map(q => [q.actors, q.actions, q.seconds]) } : {}), look: sc.look ?? spec.look ?? settings.look, cast: film.cast, drawing: film.drawing, frames, fps, format: film.format, fadeIn, fadeOut, first,
      title: titled ? [spec.title, spec.subtitle, titleSec, tc.y] : 0, end: ends ? spec.endCard : 0, caps: [spec.captions, settings.captions], two: settings.animateOnTwos, handheld: settings.handheld,
      lines: shotLines.map(l => [l.id, l.text, l.start - start, l.end - start, l.words, l.mouth ? path.basename(l.mouth) : 'draft']),
      actions, inkLook: film.drawing === 'ink' ? sc.look : undefined,
    }));
    shots.push({ id: sh.id, index: index++, scene: si, spec: sh, startFrame, frames, start, dur, lines: shotLines, actions, fadeIn, fadeOut, ...(dive ? { dive } : {}), ...(titled ? { title: { seconds: titleSec, y: tc.y } } : {}), ...(ends ? { endCard: ends } : {}), hash });
    frameCursor = startFrame + frames;
    cursor = frameCursor / fps;
  });

  const timeline: Timeline = { film: film.name, fps, format: film.format, frames: frameCursor, duration: frameCursor / fps, draft, shots, lines, sceneStarts };
  if (save) writeJson(path.join(film.paths.build, `timeline-${film.tag}.json`), timeline);
  return timeline;
}

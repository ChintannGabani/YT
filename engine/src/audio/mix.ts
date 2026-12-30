// The sound mixer: voice, footsteps, effects, background and music for every scene, then loudness for YouTube.
import fs from 'node:fs';
import path from 'node:path';
import type { Film } from '../film.ts';
import { in3D, ownWorld, type MusicSpec, type Timeline } from '../types.ts';
import { PICTURE_CODE } from '../timeline.ts';
import { ffmpeg } from '../tools.ts';
import { ROOT, clamp, ensureDir, hashSources, hashStr, log, sha, smooth, writeJson, readJson } from '../util.ts';
import { compose } from './music.ts';
import { ambienceLoop, playSfx } from './sfx.ts';
import { microphone } from './mic.ts';
import { softStaging } from './staging.ts';
import { hasNear, nearStaging } from '../near.ts';
import { mapStaging } from '../../library/map/sound.ts';
import { clayStaging } from '../../library/clay/sound.ts';
import { paintStaging } from '../../library/paint/sound.ts';
import { SOUNDS_DIR, useSounds } from './samples.ts';
import { SR, WavWriter, db, filter, makeBus, readWav, reverb, type Bus, type Out } from './synth.ts';

export interface AudioReport { file: string; loudness: number; truePeak: number; clarity: number | null; key: string; layers: Record<string, number> }
const TAIL = 4.5;

/** 0..1 "someone is speaking" curve with a soft start and end, used to dip music and background. */
function speechCurve(n: number, spans: [number, number][], before: number, after: number): Float32Array {
  const step = 480, m = Math.ceil(n / step) + 2, env = new Float32Array(m);
  for (let i = 0; i < m; i++) { const t = i * step / SR; let v = 0; for (const [a, b] of spans) v = Math.max(v, smooth((t - (a - before)) / before) * smooth((b + after - t) / after)); env[i] = v; }
  return env;
}
const at = (env: Float32Array, i: number) => { const x = i / 480, k = Math.floor(x), f = x - k; return env[k] * (1 - f) + (env[k + 1] ?? env[k]) * f; };
const rms = (b: Bus, n: number) => { let s = 0; for (let i = 0; i < n; i++) s += b.L[i] * b.L[i] + b.R[i] * b.R[i]; return Math.sqrt(s / (2 * Math.max(1, n))); };

/** A draft of a clay or a painted film without a voice stays lower: in the finished film the voice carries the loudness, and a quiet scene must sound as quiet as it will be. */
export const loudnessOf = (film: Film, tl: Timeline) => film.settings.loudness - (tl.draft && ownWorld(film.drawing) ? (film.drawing === 'paint' ? 4 : 6) : 0);
export async function buildAudio(film: Film, tl: Timeline): Promise<AudioReport> {
  const { spec, settings } = film, code = hashSources([path.join(ROOT, 'src', 'audio'), path.join(ROOT, 'library'), ...PICTURE_CODE], ['.ts']);
  const kind = spec.sounds ?? settings.sounds ?? 'real', life = kind === 'real' && settings.life !== false, soundFiles = kind === 'real' ? hashSources([SOUNDS_DIR], ['.json', '.flac', '.ogg']) : ''; useSounds(kind);
  const musicFile = spec.music && spec.music.file ? path.join(film.dir, spec.music.file) : '';
  const key = sha(JSON.stringify([code, spec.title, spec.music, settings.musicVolume, settings.duckDb, loudnessOf(film, tl), settings.breaths, kind, life, soundFiles, settings.mic, film.channel ? tl.shots.map(s => s.hash) : 0, tl.format, musicFile && fs.existsSync(musicFile) ? fs.statSync(musicFile).mtimeMs : 0, spec.scenes.map(s => [s.mood, s.music, s.ambience, s.place]), tl.shots.map(s => [s.id, s.start, s.dur, s.actions, s.spec.camera, s.spec.actors, s.lines.map(l => [l.start, l.end, l.wav])])]));
  const dir = ensureDir(path.join(film.paths.cache, 'audio')), raw = path.join(dir, `${key}.raw.wav`), out = path.join(dir, `${key}.wav`), info = path.join(dir, `${key}.json`);
  if (fs.existsSync(info) && fs.existsSync(out)) { log.ok('Sound: reused (nothing changed)'); return readJson<AudioReport>(info); }
  log.step('Sound: composing music and mixing');
  let licensed: Float32Array[] | null = null;
  if (musicFile) { const w = path.join(dir, 'music-file.wav'); await ffmpeg(['-i', musicFile, '-ar', String(SR), '-ac', '1', '-c:a', 'pcm_s16le', w]); licensed = [readWav(w)]; }
  const staging = film.drawing === 'map' ? (hasNear(film) ? nearStaging(film, tl) : mapStaging(film, tl)) : in3D(film.drawing) ? clayStaging(film, tl) : film.drawing === 'paint' ? paintStaging(film, tl) : softStaging(film, tl), writer = new WavWriter(raw); let carry: Bus | null = null, voiceE = 0, otherE = 0, voiceN = 0; const E = { voice: 0, music: 0, effects: 0, background: 0, n: 0 }, sp = { music: 0, effects: 0, background: 0 };

  for (let si = 0; si < spec.scenes.length; si++) {
    const sc = spec.scenes[si], shots = tl.shots.filter(s => s.scene === si); if (!shots.length) continue;
    const t0 = shots[0].start, dur = shots.reduce((s, x) => s + x.dur, 0), last = si === spec.scenes.length - 1, indoor = staging.indoor(si), nMain = Math.round((t0 + dur) * SR) - Math.round(t0 * SR), total = dur + TAIL;
    const wetRoom = makeBus(total), voice: Out = { dry: makeBus(total), wet: wetRoom }, fx: Out = { dry: makeBus(total), wet: wetRoom }, music: Out = { dry: makeBus(total), wet: makeBus(total) }, amb = makeBus(total);
    const lines = shots.flatMap(s => s.lines), spans = lines.map(l => [l.start - t0, l.end - t0] as [number, number]);

    // ---- voices: a little clarity EQ, placed where the speaker stands
    for (const s of shots) for (const l of s.lines) {
      if (!l.wav) continue; const x = readWav(l.wav), { pan, gain: far, send } = staging.voice(s, l), mic = microphone(l.recorded ? 'plain' : settings.mic);
      const gl = far * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = far * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2, s0 = Math.round((l.start - t0) * SR);
      for (let i = 0; i < x.length && s0 + i < voice.dry.n; i++) { const v = mic(x[i]), k = s0 + i; voice.dry.L[k] += v * gl; voice.dry.R[k] += v * gr; wetRoom.L[k] += v * gl * send; wetRoom.R[k] += v * gr * send; }
      if (settings.breaths && !l.recorded && l.end - l.start > 3.2 && l.start - t0 > 0.5) playSfx('breath', voice, l.start - t0 - 0.33, { gain: -9, pan, send });
    }

    // ---- things we see make their sound: steps, gestures, thunder, switches
    for (const s of shots) for (const e of staging.cues(s)) playSfx(e.name, fx, s.start - t0 + e.t, { gain: e.gain, pan: e.pan ?? 0, send: e.send });

    // ---- life around them: a far bell or a dog, only in a gap where nobody speaks and nothing else is happening
    const near = life ? staging.life(si) : [];
    if (near.length) {
      const busy = [...spans, ...shots.flatMap(s => s.actions.filter(a => ['sfx', 'music', 'lightning'].includes(a.do)).map(a => [s.start - t0 + a.t - 0.6, s.start - t0 + a.t + 1.2] as [number, number]))]; let n = hashStr(spec.title + sc.id);
      for (let t = 0.8 + (n % 10) / 10; t < dur - 1.2; t += 0.25) if (!busy.some(([a, b]) => t > a - 1 && t < b + 0.1)) { playSfx(near[n % near.length], fx, t, { gain: -13, pan: ((n % 13) / 6 - 1) * 0.7, send: 0.5, far: 0.75 }); n++; t += 9; }
    }

    // ---- loud effects (thunder, horn, heartbeat) step back while someone speaks; quiet ones such as footsteps stay as they are
    { const d = fx.dry, talk = speechCurve(d.n, spans, 0.12, 0.3), top = 0.022; let env = 0; for (let i = 0; i < d.n; i++) { const a = Math.max(Math.abs(d.L[i]), Math.abs(d.R[i])); env += (a > env ? 0.02 : 0.00012) * (a - env); if (env > top) { const g = 1 - at(talk, i) * (1 - Math.pow(top / env, 0.75)); d.L[i] *= g; d.R[i] *= g; } } }

    // ---- background sound of the place
    const list = staging.background(si), fadeN = 0.5 * SR, dipA = speechCurve(amb.n, spans, 0.3, 0.6), endA = Math.round((dur + 0.5) * SR);
    for (const { name: n, level } of list) { const b = ambienceLoop(n), off = hashStr(sc.id + n) % b.n, hop = SR / 20, lv = level ? Array.from({ length: Math.ceil(amb.n / hop) + 2 }, (_, j) => level(t0 + Math.min(dur - 0.001, j / 20))) : null, wl = filter('lp', 420, 0.6), wr = filter('lp', 420, 0.6);
      for (let i = 0; i < Math.min(endA, amb.n); i++) { const k = (i + off) % b.n; let L = b.L[k], R = b.R[k]; if (lv) { const j = Math.floor(i / hop), f = i / hop - j, a = lv[j], z = lv[j + 1], q = a.gain + (z.gain - a.gain) * f, m = a.muffle + (z.muffle - a.muffle) * f, dl = wl(L, 0), dr = wr(R, 0); L = (L * (1 - m) + dl * m * 1.5) * q; R = (R * (1 - m) + dr * m * 1.5) * q; }
        const g = Math.min(1, i / fadeN) * Math.min(1, (endA - i) / (fadeN * (last ? 3 : 2))) * (1 - 0.38 * at(dipA, i)); amb.L[i] += L * g; amb.R[i] += R * g; } }

    // ---- music, dipped under every voice
    if (spec.music !== false && sc.music !== false) {
      const ms: MusicSpec = spec.music ?? {}, mood = typeof sc.music === 'string' ? sc.music : sc.mood ?? ms.mood ?? 'tender'; let level = -25;
      if (licensed) { const m = licensed[0], s0 = Math.round(t0 * SR); for (let i = 0; i < Math.round((dur + 1) * SR); i++) { const v = m[(s0 + i) % m.length] ?? 0; music.dry.L[i] += v; music.dry.R[i] += v; } }
      else level = compose({ o: music, dur, mood, spec: ms, filmSeed: `${film.name}|${spec.title}`, speech: spans, sceneIndex: si });
      reverb(music.wet, music.dry, 1.15, 2.4, 0.9);
      const k = db(level + (ms.volume ?? 0) + settings.musicVolume) / Math.max(1e-5, rms(music.dry, nMain)), dip = speechCurve(music.dry.n, spans, 0.35, 0.9), low = db(settings.duckDb), cuts = shots.flatMap(s => s.actions.filter(a => a.do === 'music').map(a => ({ t: s.start - t0 + a.t, on: a.value !== 'off' && a.value !== false })));
      const fadeEnd = dur + (last ? 0.6 : 0.9), fadeLen = last ? 2.6 : 1.8;
      for (let i = 0; i < music.dry.n; i++) { const t = i / SR; let g = k * (1 - (1 - low) * at(dip, i)) * smooth((fadeEnd - t) / fadeLen); if (cuts.length) { let c = 1; for (const q of cuts) c = t >= q.t ? (q.on ? smooth((t - q.t) / 1.2) : 1 - smooth((t - q.t) / 0.5)) : c; g *= c; } music.dry.L[i] *= g; music.dry.R[i] *= g; }
    }

    // ---- put it together, keep the tail for the next scene
    const room = makeBus(total); reverb(wetRoom, room, indoor ? 0.42 : 0.9, indoor ? 0.55 : 1.0, indoor ? 1 : 0.7);
    const mix = makeBus(total);
    for (let i = 0; i < mix.n; i++) { mix.L[i] = voice.dry.L[i] + fx.dry.L[i] + amb.L[i] + music.dry.L[i] + room.L[i]; mix.R[i] = voice.dry.R[i] + fx.dry.R[i] + amb.R[i] + music.dry.R[i] + room.R[i]; if (carry && i < carry.n) { mix.L[i] += carry.L[i]; mix.R[i] += carry.R[i]; } }
    for (let i = 0; i < nMain; i += 3) { E.voice += voice.dry.L[i] ** 2; E.music += music.dry.L[i] ** 2; E.effects += fx.dry.L[i] ** 2; E.background += amb.L[i] ** 2; E.n++; }
    for (const [a, b] of spans) for (let i = Math.round(a * SR); i < Math.round(b * SR); i += 3) { voiceE += voice.dry.L[i] ** 2; const o = mix.L[i] - voice.dry.L[i]; otherE += o * o; voiceN++; sp.music += music.dry.L[i] ** 2; sp.effects += fx.dry.L[i] ** 2; sp.background += amb.L[i] ** 2; }
    writer.write(mix.L, mix.R, nMain); carry = { L: mix.L.slice(nMain), R: mix.R.slice(nMain), n: mix.n - nMain };
    log.dim(`  scene ${si + 1}/${spec.scenes.length} "${sc.id}" mixed`);
  }
  writer.close();
  // ---- loudness for YouTube: measure, set the level, then a limiter so nothing distorts
  const loud = async (f: string) => { const t = await ffmpeg(['-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], { quiet: false }), s = t.slice(t.lastIndexOf('Summary:')); return { I: parseFloat(/I:\s+(-?[\d.]+|-inf)/.exec(s)?.[1] ?? '-70'), tp: parseFloat(/Peak:\s+(-?[\d.]+|-inf)/.exec(s)?.[1] ?? '-70') }; };
  const goal = loudnessOf(film, tl); let gain = goal - (await loud(raw)).I, res = { I: -70, tp: 0 };
  for (let pass = 0; pass < 3; pass++) { await ffmpeg(['-i', raw, '-af', `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:attack=4:release=90:level=false,aresample=${SR}`, '-c:a', 'pcm_s16le', out]); res = await loud(out); if (Math.abs(res.I - goal) < 0.4) break; gain += clamp(goal - res.I, -4, 4); }
  fs.rmSync(raw, { force: true });
  const lv = (e: number, n: number) => +(10 * Math.log10(e / Math.max(1, n) + 1e-12)).toFixed(1);
  const report: AudioReport = { file: out, loudness: res.I, truePeak: res.tp, clarity: voiceN ? +(10 * Math.log10((voiceE + 1e-12) / (otherE + 1e-12))).toFixed(1) : null, key, layers: { voiceWhileSpeaking: lv(voiceE, voiceN), musicWhileSpeaking: lv(sp.music, voiceN), effectsWhileSpeaking: lv(sp.effects, voiceN), backgroundWhileSpeaking: lv(sp.background, voiceN), music: lv(E.music, E.n), effects: lv(E.effects, E.n), background: lv(E.background, E.n) } }; writeJson(info, report);
  log.ok(`Sound ready: ${report.loudness.toFixed(1)} LUFS, peak ${report.truePeak.toFixed(1)} dB${report.clarity === null || tl.draft ? '' : `, voice is ${report.clarity} dB above everything else`}`);
  return report;
}

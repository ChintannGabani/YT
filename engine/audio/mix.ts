// The sound mixer: voice, footsteps, effects, background and music for every scene, then loudness for YouTube.
import fs from 'node:fs';
import path from 'node:path';
import type { Film } from '../film.ts';
import type { MusicSpec, TimedShot, Timeline } from '../types.ts';
import { PICTURE_CODE } from '../timeline.ts';
import { planAll } from '../frame.ts';
import { cameraAt } from '../camera.ts';
import { placeAt, stepEvents, type Plan } from '../motion.ts';
import { GESTURES } from '../../library/characters/acting.ts';
import { makePlace } from '../../library/places/index.ts';
import { ffmpeg } from '../tools.ts';
import { ROOT, clamp, ensureDir, hashSources, hashStr, log, sha, smooth, writeJson, readJson } from '../util.ts';
import { compose } from './music.ts';
import { AMBIENCE, ambienceLoop, playSfx } from './sfx.ts';
import { SR, WavWriter, db, eq, filter, makeBus, readWav, reverb, type Bus, type Out } from './synth.ts';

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

export async function buildAudio(film: Film, tl: Timeline): Promise<AudioReport> {
  const { spec, settings } = film, code = hashSources([path.join(ROOT, 'engine', 'audio'), path.join(ROOT, 'library'), ...PICTURE_CODE], ['.ts']);
  const musicFile = spec.music && spec.music.file ? path.join(film.dir, spec.music.file) : '';
  const key = sha(JSON.stringify([code, spec.title, spec.music, settings.musicVolume, settings.duckDb, settings.loudness, settings.breaths, tl.format, musicFile && fs.existsSync(musicFile) ? fs.statSync(musicFile).mtimeMs : 0, spec.scenes.map(s => [s.mood, s.music, s.ambience, s.place]), tl.shots.map(s => [s.id, s.start, s.dur, s.actions, s.spec.camera, s.spec.actors, s.lines.map(l => [l.start, l.end, l.wav])])]));
  const dir = ensureDir(path.join(film.paths.cache, 'audio')), raw = path.join(dir, `${key}.raw.wav`), out = path.join(dir, `${key}.wav`), info = path.join(dir, `${key}.json`);
  if (fs.existsSync(info) && fs.existsSync(out)) { log.ok('Sound: reused (nothing changed)'); return readJson<AudioReport>(info); }
  log.step('Sound: composing music and mixing');
  let licensed: Float32Array[] | null = null;
  if (musicFile) { const w = path.join(dir, 'music-file.wav'); await ffmpeg(['-i', musicFile, '-ar', String(SR), '-ac', '1', '-c:a', 'pcm_s16le', w]); licensed = [readWav(w)]; }
  const plans = planAll(film, tl), writer = new WavWriter(raw); let carry: Bus | null = null, voiceE = 0, otherE = 0, voiceN = 0; const E = { voice: 0, music: 0, effects: 0, background: 0, n: 0 }, sp = { music: 0, effects: 0, background: 0 };

  for (let si = 0; si < spec.scenes.length; si++) {
    const sc = spec.scenes[si], shots = tl.shots.filter(s => s.scene === si); if (!shots.length) continue;
    const t0 = shots[0].start, dur = shots.reduce((s, x) => s + x.dur, 0), last = si === spec.scenes.length - 1, place = makePlace(sc.place), nMain = Math.round((t0 + dur) * SR) - Math.round(t0 * SR), total = dur + TAIL;
    const wetRoom = makeBus(total), voice: Out = { dry: makeBus(total), wet: wetRoom }, fx: Out = { dry: makeBus(total), wet: wetRoom }, music: Out = { dry: makeBus(total), wet: makeBus(total) }, amb = makeBus(total);
    const lines = shots.flatMap(s => s.lines), spans = lines.map(l => [l.start - t0, l.end - t0] as [number, number]);

    // ---- voices: a little clarity EQ, placed where the speaker stands
    for (const s of shots) for (const l of s.lines) {
      if (!l.wav) continue; const x = readWav(l.wav), p = plans[s.index].find(q => q.id === l.who), pan = p ? where(p, plans[s.index], s, l.start - s.start, place.ground, tl, settings.handheld).pan * 0.35 : 0;
      const far = p && (s.spec.camera?.framing ?? 'wide') === 'wide' ? db(-1.5) : 1, send = p ? (place.indoor ? 0.16 : 0.05) * (far < 1 ? 1.5 : 1) : 0.035, hp = filter('hp', 80), body = eq('peak', 260, -1.5), air = eq('peak', 3200, 2.2), hi = eq('high', 8500, 1.5);
      const gl = far * Math.cos((pan + 1) * Math.PI / 4) * Math.SQRT2, gr = far * Math.sin((pan + 1) * Math.PI / 4) * Math.SQRT2, s0 = Math.round((l.start - t0) * SR); let env = 0;
      for (let i = 0; i < x.length && s0 + i < voice.dry.n; i++) { let v = hi(air(body(hp(x[i], 0)))); const a = Math.abs(v); env += (a > env ? 0.004 : 0.0002) * (a - env); v *= env > 0.1 ? Math.pow(0.1 / env, 0.35) : 1; v *= 1.12; const k = s0 + i; voice.dry.L[k] += v * gl; voice.dry.R[k] += v * gr; wetRoom.L[k] += v * gl * send; wetRoom.R[k] += v * gr * send; }
      if (settings.breaths && !l.recorded && l.end - l.start > 3.2 && l.start - t0 > 0.5) playSfx('breath', voice, l.start - t0 - 0.33, { gain: -9, pan, send });
    }

    // ---- things we see make their sound: steps, gestures, thunder, switches
    for (const s of shots) {
      const o = s.start - t0, ps = plans[s.index], surf = place.ground.surface;
      for (const e of stepEvents(ps)) { if (e.t > s.dur) continue; const v = cameraAt(s, ps, place.ground, e.t, tl.format, settings.handheld), pan = clamp((e.x - v.cx) / (v.vw * 0.5), -1.3, 1.3), off = Math.max(0, Math.abs(pan) - 1); playSfx(`step-${surf}`, fx, o + e.t, { gain: -11 - 5 * e.z - 14 * off + (e.run ? 3 : 0) + (hashStr(String(e.t)) % 5) * 0.6 - 1.2 + 20 * Math.log10(clamp(e.heavy, 0.3, 1.5)), pan: pan * 0.6, send: place.indoor ? 0.25 : 0.06 }); }
      for (const a of s.actions) {
        const p = ps.find(q => q.id === a.who), pan = p ? where(p, ps, s, a.t, place.ground, tl, settings.handheld).pan * 0.5 : 0, send = place.indoor ? 0.25 : 0.1, name = GESTURES[a.do]?.sfx;
        if (a.do === 'sfx') playSfx(String(a.name), fx, o + a.t, { gain: (a.gain ?? 0) - 4, pan: typeof a.to === 'number' ? a.to * 2 - 1 : pan, send });
        else if (name) playSfx(name, fx, o + a.t + (name === 'clap' ? 0.25 : 0), { gain: -8, pan, send });
        else if (a.do === 'lightning') playSfx('thunder', fx, o + a.t + 0.55, { gain: (place.indoor ? -9 : -3) + (a.gain ?? 0), send: 0.2 });
        else if (a.do === 'lights' && a.value !== 'flicker') playSfx('switch', fx, o + a.t, { gain: -6, send });
        else if (['sit', 'stand', 'turn', 'give', 'hold'].includes(a.do)) playSfx('cloth', fx, o + a.t, { gain: -10, pan, send });
        if (a.do === 'hold' && a.prop === 'umbrella') playSfx('umbrella-open', fx, o + a.t, { gain: -6, pan, send });
        if ((a.do === 'hold' || a.do === 'give') && ['letter', 'book'].includes(String(a.prop))) playSfx('paper', fx, o + a.t, { gain: -8, pan, send });
      }
    }

    // ---- loud effects (thunder, horn, heartbeat) step back while someone speaks; quiet ones such as footsteps stay as they are
    { const d = fx.dry, talk = speechCurve(d.n, spans, 0.12, 0.3), top = 0.022; let env = 0; for (let i = 0; i < d.n; i++) { const a = Math.max(Math.abs(d.L[i]), Math.abs(d.R[i])); env += (a > env ? 0.02 : 0.00012) * (a - env); if (env > top) { const g = 1 - at(talk, i) * (1 - Math.pow(top / env, 0.75)); d.L[i] *= g; d.R[i] *= g; } } }

    // ---- background sound of the place
    const names = sc.ambience === false ? [] : (sc.ambience ?? place.ambience).filter(n => AMBIENCE[n]), fadeN = 0.5 * SR, dipA = speechCurve(amb.n, spans, 0.3, 0.6), endA = Math.round((dur + 0.5) * SR);
    for (const n of names) { const b = ambienceLoop(n), off = hashStr(sc.id + n) % b.n; for (let i = 0; i < Math.min(endA, amb.n); i++) { const k = (i + off) % b.n, g = Math.min(1, i / fadeN) * Math.min(1, (endA - i) / (fadeN * (last ? 3 : 2))) * (1 - 0.38 * at(dipA, i)); amb.L[i] += b.L[k] * g; amb.R[i] += b.R[k] * g; } }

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
    const room = makeBus(total); reverb(wetRoom, room, place.indoor ? 0.42 : 0.9, place.indoor ? 0.55 : 1.0, place.indoor ? 1 : 0.7);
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
  let gain = settings.loudness - (await loud(raw)).I, res = { I: -70, tp: 0 };
  for (let pass = 0; pass < 3; pass++) { await ffmpeg(['-i', raw, '-af', `volume=${gain.toFixed(2)}dB,aresample=192000,alimiter=limit=0.8:attack=4:release=90:level=false,aresample=${SR}`, '-c:a', 'pcm_s16le', out]); res = await loud(out); if (Math.abs(res.I - settings.loudness) < 0.4) break; gain += clamp(settings.loudness - res.I, -4, 4); }
  fs.rmSync(raw, { force: true });
  const lv = (e: number, n: number) => +(10 * Math.log10(e / Math.max(1, n) + 1e-12)).toFixed(1);
  const report: AudioReport = { file: out, loudness: res.I, truePeak: res.tp, clarity: voiceN ? +(10 * Math.log10((voiceE + 1e-12) / (otherE + 1e-12))).toFixed(1) : null, key, layers: { voiceWhileSpeaking: lv(voiceE, voiceN), musicWhileSpeaking: lv(sp.music, voiceN), effectsWhileSpeaking: lv(sp.effects, voiceN), backgroundWhileSpeaking: lv(sp.background, voiceN), music: lv(E.music, E.n), effects: lv(E.effects, E.n), background: lv(E.background, E.n) } }; writeJson(info, report);
  log.ok(`Sound ready: ${report.loudness.toFixed(1)} LUFS, peak ${report.truePeak.toFixed(1)} dB${report.clarity === null ? '' : `, voice is ${report.clarity} dB above everything else`}`);
  return report;
}

function where(p: Plan, ps: Plan[], s: TimedShot, t: number, g: Parameters<typeof placeAt>[1], tl: Timeline, hand: number) { const v = cameraAt(s, ps, g, t, tl.format, hand); return { pan: clamp((placeAt(p, g, t).x - v.cx) / (v.vw * 0.5), -1, 1) }; }

// Makes (or reuses) the voice for every line. The sounds come from the page "Voices" (src/takes.ts); your own recording always wins.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SKILLS } from './channel.ts';
import type { Film } from './film.ts';
import { spokenText } from './film.ts';
import { filmSounds } from './takes.ts';
import type { LineSpec, TimedLine, Word } from './types.ts';
import type { MouthSource } from './motion.ts';
import type { VoiceResult } from './timeline.ts';
import { findTool, pythonPath } from './tools.ts';
import { ROOT, StudioError, ensureDir, fmtDur, lerp, log, readJson, sha, writeJson } from './util.ts';

interface VoiceFile { duration: number; words: Word[]; mouth: { hz: number; open: number[]; wide: number[]; round: number[] }; match: number }
interface Job { key: string; id: string; text: string; voice?: string; tool?: string; speed: number; pitch: number; gain: number; out: string; recorded?: string }

const REC_EXT = ['.wav', '.flac', '.mp3', '.ogg'];
const chosen = new WeakMap<Film, Map<string, string>>();
/** The sound file of a line: your own recording (videos/<channel>/<film>/voice/recorded/<line id>.wav), else the voice that you chose on the page "Voices". */
export function recordingFor(film: Film, id: string): string | undefined {
  const own = REC_EXT.map(e => path.join(film.paths.recorded, id + e)).find(f => fs.existsSync(f)); if (own) return own;
  let all = chosen.get(film); if (!all) { all = filmSounds(film.dir, SKILLS); chosen.set(film, all); } return all.get(id);
}
const allLines = (film: Film): LineSpec[] => film.spec.scenes.flatMap(s => s.shots.flatMap(sh => sh.lines ?? []));

function jobFor(film: Film, l: LineSpec, version: string): Job {
  // a sound that is there already speaks the words of the script, whatever spelling the tool got: a new hard word must not change a finished film
  const v = film.voiceOf(l.who, l.voice), rec = recordingFor(film, l.id!), text = rec ? l.say || l.text : spokenText(film, l.text, l.say);
  const key = rec ? sha(Buffer.concat([fs.readFileSync(rec), Buffer.from(text + (v.gain ?? 0) + version)])) : sha(JSON.stringify([text, v.voice, v.speed ?? 1, v.pitch ?? 0, v.gain ?? 0, version, ...(v.tool ? [v.tool] : [])]));
  return { key, id: l.id!, text, voice: v.voice, tool: v.tool, speed: v.speed ?? 1, pitch: v.pitch ?? 0, gain: v.gain ?? 0, out: path.join(film.paths.cache, 'voice', key), recorded: rec };
}

const toResult = (j: Job): VoiceResult => { const d = readJson<VoiceFile>(`${j.out}.json`); return { key: j.key, duration: d.duration, words: d.words, wav: `${j.out}.wav`, mouth: `${j.out}.json`, recorded: !!j.recorded }; };

/** Returns the finished voices, or null when some lines have no voice yet (used for quick drafts). */
export function cachedVoices(film: Film): Map<string, VoiceResult> | null {
  const version = sha(fs.readFileSync(path.join(ROOT, 'voice', 'tts.py'))), out = new Map<string, VoiceResult>();
  for (const l of allLines(film)) { const j = jobFor(film, l, version); if (!fs.existsSync(`${j.out}.json`)) return null; out.set(j.id, toResult(j)); }
  return out;
}

export async function makeVoices(film: Film, opts: { force?: boolean } = {}): Promise<Map<string, VoiceResult>> {
  const version = sha(fs.readFileSync(path.join(ROOT, 'voice', 'tts.py'))), jobs = allLines(film).map(l => jobFor(film, l, version));
  const todo = [...new Map(jobs.filter(j => opts.force || !fs.existsSync(`${j.out}.json`)).map(j => [j.key, j])).values()];
  const silent = todo.filter(j => !j.recorded && !j.tool).map(j => j.id);
  if (silent.length) throw new StudioError(`No voice file for ${silent.length} of ${jobs.length} lines: ${silent.slice(0, 8).join(', ')}${silent.length > 8 ? ' …' : ''}\n  Make them on the website: open the video, page "Voices", then "Use in the film". Or put <line id>.mp3 or .wav into ${path.relative(ROOT, film.paths.recorded)}\n  To see the pictures without a voice: studio preview ${film.name} --draft`);
  if (todo.length) {
    log.step(`Voice: ${todo.length} of ${jobs.length} lines to make (the first one is slow because the voice model has to load)`);
    ensureDir(film.paths.build); const file = path.join(film.paths.build, 'voice-jobs.json'); writeJson(file, { ffmpeg: findTool('ffmpeg'), jobs: todo });
    const errors: string[] = []; let tail = '';
    await new Promise<void>((resolve, reject) => {
      const p = spawn(pythonPath(), [path.join(ROOT, 'voice', 'tts.py'), file], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' } });
      let buf = '', n = 0; p.stdout.setEncoding('utf8');
      p.stdout.on('data', (d: string) => {
        buf += d; const rows = buf.split('\n'); buf = rows.pop()!;
        for (const r of rows) { let m: { id: string; ok: boolean; seconds: number; match: number; took: number; error?: string }; try { m = JSON.parse(r); } catch { continue; } n++; if (m.ok) log.dim(`  ${n}/${todo.length}  ${m.id}  ${fmtDur(m.seconds)} of speech, made in ${m.took} s${m.match < 0.6 ? `   (word timing is a guess: match ${m.match})` : ''}`); else errors.push(`${m.id}: ${m.error}`); }
      });
      p.stderr.on('data', d => { tail = (tail + d).slice(-3000); });
      p.on('error', reject); p.on('close', code => (code === 0 || errors.length ? resolve() : reject(new StudioError(`The voice tool stopped (${code}):\n${tail}`))));
    });
    if (errors.length) throw new StudioError(`Some lines could not be spoken:\n  ${errors.join('\n  ')}`);
  }
  log.ok(`Voice ready: ${jobs.length} lines${todo.length ? '' : ', all reused'}`);
  return new Map(jobs.map(j => [j.id, toResult(j)]));
}

/** Mouth shapes read from the voice files, so lips follow the real sound. */
export function mouthSource(): MouthSource {
  const cache = new Map<string, VoiceFile['mouth'] | null>();
  return (line: TimedLine, t: number) => {
    if (!line.mouth) { const syl = Math.abs(Math.sin(t * 11)) * (0.6 + 0.4 * Math.sin(t * 3.1)); return { open: syl * 0.6, wide: 0.5, round: 0 }; }
    let m = cache.get(line.mouth); if (m === undefined) { m = fs.existsSync(line.mouth) ? readJson<VoiceFile>(line.mouth).mouth : null; cache.set(line.mouth, m); }
    if (!m) return { open: 0, wide: 0.5, round: 0 };
    const x = Math.max(0, (t + 0.03) * m.hz), i = Math.min(m.open.length - 1, Math.floor(x)), k = Math.min(m.open.length - 1, i + 1), f = x - i, g = (a: number[]) => lerp(a[i], a[k], Math.min(1, f));   // lips move a touch before the sound
    return { open: g(m.open), wide: g(m.wide), round: g(m.round) };
  };
}

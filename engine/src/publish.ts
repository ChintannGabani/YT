// Approvals, notes, captions file, thumbnail and the upload folder.
import fs from 'node:fs';
import path from 'node:path';
import { SKILLS } from './channel.ts';
import type { Film } from './film.ts';
import type { Timeline } from './types.ts';
import { makeRenderer } from './drawing.ts';
import { voiceSources } from './takes.ts';
import { mouthSource } from './voice.ts';
import { captionPages, drawThumbText } from './text.ts';
import { newCanvas, resetCtx } from './draw.ts';
import { ROOT, StudioError, ensureDir, fmtTime, readJson, sha, writeJson } from './util.ts';

export const STAGES = ['story', 'preview', 'final'] as const; export type Stage = (typeof STAGES)[number];
/** What an approval covers. If this changes later, the approval no longer counts. */
export const stageHash = (film: Film, stage: Stage, tl: Timeline | null) => sha(stage === 'story' ? JSON.stringify([film.spec.title, film.spec.scenes.map(s => s.shots.map(x => (x.lines ?? []).map(l => [l.who, l.text]))), ...written(film)]) : JSON.stringify([tl!.format, tl!.shots.map(s => s.hash), tl!.lines.map(l => l.wav), film.spec.music, film.settings.musicVolume]));
/** Words on the picture belong to the story too (nothing is added when a film has none). */
function written(film: Film) { const w = [...film.spec.scenes.flatMap(s => s.shots.flatMap(x => (x.actions ?? []).filter(a => a.do === 'card').map(a => [a.text, a.sub]))), ...(film.spec.endCard ? [[film.spec.endCard.text, film.spec.endCard.sub]] : [])]; return w.length ? [w] : []; }
const approvalFile = (film: Film, stage: Stage) => path.join(film.paths.approvals, stage === 'story' ? 'story.json' : `${stage}-${film.tag}.json`);
export function approve(film: Film, stage: Stage, tl: Timeline | null) { writeJson(approvalFile(film, stage), { stage, hash: stageHash(film, stage, tl), time: new Date().toISOString() }); }
export function approval(film: Film, stage: Stage, tl: Timeline | null): 'yes' | 'changed' | 'no' { const f = approvalFile(film, stage); if (!fs.existsSync(f)) return 'no'; return readJson<{ hash: string }>(f).hash === stageHash(film, stage, tl) ? 'yes' : 'changed'; }

export interface Note { time: string; film: string; shot?: string; at?: number; text: string }
export function addNote(film: Film, n: Omit<Note, 'time' | 'film'>, always = false) {
  const note: Note = { time: new Date().toISOString(), film: film.name, ...n }; ensureDir(film.dir); fs.appendFileSync(film.paths.notes, JSON.stringify(note) + '\n');
  if (always) fs.appendFileSync(path.join(ROOT, 'lessons.md'), `- ${note.time.slice(0, 10)} (${film.name}${n.shot ? `, ${n.shot}` : ''}): ${n.text.replace(/\s+/g, ' ')}\n`);
  return note;
}
export function readNotes(film: Film): Note[] { return fs.existsSync(film.paths.notes) ? fs.readFileSync(film.paths.notes, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l) as Note) : []; }

const stamp = (s: number) => { const ms = Math.round(s * 1000), p = (v: number, n = 2) => String(v).padStart(n, '0'); return `${p(Math.floor(ms / 3600000))}:${p(Math.floor(ms / 60000) % 60)}:${p(Math.floor(ms / 1000) % 60)},${p(ms % 1000, 3)}`; };
export function srt(film: Film, tl: Timeline): string {
  let n = 0; const out: string[] = []; for (const l of tl.lines) for (const p of captionPages(l, tl.format, film.settings.captions.size)) out.push(`${++n}\n${stamp(l.start + Math.max(0, p.start))} --> ${stamp(l.start + Math.min(p.end, l.end - l.start + 0.25))}\n${p.lines.map(r => r.map(w => w.w).join(' ')).join('\n')}\n`);
  return out.join('\n');
}
export function thumbnail(film: Film, tl: Timeline, file: string) {
  const th = film.spec.thumbnail, s = (th && tl.shots.find(x => x.id === th.shot)) || tl.shots[Math.floor(tl.shots.length / 2)], bare: Film = { ...film, settings: { ...film.settings, captions: { ...film.settings.captions, burn: false } }, spec: { ...film.spec, captions: { ...film.spec.captions, burn: false }, titleCard: false } };
  const clean: Timeline = { ...tl, shots: tl.shots.map(x => ({ ...x, title: undefined, endCard: undefined, fadeIn: 0, fadeOut: 0, actions: x.actions.filter(a => a.do !== 'card') })) }, r = makeRenderer(bare, clean, 'final', mouthSource()), im = r.render(s.startFrame + Math.min(s.frames - 1, Math.round((th?.at ?? s.dur * 0.5) * tl.fps))), [W, H] = tl.format === 'short' ? [1080, 1920] : [1280, 720], cv = newCanvas(W, H), c = cv.getContext('2d'); resetCtx(c); c.imageSmoothingQuality = 'high'; c.drawImage(im, 0, 0, W, H); if (th?.text) drawThumbText(c, W, H, th.text);
  fs.writeFileSync(file, cv.toBuffer('image/jpeg', 90));
}

/** Everything needed for the upload, in one folder. The caller has already checked rights, quality and approval. */
export function exportFilm(film: Film, tl: Timeline, video: string): string {
  if (!fs.existsSync(video)) throw new StudioError(`There is no final video yet. Run: studio final ${film.name}`);
  const dir = ensureDir(path.join(film.paths.export, film.tag)), y = film.spec.youtube ?? {}, chapters = tl.duration > 120 && film.spec.scenes.filter(s => s.title).length >= 3 ? film.spec.scenes.map((s, i) => ({ t: tl.sceneStarts[i], n: s.title })).filter(c => c.n) : [];
  const slug = path.basename(film.dir); fs.copyFileSync(video, path.join(dir, `${slug}.mp4`)); fs.writeFileSync(path.join(dir, `${slug}.hi.srt`), '\ufeff' + srt(film, tl)); thumbnail(film, tl, path.join(dir, 'thumbnail.jpg'));
  fs.writeFileSync(path.join(dir, 'youtube.txt'), '\ufeff' + [`TITLE\n${y.title ?? film.spec.title}`, `DESCRIPTION\n${y.description ?? film.spec.logline ?? ''}${chapters.length ? `\n\n${chapters.map((c, i) => `${i ? fmtTime(c.t).replace(/\.\d$/, '') : '0:00'} ${c.n}`).join('\n')}` : ''}`, `TAGS\n${(y.tags ?? []).join(', ')}`,
    'BEFORE YOU PRESS PUBLISH\n- Watch the whole video once with headphones.\n- YouTube asks if the video has "altered or synthetic" realistic content. A drawn cartoon normally does not need it, but read the question and answer honestly.\n- "Made for kids": say yes only if the film is really aimed at children. It turns off comments and personal ads.\n- Upload the .srt file under Subtitles > Hindi.'].join('\n\n') + '\n', 'utf8');
  const own = new Set(fs.existsSync(film.paths.recorded) ? fs.readdirSync(film.paths.recorded).map(f => path.parse(f).name) : []);
  writeJson(path.join(dir, 'rights.json'), { film: film.spec.title, made: new Date().toISOString(), filmFiles: film.spec.rights ?? [], engine: readJson(path.join(ROOT, 'settings', 'rights.json')), voices: voiceSources(film.dir, SKILLS), recordedByYou: tl.lines.filter(l => own.has(l.id)).map(l => l.id) });
  return dir;
}

// The work list of the engine: one job at a time, with progress, log and a stop button.
// Only the commands in this file can be started, never free text from the page.
import { spawn, execFile, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ENGINE, SKILLS } from './config.ts';
import { Jobs, Videos, diary } from './db.ts';
import { changed, jobNews } from './live.ts';
import { scanPlace, scanVideo } from './scan.ts';
import { PLACES } from './config.ts';
import { kitText, patchMeta, readKit, videoDir } from './store.ts';
import { Problem, isFolderName, newId, readJson } from './util.ts';
import { ACTIONS, FOLDER_STAGES, type Action, type Job, type Video } from '../shared/types.ts';

let current: { job: Job; child: ChildProcess | null; stopping: boolean } | null = null, closing = false;
export const working = () => current?.job ?? null;
/** Claude draws films with the engine too. Two heavy works at once are too much for the memory, so the list waits. claude.ts says when, and wakes the list afterwards. */
let claudeDraws = () => false; export const waitWhile = (f: () => boolean) => { claudeDraws = f; }, wake = () => { void next().catch(e => console.error('!', e)); };
const LIGHT: Action[] = ['approve', 'check', 'doctor'];
export const engineThere = () => fs.existsSync(path.join(ENGINE, 'src', 'cli.ts'));

function argsOf(j: Job): string[] {
  const slug = j.video.split('/')[1], o = j.options, extra = [...(o.format ? ['--format', o.format] : []), ...(o.shots?.length ? ['--shot', o.shots.join(',')] : []), ...(o.draft && j.action === 'preview' ? ['--draft'] : [])];
  if (j.action === 'doctor') return ['doctor']; if (j.action === 'samples') return ['samples', j.channel];
  if (j.action === 'approve') { const tag = j.step; return ['approve', slug, o.stage!, ...(tag ? ['--format', tag.startsWith('short') ? 'short' : 'wide', ...(tag.endsWith('-ink') ? ['--drawing', 'ink'] : [])] : [])]; }
  return [j.action, slug, ...extra];
}
/** How long the same work took the last time, in seconds. */
async function usual(action: Action, video: Video | null): Promise<number | null> {
  const run = video?.runs.filter(r => r.quality === action).at(-1); if (run) return run.took;
  const last = await Jobs.findOne({ action, state: 'done', ...(video ? { video: video._id } : {}) }).sort({ ended: -1 }).lean(); return last?.started && last.ended ? Math.round((Date.parse(last.ended) - Date.parse(last.started)) / 1000) : null;
}

export async function add(action: Action, target: { video?: string; channel?: string }, options: Job['options'] = {}): Promise<Job> {
  if (!engineThere()) throw new Problem('The engine folder was not found.', 503); const info = ACTIONS[action]; if (!info) throw new Problem('The engine does not know this work.');
  const video = target.video ? await Videos.findById(target.video).lean() : null; if (info.film && !video) throw new Problem('This video does not exist.', 404);
  if (info.film && !video!.has.script) throw new Problem('This video has no script (film.json) yet, so the engine has nothing to work with. First the story, then the script.', 409);
  if (action === 'samples' && !(isFolderName(target.channel ?? '') && fs.existsSync(path.join(SKILLS, target.channel!, 'box', 'channel.json')))) throw new Problem('The engine has no box for this channel yet.', 409);
  const shots = options.shots ?? []; if (shots.some(s => !/^[\w-]{1,40}$/.test(s))) throw new Problem('A shot name is wrong.');
  if (action === 'approve') { const s = options.stage; if (!s || (s !== 'story' && !video!.renders.some(r => r.what === s))) throw new Problem(`There is no ${s} video yet.`, 409); }
  const twin = await Jobs.findOne({ action, video: video?._id ?? '', channel: video?.channel ?? target.channel ?? '', state: { $in: ['waiting', 'working'] } }).lean(); if (twin) throw new Problem('This work is already on the list.', 409);
  const tag = action === 'approve' && options.stage !== 'story' ? video!.renders.find(r => r.what === options.stage)?.tag ?? '' : '';
  const job: Job = { _id: newId(), action, video: video?._id ?? '', channel: video?.channel ?? target.channel ?? '', title: video?.title ?? (action === 'samples' ? target.channel! : 'Engine'), options, state: 'waiting', percent: null, step: tag, left: '', log: [], made: new Date().toISOString(), started: null, ended: null, usual: await usual(action, video), seen: false };
  await Jobs.create(job); jobNews(job); changed('Jobs'); void next(); return job;
}

const plain = (s: string) => s.replace(/\u001b\[[0-9;]*m/g, '').replace(/\s+$/, ''), noise = /ExperimentalWarning|node --trace-warnings/;
async function next() {
  if (current || closing) return; const row = await Jobs.findOne({ state: 'waiting', ...(claudeDraws() ? { action: { $in: LIGHT } } : {}) }).sort({ made: 1 }).lean(); if (!row || current || closing || (claudeDraws() && !LIGHT.includes(row.action))) return;
  const job: Job = { ...row, state: 'working', started: new Date().toISOString() }, args = argsOf(job); job.step = 'Starting'; current = { job, child: null, stopping: false }; const me = current;
  await Jobs.updateOne({ _id: job._id }, { state: job.state, started: job.started, step: job.step }); jobNews(job); changed('Jobs');
  let sent = 0, saved = Date.now(), late: NodeJS.Timeout | null = null, lastPercent = false;
  const tell = () => { const now = Date.now(); if (now - sent > 250) { sent = now; jobNews(job); if (now - saved > 3000) { saved = now; void Jobs.updateOne({ _id: job._id }, { percent: job.percent, step: job.step, left: job.left, log: job.log }).catch(() => {}); } } else if (!late) late = setTimeout(() => { late = null; tell(); }, 260); };
  const line = (raw: string) => {
    const s = plain(raw); if (!s.trim() || noise.test(s)) return; const p = /^\s*(\d+)%\s+\S+ frames, about (.+) left/.exec(s);
    if (p) { job.percent = Number(p[1]); job.left = p[2]; if (lastPercent) job.log.pop(); lastPercent = true; } else lastPercent = false;
    if (s.startsWith('› ')) { job.step = s.slice(2); job.left = ''; if (/^(Sound|Voice)/.test(job.step)) job.percent = null; } job.log.push(s); if (job.log.length > 500) job.log.splice(0, 100); tell();
  };
  const code = await new Promise<number | null>(ok => {
    const child = spawn(process.execPath, ['src/cli.ts', ...args], { cwd: ENGINE, windowsHide: true, detached: GROUP, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NO_COLOR: '1', PYTHONUTF8: '1' } }); me.child = child;
    for (const out of [child.stdout, child.stderr]) { let rest = ''; out.setEncoding('utf8'); out.on('data', (d: string) => { const l = (rest + d).split(/\r?\n|\r/); rest = l.pop()!; l.forEach(line); }); out.on('end', () => { if (rest) line(rest); }); }
    child.on('error', e => { line(`✗ ${e.message}`); ok(1); }); child.on('close', ok);
  });
  if (late) clearTimeout(late); const bad = job.log.filter(l => l.startsWith('✗ ')).at(-1)?.slice(2);
  job.state = me.stopping ? 'stopped' : code === 0 ? 'done' : 'failed'; job.ended = new Date().toISOString(); job.left = ''; job.percent = job.state === 'done' ? 100 : job.percent; job.seen = job.state !== 'failed';
  job.step = job.state === 'stopped' ? 'You stopped it' : job.state === 'failed' ? bad || 'It stopped with an error' : job.action === 'check' ? checked(job.log) : job.action === 'approve' ? 'Your yes is saved. If the film changes later, you are asked again' : job.log.filter(l => l.startsWith('✓ ')).at(-1)?.slice(2) ?? 'Done';
  await finish(job).catch(e => job.log.push(`! ${(e as Error).message}`)); await Jobs.replaceOne({ _id: job._id }, job); current = null; jobNews(job); changed('Jobs', 'Home'); void next();
}

/** The result of a script check in one line: good, and how many tips there are to read. */
const checked = (log: string[]) => { const tips = log.filter(l => l.startsWith('! ')).length; return `The script is good${tips ? `. ${tips} ${tips === 1 ? 'tip' : 'tips'} to read` : ''}`; };

async function finish(job: Job) {
  if (job.state === 'done' && job.action === 'export') {        // the texts from the website are newer than the ones in the script
    const kit = await readKit(job.video), dir = path.join(videoDir(job.video), 'export'); if (kit?.saved) for (const d of fs.readdirSync(dir, { withFileTypes: true })) if (d.isDirectory()) fs.writeFileSync(path.join(dir, d.name, 'youtube.txt'), kitText(kit as Parameters<typeof kitText>[0]));
  }
  if (job.action === 'samples' || job.action === 'doctor') { for (const p of PLACES) if (p.id === 'look') await scanPlace(p); if (job.state === 'failed') await diary('engine', `${ACTIONS[job.action].name} stopped with an error`); return; }
  let v = await scanVideo(job.video);
  if (v?.byHand && job.state === 'done' && ['stills', 'preview', 'final'].includes(job.action)) { const now = job.action === 'final' ? 'ready' : 'film'; if (FOLDER_STAGES.indexOf(v.stage) < FOLDER_STAGES.indexOf(now)) { await patchMeta(job.video, m => ({ ...m, stage: now })); v = await scanVideo(job.video); } }
  if (job.action !== 'check' && job.action !== 'approve') await diary('engine', `${ACTIONS[job.action].name}: ${job.state === 'done' ? 'done' : job.state === 'stopped' ? 'stopped by you' : 'stopped with an error'}`, job.video);
  if (job.action === 'approve' && job.state === 'done') await diary('yes', `You said yes to the ${job.options.stage}`, job.video);
}

/** Linux and Mac: a started program gets its own group, so that "stop" also ends its helpers (voice, FFmpeg, drawing). Windows does this with taskkill. */
export const GROUP = process.platform !== 'win32';
/** Ends only the process that this website started, with its helpers. */
export const kill = (child: ChildProcess | null) => new Promise<void>(ok => { if (!child?.pid || child.exitCode !== null) return ok(); if (process.platform === 'win32') execFile('taskkill', ['/PID', String(child.pid), '/T', '/F'], { windowsHide: true }, () => ok()); else { try { process.kill(-child.pid, 'SIGTERM'); } catch { child.kill('SIGTERM'); } ok(); } });
export async function stop(id: string) {
  if (current?.job._id === id) { current.stopping = true; await kill(current.child); return; }
  const r = await Jobs.updateOne({ _id: id, state: 'waiting' }, { state: 'stopped', ended: new Date().toISOString(), step: 'You took it off the list', seen: true }); if (!r.matchedCount) throw new Problem('This work is not running.', 409); changed('Jobs');
}
export async function remove(id: string) { if (current?.job._id === id) throw new Problem('Stop it first.', 409); await Jobs.deleteOne({ _id: id }); changed('Jobs', 'Home'); }
export const clearDone = async () => { await Jobs.deleteMany({ state: { $in: ['done', 'failed', 'stopped'] } }); changed('Jobs', 'Home'); };
/** After a start: what was running when the website closed is marked, what was waiting goes on. */
export async function resume() { await Jobs.updateMany({ state: 'working' }, { state: 'stopped', ended: new Date().toISOString(), step: 'The website was closed', seen: true }); void next(); }
export async function shutdown() { closing = true; if (current) { current.stopping = true; await kill(current.child); } }
export const cliOptions = async (video: string) => (await readJson<{ format?: string }>(path.join(videoDir(video), 'film.json')).catch(() => null))?.format ?? 'wide';

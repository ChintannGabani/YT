// Home, search, engine work, bin, rules, settings.
import { Router } from 'express';
import fs from 'node:fs/promises';
import path from 'node:path';
import { DB_SHOWN, DESK, ENGINE, HOME, PORT, RULES, SITE, VIDEOS } from '../config.ts';
import { Activities, Channels, Files, Ideas, Jobs, Notes, SettingRows, Tasks, Videos, dbReady, dbText, diary, everything, settings } from '../db.ts';
import { bringBack, destroy, listBin } from '../bin.ts';
import * as jobs from '../jobs.ts';
import { changed } from '../live.ts';
import { findTool } from '../media.ts';
import { scanAll, scanIdeas, scanVideo, stillReading } from '../scan.ts';
import { changeIdeas, changeNotes, type NoteLine } from '../store.ts';
import { keepVersion } from '../texts.ts';
import { Problem, escapeRegex, list, newId, one, text, today, writeText } from '../util.ts';
import { ACTIONS, STAGE_NAME, TASKS, type Action, type Found, type Home, type Idea, type Job, type Need, type Rule, type Status, type YesStage } from '../../shared/types.ts';
import { isPhone } from '../phone.ts';
import { days, nextStep } from '../../shared/next.ts';

export const system = Router();
const started = new Date().toISOString(), version = (JSON.parse(await fs.readFile(path.join(SITE, 'package.json'), 'utf8')) as { version: string }).version;

system.get('/status', async (q, r) => {
  const s: Status = { phone: isPhone(q), db: dbReady(), dbText: dbText(), engine: { found: jobs.engineThere(), ffmpeg: !!findTool('ffmpeg'), busy: !!jobs.working(), waiting: dbReady() ? await Jobs.countDocuments({ state: 'waiting' }) : 0 }, reading: dbReady() && stillReading(), settings: await settings(), home: HOME, desk: DESK, dbUrl: DB_SHOWN, port: PORT, version, started, node: process.version }; r.json(s);
});

// ------------------------------------------------------------------ home
const day = (d: string, now: string) => { const n = days(now, d); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n < 0 ? `${-n} days ago` : `in ${n} days`; };
system.get('/home', async (q, r) => {
  const channel = text(q.query.channel, 64), now = today(), resting = channel ? [] : (await Channels.find({ resting: true }).lean()).map(c => c._id), inside = channel ? { channel } : { channel: { $nin: resting } };
  const [videos, failed, latest, activity, all, disk] = await Promise.all([Videos.find({ ...inside, aside: { $ne: true } }).select('-all').sort({ changed: -1 }).lean(), Jobs.find({ state: 'failed', seen: false, ...(channel ? { channel } : {}) }).sort({ ended: -1 }).limit(3).lean(), Files.find({ ...inside, work: false, kind: { $in: ['video', 'audio', 'image'] }, path: { $not: /\/versions\/v\d+\// } }).sort({ mtime: -1 }).limit(12).lean(), Activities.find(channel ? { channel } : {}).sort({ at: -1 }).limit(12).lean(), Videos.find().select('size work').lean(), fs.statfs(HOME).catch(() => null)]);
  const needs: Need[] = failed.map((j: Job) => ({ id: `job-${j._id}`, tone: 'bad', title: `${ACTIONS[j.action].name}: it did not work`, text: j.step, video: j.video, channel: j.channel, cover: null, button: 'See why', to: `/engine?job=${j._id}`, run: null }));
  for (const t of await Tasks.find({ state: 'failed', seen: false, ...(channel ? { channel } : {}) }).sort({ ended: -1 }).limit(3).lean()) needs.push({ id: `task-${t._id}`, tone: 'bad', title: `Claude, ${TASKS[t.kind].name.toLowerCase()}: it did not work`, text: t.step, video: t.video, channel: t.channel, cover: null, button: 'See why', to: t.video ? `/videos/${t.video}/story` : '/stories', run: null });
  for (const v of videos) {
    const s = nextStep(v, now), late = v.planned && v.stage !== 'uploaded' ? days(now, v.planned) : null, soon = late !== null && late <= 2; if (s.title === 'All done') { if (!v.notesOpen) continue; Object.assign(s, { title: v.notesOpen === 1 ? 'One open note' : `${v.notesOpen} open notes`, text: 'Tick it when it is solved, or keep it for the next video.', button: 'See the notes', tab: '' }); }
    needs.push({ id: v._id, tone: soon && s.tone !== 'bad' ? 'now' : s.tone, title: s.title, text: [s.text, v.planned && v.stage !== 'uploaded' ? `Planned ${day(v.planned, now)}.` : '', v.notesOpen && !/open note/.test(s.title) ? `${v.notesOpen} open ${v.notesOpen === 1 ? 'note' : 'notes'}.` : ''].filter(Boolean).join(' '), video: v._id, channel: v.channel, cover: v.cover, button: s.button, to: `/videos/${v._id}${s.tab ? `/${s.tab}` : ''}`, run: s.run ?? null });
  }
  const order = { bad: 0, now: 1, next: 2, soft: 3 }; needs.sort((a, b) => order[a.tone] - order[b.tone]);
  const out: Home = { needs, latest, activity, space: { free: disk ? disk.bavail * disk.bsize : 0, total: disk ? disk.blocks * disk.bsize : 0, videos: all.reduce((n, v) => n + v.size + v.work, 0), work: all.reduce((n, v) => n + v.work, 0) } }; r.json(out);
});

// ------------------------------------------------------------------ search
system.get('/search', async (q, r) => {
  const s = text(q.query.q, 100).trim().normalize('NFC'); if (s.length < 2) { r.json([]); return; } const re = { $regex: escapeRegex(s), $options: 'i' }, low = s.toLowerCase(), out: Found[] = [];
  const cut = (t: string) => { const i = t.toLowerCase().indexOf(low); return i < 0 ? '' : `${i > 30 ? '…' : ''}${t.slice(Math.max(0, i - 30), i + 90).trim()}`; }, seeIn = (t: string) => cut(t.split('\n').find(l => l.toLowerCase().includes(low)) ?? '');
  const [channels, videos, ideas, notes, files] = await Promise.all([Channels.find({ $or: [{ name: re }, { _id: re }] }).limit(5).lean(), Videos.find({ all: re }).sort({ changed: -1 }).limit(8).lean(), Ideas.find({ $or: [{ title: re }, { hook: re }, { note: re }] }).limit(6).lean(), Notes.find({ text: re }).limit(6).lean(), Files.find({ work: false, role: { $nin: ['website data', 'report'] }, name: re }).sort({ mtime: -1 }).limit(10).lean()]);
  for (const c of channels) out.push({ kind: 'channel', id: c._id, title: c.name, text: c.about, channel: c._id, to: `/channels/${c._id}` });
  for (const v of videos) { const inTitle = v.title.toLowerCase().includes(low) || v.slug.includes(low); out.push({ kind: 'video', id: v._id, title: v.title, text: inTitle ? `${STAGE_NAME[v.stage]}, ${v.slug}` : seeIn(v.all), channel: v.channel, to: `/videos/${v._id}${inTitle ? '' : '/story'}` }); }
  for (const i of ideas) out.push({ kind: 'idea', id: i._id, title: i.title, text: i.hook || cut(i.note), channel: i.channel, to: `/ideas?open=${i._id}` });
  for (const n of notes) out.push({ kind: 'note', id: n._id, title: cut(n.text), text: n.title, channel: n.channel, to: `/videos/${n.video}` });
  for (const f of files) out.push({ kind: 'file', id: f._id, title: f.name, text: f.dir || 'Papers', channel: f.channel, to: '', place: f.place, path: f.path, file: f.kind, mtime: f.mtime }); r.json(out);
});

// ------------------------------------------------------------------ engine
system.get('/jobs', async (_q, r) => { const now = jobs.working(), rows = await Jobs.find().sort({ made: -1 }).limit(60).lean(); r.json(rows.map(j => (now?._id === j._id ? now : j))); });
system.post('/jobs', async (q, r) => { const o = q.body.options ?? {}; if (q.body.action === 'approve') throw new Problem('Use the yes button of the video.'); r.status(201).json(await jobs.add(one(q.body.action, Object.keys(ACTIONS) as Action[], 'The work'), { video: text(q.body.video, 140), channel: text(q.body.channel, 64) }, { ...(o.format ? { format: one(o.format, ['wide', 'short'] as const, 'The shape') } : {}), ...(o.shots ? { shots: list(o.shots, 60, 40, 'Shots') } : {}), ...(o.stage ? { stage: one<YesStage>(o.stage, ['story', 'preview', 'final'], 'The step') } : {}), ...(o.draft ? { draft: true } : {}) })); });
system.post('/jobs/:id/stop', async (q, r) => { await jobs.stop(q.params.id); r.json({ ok: true }); });
system.post('/jobs/seen', async (_q, r) => { await Jobs.updateMany({ seen: false }, { seen: true }); changed('Jobs', 'Home'); r.json({ ok: true }); });
system.delete('/jobs/:id', async (q, r) => { await jobs.remove(q.params.id); r.json({ ok: true }); });
system.delete('/jobs', async (_q, r) => { await jobs.clearDone(); r.json({ ok: true }); });

// ------------------------------------------------------------------ bin
system.get('/bin', async (_q, r) => { r.json(await listBin()); });
system.post('/bin/:id/back', async (q, r) => {
  const { item, to } = await bringBack(q.params.id);
  if (item.what === 'idea') { const i = item.data as Idea; await changeIdeas(i.channel, all => [i, ...all.filter(x => x._id !== i._id)]); await scanIdeas(i.channel); }
  else if (item.what === 'note') { await changeNotes(to, n => [...n, item.data as NoteLine].sort((a, b) => a.time.localeCompare(b.time))); await scanVideo(to); }
  else if (item.what === 'channel') await scanAll(); else await scanVideo(to.split('/').slice(0, 2).join('/')); await diary('back', `Back from the bin: ${item.name}`, ['video', 'note'].includes(item.what) ? to : ''); r.json({ item, to });
});
system.delete('/bin/:id', async (q, r) => { await destroy(q.params.id); r.json({ ok: true }); });
system.delete('/bin', async (_q, r) => { for (const i of await listBin()) await destroy(i._id); r.json({ ok: true }); });

// ------------------------------------------------------------------ rules for all videos (engine/lessons.md) and all notes
const RULE = /^- (?:(\d{4}-\d\d-\d\d) (?:\(([^)]*)\))?:? ?)?(.*)$/;
const readRules = async () => { const s = await fs.readFile(RULES, 'utf8').catch(() => ''), lines = s.split('\n'); return { s, lines, rules: lines.flatMap((l, i): Rule[] => { const m = RULE.exec(l.trimEnd()); return m ? [{ id: i, date: m[1] ?? '', about: m[2] ?? '', text: m[3] }] : []; }) }; };
const saveRules = async (old: string, lines: string[]) => { await keepVersion('papers', 'engine/lessons.md', old, 'before a rule was changed'); await writeText(RULES, lines.join('\n')); changed('Rules'); };
const ruleText = (v: unknown) => { const t = text(v, 1500, 'The rule').replace(/\s+/g, ' ').trim(); if (!t) throw new Problem('Write the rule first.'); return t; };
system.get('/rules', async (_q, r) => { r.json((await readRules()).rules.reverse()); });
system.post('/rules', async (q, r) => { const t = ruleText(q.body.text), about = text(q.body.about, 60).replace(/[()\n]/g, '').trim() || 'all videos', { s, lines } = await readRules(); while (lines.length && !lines.at(-1)!.trim()) lines.pop(); lines.push(`- ${today()} (${about}): ${t}`, ''); await saveRules(s, lines); r.status(201).json({ ok: true }); });
const ruleAt = async (id: string, was: unknown) => { const x = await readRules(), rule = x.rules.find(k => String(k.id) === id); if (!rule || rule.text !== was) throw new Problem('The rules changed in the meantime. The page shows them again.', 409); return { ...x, rule }; };
system.patch('/rules/:id', async (q, r) => { const { s, lines, rule } = await ruleAt(q.params.id, q.body.was); lines[rule.id] = `- ${rule.date ? `${rule.date} (${rule.about || 'all videos'}): ` : ''}${ruleText(q.body.text)}`; await saveRules(s, lines); r.json({ ok: true }); });
system.post('/rules/:id/delete', async (q, r) => { const { s, lines, rule } = await ruleAt(q.params.id, q.body.was); lines.splice(rule.id, 1); await saveRules(s, lines); r.json({ ok: true }); });
system.get('/notes', async (_q, r) => { r.json(await Notes.find().sort({ done: 1, time: -1 }).lean()); });
system.get('/activity', async (q, r) => { const c = text(q.query.channel, 64); r.json(await Activities.find(c ? { channel: c } : {}).sort({ at: -1 }).limit(120).lean()); });

// ------------------------------------------------------------------ settings
system.patch('/settings', async (q, r) => { const b = q.body, p = { ...('name' in b ? { name: text(b.name, 30, 'The name').trim() } : {}), ...('tagline' in b ? { tagline: text(b.tagline, 60, 'The line').trim() } : {}), ...('you' in b ? { you: text(b.you, 40, 'Your name').trim() } : {}), ...('toured' in b ? { toured: b.toured === true } : {}) }; await SettingRows.updateOne({ _id: 'site' }, p, { upsert: true }); changed('Settings'); r.json(await settings()); });
system.post('/read-again', async (_q, r) => { await Files.deleteMany({}); await Videos.deleteMany({}); await scanAll(); changed('Home', 'Channels', 'Videos', 'Ideas', 'Notes', 'Files'); r.json({ videos: await Videos.countDocuments(), files: await Files.countDocuments() }); });
system.get('/backup', async (_q, r) => { r.attachment(`sutradhar-${today()}.json`).type('json').send(JSON.stringify({ made: new Date().toISOString(), id: newId(), ...(await everything()) }, null, 1)); });
system.get('/where', (_q, r) => { r.json({ videos: VIDEOS, engine: ENGINE, home: HOME }); });

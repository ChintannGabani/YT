// The story engine on the page: new story, choose an idea, talk to Claude, steps and report, test with real people, YouTube curve, rule book, exam, phone.
import { Router } from 'express';
import { spawn } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { CACHE, ENGINE } from '../config.ts';
import * as claude from '../claude.ts';
import { Channels, Ideas, Tasks, Videos, diary, recall, remember } from '../db.ts';
import { changed } from '../live.ts';
import { phoneState, setPhone } from '../phone.ts';
import { scanChannel, scanIdeas, scanVideo } from '../scan.ts';
import { alone, changeIdeas, patchMeta, readKit, videoDir, writeKit } from '../store.ts';
import { patchClaude, talePage, writeIdea } from '../tale.ts';
import { Problem, isFolderName, newId, number, one, readJson, slugify, text, today, writeJson, writeText } from '../util.ts';
import { KINDS, TASKS, type Exam, type Kit, type PersonTest, type Learned, type RuleBook, type StoryRule, type TaleIdea, type TalePage } from '../../shared/types.ts';
import { freeSlug, moveVideo, need } from './videos.ts';

export const stories = Router();
const kinds = Object.keys(KINDS), kindOf = (x: unknown) => one(x ?? '', ['', ...kinds], 'The kind of story'), firstWords = (s: string) => s.split(/[.\n।?!]/)[0].trim().slice(0, 60), shortSlug = (s: string) => slugify(s).split('-').slice(0, 5).join('-');
const idOf = (p: Record<string, string | string[]>) => `${p.channel}/${p.slug}`;
/** Runs one free command of the story engine and gives back what it wrote. */
const engine = (...args: string[]) => new Promise<{ code: number | null; lines: string[] }>(ok => { const c = spawn(process.execPath, ['src/cli.ts', 'write', ...args], { cwd: ENGINE, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NO_COLOR: '1' } }); let out = ''; for (const s of [c.stdout, c.stderr]) s.setEncoding('utf8').on('data', d => { out += d; }); c.on('error', e => ok({ code: 1, lines: [e.message] })); c.on('close', code => ok({ code, lines: out.split(/\r?\n/).filter(l => l.trim() && !/Warning|--trace/.test(l)) })); });
const must = async (...args: string[]) => { const r = await engine(...args); if (r.code !== 0) throw new Problem(r.lines.filter(l => l.startsWith('✗')).map(l => l.slice(2)).join(' ') || r.lines.at(-1) || 'The engine had an error.', 422); return r.lines; };

// ------------------------------------------------------------------ Claude: what works, what waits, the limit
stories.get('/desk', async (_q, r) => r.json(await claude.desk()));
stories.patch('/desk', async (q, r) => { if (q.body.atOnce !== undefined) await claude.setPlaces(Number(one(String(q.body.atOnce), ['1', '2'], 'How many at the same time'))); else await claude.setModel(one(q.body.model, ['opus', 'sonnet'], 'The model')); r.json(await claude.desk()); });
stories.post('/tasks/:id/stop', async (q, r) => { await claude.stop(q.params.id); r.json({ ok: true }); });
stories.post('/tasks/:id/again', async (q, r) => r.json(await claude.again(q.params.id)));
stories.delete('/tasks/:id', async (q, r) => { await claude.remove(q.params.id); r.json({ ok: true }); });
stories.post('/seen', async (_q, r) => { await Tasks.updateMany({ seen: false, state: { $in: ['done', 'failed', 'stopped'] } }, { seen: true }); changed('Home', 'Desk'); r.json({ ok: true }); });

// ------------------------------------------------------------------ rule book, exam, teacher videos, phone
const book = async (): Promise<RuleBook> => { const f = path.join(ENGINE, 'settings', 'story-rules.json'), b = await readJson<{ version: number; rules: StoryRule[] }>(f), old = (await fs.readFile(path.join(ENGINE, 'settings', 'story-rules-history.jsonl'), 'utf8').catch(() => '')).trim().split('\n').filter(Boolean); let last = ''; try { last = old.length ? (JSON.parse(old.at(-1)!) as { why: string }).why : ''; } catch { /* unreadable row */ } const dir = path.join(ENGINE, 'library', 'stories', 'lessons'), set = await readJson<{ name: string; version: number }>(path.join(ENGINE, 'library', 'stories', 'rules', 'set.json')), learned: Learned[] = []; for (const n of (await fs.readdir(dir).catch(() => [])).filter(x => x.endsWith('.json')).sort()) { const l = await readJson<Omit<Learned, 'tried' | 'bad' | 'good'> & { tried?: { ok: boolean }; bad?: { lines: string[] }; good?: { lines: string[] } }>(path.join(dir, n)); if (l?.id) learned.push({ id: l.id, date: l.date, rule: l.rule, said: l.said, failure: l.failure, principle: l.principle, kind: l.kind, state: l.state, tried: l.tried ? l.tried.ok : null, bad: l.bad?.lines ?? [], good: l.good?.lines ?? [] }); } return { version: b?.version ?? 0, rules: b?.rules ?? [], older: old.length, last, set: set ? `${set.name} v${set.version}` : '', learned }; };
stories.get('/rules', async (_q, r) => r.json({ book: await book(), exam: await recall<Exam>('exam') }));
stories.post('/rules', async (q, r) => {
  if (q.body.what === 'learn' || q.body.what === 'forget') { const l = text(q.body.id, 60); if (!/^[a-z0-9][a-z0-9-]*$/.test(l)) throw new Problem('This lesson does not exist.', 404); await alone('rules', () => must('lesson', q.body.what === 'learn' ? 'yes' : 'off', l)); await runExam(); r.json({ book: await book(), exam: await recall<Exam>('exam') }); return; }
  const what = one(q.body.what, ['add', 'yes', 'off', 'good', 'bad', 'back'], 'The change'), id = text(q.body.id, 10); if (what !== 'add' && what !== 'back' && !/^r\d+$/.test(id)) throw new Problem('This rule does not exist.', 404);
  await alone('rules', async () => { if (what === 'add') { const t = text(q.body.text, 300, 'The rule').replace(/\s+/g, ' ').trim(); if (!t || t.startsWith('--')) throw new Problem('Write the rule first.'); await must('rules', 'add', t, '--source', 'you', '--genre', one(q.body.genre ?? 'all', ['all', ...kinds], 'The kind')); } else if (what === 'back') await must('rules', 'back'); else await must('rules', what, id); });
  if (what === 'yes' || what === 'back' || what === 'off') await runExam(); changed('Rules'); r.json({ book: await book(), exam: await recall<Exam>('exam') });
});
async function runExam(): Promise<Exam> { const x = await engine('exam'), e: Exam = { ok: x.code === 0, at: new Date().toISOString(), lines: x.lines }; await remember('exam', e); changed('Rules'); return e; }
stories.post('/exam', async (_q, r) => r.json(await runExam()));
stories.post('/lesson', async (q, r) => { const u = text(q.body.link, 300, 'The link').trim(); if (!/^https:\/\/(www\.|m\.)?(youtube\.com\/(watch\?|shorts\/|live\/)|youtu\.be\/)[^\s"'`]+$/.test(u)) throw new Problem('This is not a link to a YouTube video.'); r.status(201).json(await claude.add('lesson', '', `Link: ${u}`)); });
stories.get('/phone', async (_q, r) => r.json(await phoneState()));
stories.post('/phone', async (q, r) => r.json(await setPhone(!!q.body.on, q.body.password === undefined || q.body.password === '' ? undefined : text(q.body.password, 100, 'The password'))));

// ------------------------------------------------------------------ a new story
/** "own": the user's own idea. Claude writes the whole story from it and nobody asks if it is new. Else Claude finds ten ideas first. "kind" is empty when Claude may decide it. */
stories.post('/', async (q, r) => {
  const channel = text(q.body.channel, 64), wish = text(q.body.wish, 6000, 'Your wish').trim(), own = !!q.body.own, kind = kindOf(q.body.kind); if (!isFolderName(channel) || !(await Channels.exists({ _id: channel }))) throw new Problem('Choose a channel.'); if (own && wish.length < 15) throw new Problem('Tell your idea in one or two sentences.');
  if (!claude.program()) throw new Problem('The claude program was not found on this computer. Open a terminal, type "claude" and sign in once.', 503); const name = text(q.body.title, 200).trim() || (own ? firstWords(wish) : ''), slug = await freeSlug(own ? shortSlug(name) : `story-${today()}`), id = `${channel}/${slug}`; await fs.mkdir(path.join(videoDir(id), 'story'), { recursive: true }); await patchMeta(id, () => ({ title: name || 'New story', made: new Date().toISOString() }));
  const from = text(q.body.idea, 60), kept = from ? await Ideas.findById(from).lean() : null; if (kept) { await changeIdeas(kept.channel, all => all.map(x => (x._id === from ? { ...x, state: 'used', video: id, changed: new Date().toISOString() } : x))); await scanIdeas(kept.channel); }
  const mine = own && kept?.by !== 'claude'; await writeIdea(id, mine ? 'you' : 'claude', kind, own ? wish : ''); await patchClaude(id, c => c ?? { session: '', made: new Date().toISOString(), begun: false, clicks: [], last: null }); await scanChannel(channel); await scanVideo(id); await diary('new', mine ? 'New story begun from your own idea' : 'New story begun', id); await claude.add(own ? 'story' : 'ideas', id, mine ? `This is my own idea:\n${wish}` : wish); r.status(201).json(await Videos.findById(id).select('-all').lean());
});

stories.get('/:channel/:slug', async (q, r) => {
  const id = idOf(q.params), v = await need(id), films = (await Videos.find({ parent: id }).select('slug').lean()).map(f => ({ id: f._id, slug: f.slug })), page: TalePage = { ...(await talePage(id, films)), task: await Tasks.findOne({ video: v._id }).sort({ made: -1 }).lean() }; r.json(page);
});
/** One of the ideas becomes the story, or an own idea that the user writes instead. The other good ones go to the ideas of the channel, so nothing is lost. */
stories.post('/:channel/:slug/choose', async (q, r) => {
  const id = idOf(q.params), v = await need(id), own = text(q.body.own, 6000, 'Your idea').trim(), pick = own ? 'own' : text(q.body.id, 40), wish = text(q.body.wish, 3000).trim(), kind = kindOf(q.body.kind), f = path.join(videoDir(id), 'story', 'ideas.json'), all = await readJson<{ best: string[]; chosen?: string; ideas: TaleIdea[] }>(f), i = own ? null : all?.ideas?.find(x => x.id === pick); if (!all?.ideas || (!own && !i)) throw new Problem('This idea does not exist.', 404); if (own && own.length < 15) throw new Problem('Tell your idea in one or two sentences.'); if (all.chosen) throw new Problem('An idea is chosen already.', 409); if (await Tasks.exists({ video: id, state: { $in: ['waiting', 'working', 'paused'] } })) throw new Problem('Claude is still working. Wait a moment.', 409);
  const title = i?.title ?? firstWords(own); await writeJson(f, { ...all, chosen: pick }); if (own) await writeIdea(id, 'you', kind, own); const have = new Set((await Ideas.find({ channel: v.channel }).select('title').lean()).map(x => x.title)), now = new Date().toISOString(), rest = all.ideas.filter(x => x.id !== pick && all.best.includes(x.id) && !have.has(x.title)); if (rest.length) { await changeIdeas(v.channel, l => [...l, ...rest.map(x => ({ _id: newId(), channel: v.channel, title: x.title, hook: x.first, note: [x.strange, x.why, `Last surprise: ${x.last}`].filter(Boolean).join('\n'), stars: 0, state: 'good' as const, checked: false, video: null, made: now, changed: now, by: 'claude' as const }))]); await scanIdeas(v.channel); }
  await patchMeta(id, m => ({ ...m, title })); let to = id; if (/^story-\d{4}-\d\d-\d\d(-\d+)?$/.test(v.slug)) { const slug = await freeSlug(own ? shortSlug(title) : slugify(title)); await moveVideo(id, `${v.channel}/${slug}`); to = `${v.channel}/${slug}`; } else await scanVideo(id);
  await claude.click(to, own ? 'took none of the ten ideas and wrote an own idea' : `chose the idea "${title}" (${pick})`); await diary('yes', own ? `Your own idea: ${title}` : `You chose the idea: ${title}`, to); await claude.add('story', to, i ? [`Chosen idea: ${i.title}\nFirst line: ${i.first}\nLast surprise: ${i.last}`, wish].filter(Boolean).join('\n\n') : `This is my own idea:\n${own}`); r.json(await Videos.findById(to).select('-all').lean());
});
stories.post('/:channel/:slug/task', async (q, r) => { const id = idOf(q.params); await need(id); r.status(201).json(await claude.add(one(q.body.kind, (Object.keys(TASKS) as (keyof typeof TASKS)[]).filter(k => k !== 'lesson'), 'The work'), id, text(q.body.text, 8000, 'Your text'))); });
stories.post('/:channel/:slug/title', async (q, r) => {
  const id = idOf(q.params), f = path.join(videoDir(id), 'story', 'titles.json'), n = number(q.body.index, 'The title', 50); await need(id); const t = await alone(f, async () => { const j = await readJson<{ titles: { text: string }[]; chosen: number }>(f); if (!j?.titles?.[n ?? -1]) throw new Problem('This title does not exist.', 404); j.chosen = n!; await writeJson(f, j); return j.titles[n!].text; });
  const rep = path.join(videoDir(id), 'check', 'report.json'), j = await readJson<{ title: string; titles: { chosen: boolean }[] }>(rep).catch(() => null); if (j?.titles) { j.title = t; j.titles.forEach((x, i) => { x.chosen = i === n; }); await writeJson(rep, j); }
  // the video and its upload texts get this title too
  await patchMeta(id, m => ({ ...m, title: t })); const kit = await readKit(id); if (kit?.saved) await writeKit(id, { ...(kit as Kit), title: t, titles: [t, ...(kit.titles ?? []).filter(x => x !== t)] }); await scanVideo(id); await claude.click(id, `chose the title "${t}"`); r.json({ ok: true });
});
stories.post('/:channel/:slug/people', async (q, r) => {
  const id = idOf(q.params), f = path.join(videoDir(id), 'check', 'people.json'), b = q.body as Record<string, unknown>; await need(id); await alone(f, async () => { const all = (await readJson<PersonTest[]>(f)) ?? []; if (b.remove) { await writeJson(f, all.filter(x => x.id !== b.remove)); return; } const name = text(b.name, 60, 'The name').trim(); if (!name) throw new Problem('Who was it? A first name is enough.'); await writeJson(f, [...all, { id: newId(), name, date: today(), want: text(b.want, 600), guess: text(b.guess, 600), dull: text(b.dull, 600), unclear: text(b.unclear, 600), goOn: one(b.goOn, ['yes', 'maybe', 'no'], 'The answer') }].slice(-30)); });
  if (!b.remove) await claude.click(id, `wrote down a test with a real person (check/people.json)`); changed('Tales'); r.json({ ok: true });
});
/** The curve from YouTube Studio, or a finished title test. The engine puts it next to the lines. */
stories.post('/:channel/:slug/numbers', async (q, r) => {
  const id = idOf(q.params), v = await need(id), title = q.body.test as { kind?: unknown; tried?: unknown[]; note?: unknown } | undefined, f = path.join(CACHE, `numbers-${newId()}.${title ? 'json' : 'txt'}`); let body = text(q.body.text, 60_000, 'The numbers');
  if (title) body = JSON.stringify({ kind: one(title.kind, ['title', 'thumbnail'], 'The test'), tried: (Array.isArray(title.tried) ? title.tried : []).slice(0, 3).map(x => { const o = x as Record<string, unknown>; return { text: text(o.text, 200, 'The title'), share: number(o.share, 'The share', 100) ?? 0 }; }).filter(x => x.text.trim()), note: text(title.note, 500) }); else if (!body.trim()) throw new Problem('Paste the numbers first.');
  await writeText(f, body); try { await must('numbers', v.slug, f); } finally { await fs.rm(f, { force: true }); } await scanVideo(id); changed('Tales'); await diary('numbers', title ? 'Title test from YouTube saved' : 'YouTube curve saved', id); await claude.click(id, title ? 'saved a title test from YouTube (numbers/title-tests.json)' : 'saved the YouTube curve (numbers/retention.json)'); r.json({ ok: true });
});

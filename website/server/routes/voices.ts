// The addresses of the page "Voices". What they do is in ../voices.ts, ../eleven.ts (with a key) and ../eleven-claude.ts (through Claude Code).
import { Router, type Request } from 'express';
import fs from 'node:fs';
import { pipeline } from 'node:stream/promises';
import { saveElevenKey } from '../config.ts';
import { elevenAccount, elevenSample, forgetAccount } from '../eleven.ts';
import * as eleven from '../eleven-claude.ts';
import { changed } from '../live.ts';
import { isPhone } from '../phone.ts';
import * as speaking from '../voices.ts';
import { Problem, list, number, one, text } from '../util.ts';
import { ELEVEN_WAYS, VOICE_TOOLS, type Age, type Sex, type VoicePick } from '../../shared/types.ts';
import { need } from './videos.ts';

export const voices = Router();
const SEXES = ['f', 'm', ''] as const, AGES = ['child', 'young', 'adult', 'old', ''] as const, idOf = async (q: Request) => { const id = `${q.params.channel}/${q.params.slug}`; await need(id); return id; }, keysOf = (v: unknown) => { const k = list(v, 3000, 20, 'The lines'); if (k.some(x => !/^[0-9a-f]{10}(-\d+)?$/.test(x))) throw new Problem('This line does not exist.', 404); return k; }, keyOf = (q: Request) => keysOf([q.params.key])[0];
const voiceOf = (v: unknown): (VoicePick & { rate: number; owner: string }) | undefined => { if (!v || typeof v !== 'object') return undefined; const o = v as Record<string, unknown>, id = text(o.id, 60, 'The voice'); if (!/^[\w-]{2,60}$/.test(id)) throw new Problem('This voice does not exist.', 404); return { id, name: text(o.name, 100, 'The name').trim() || id, rate: number(o.rate, 'The price', 100) || 1, owner: text(o.owner, 100) }; };

voices.get('/tools', async (q, r) => { const t = await speaking.voiceTools(); if (isPhone(q)) t.account.link = { ...t.account.link, url: '', command: '' }; r.json(t); });
/** ElevenLabs through Claude Code: connect, stop the sign-in, disconnect, look again, and which way is used when there is a key too. */
voices.post('/eleven/:what', async (q, r) => {
  const what = one(q.params.what, ['connect', 'cancel', 'disconnect', 'look', 'way'], 'This'); if (what === 'connect') await eleven.connect(); else if (what === 'cancel') await eleven.cancelSignIn(); else if (what === 'disconnect') await eleven.disconnect(); else if (what === 'look') await eleven.look(); else await eleven.setWay(one(q.body.way, ELEVEN_WAYS, 'The way')); r.json(await eleven.account());
});
/** The claude program asks here before and after every call to ElevenLabs. */
voices.post('/hook/:secret', async (q, r) => r.json(await eleven.hook(q.params.secret, q.body)));
/** The key goes one way only: from the page into website/.env. It is never sent back. */
voices.post('/key', async (q, r) => {
  const k = text(q.body.key, 300, 'The key').trim(); if (k && !/^[\w-]{20,200}$/.test(k)) throw new Problem('This does not look like a key of ElevenLabs. It is one long word that often starts with "sk_".'); saveElevenKey(k); forgetAccount(); const a = await elevenAccount(true); changed('VoiceTools', 'Voices');
  if (k && !a.ok) { saveElevenKey(''); forgetAccount(); throw new Problem(`${a.note} The key was not saved.`, 422); } r.json(a);
});
voices.get('/library', async (q, r) => { const s = (k: string, n = 60) => text(Array.isArray(q.query[k]) ? '' : q.query[k], n); r.json(await speaking.elevenList({ where: one(s('where') || 'mine', ['mine', 'library'], 'The place'), search: s('search').trim(), sex: one<Sex>(s('sex'), SEXES, 'The voice'), age: one<Age>(s('age'), AGES, 'The age'), page: Math.min(100, number(s('page'), 'The page') ?? 0) })); });
voices.get('/voice/:id/sample', async (q, r) => { const f = await elevenSample(q.params.id); r.setHeader('cache-control', 'private, max-age=86400'); r.type('mp3').sendFile(f, { dotfiles: 'allow', cacheControl: false }); });

voices.get('/:channel/:slug', async (q, r) => r.json(await speaking.voicePage(await idOf(q))));
voices.patch('/:channel/:slug/person', async (q, r) => {
  const b = q.body as Record<string, unknown>, v = voiceOf(b.voice); await speaking.setPerson(await idOf(q), text(b.who, 100, 'The name'), { ...(b.use ? { use: one(b.use, VOICE_TOOLS, 'The tool') } : {}), ...(v ? { voice: { ...v, tool: one((b.voice as Record<string, unknown>).tool, VOICE_TOOLS, 'The tool') } } : {}), ...('sex' in b ? { sex: one<Sex>(b.sex, SEXES, 'The voice') } : {}), ...('age' in b ? { age: one<Age>(b.age, AGES, 'The age') } : {}), ...('feeling' in b ? { feeling: text(b.feeling, 30) } : {}) }); r.json({ ok: true });
});
voices.post('/:channel/:slug/find', async (q, r) => r.json(await speaking.findVoices(await idOf(q), text(q.body.who, 100, 'The name'), text(q.body.wish, 300, 'The wish').trim())));
voices.post('/:channel/:slug/best', async (q, r) => r.json({ people: await speaking.bestVoices(await idOf(q), text(q.body.who, 100, 'The name')) }));
voices.post('/:channel/:slug/cast', async (q, r) => r.json({ without: await speaking.castAll(await idOf(q), one(q.body.tool, VOICE_TOOLS, 'The tool'), !!q.body.all) }));
voices.patch('/:channel/:slug/lines/:key', async (q, r) => { const b = q.body as Record<string, unknown>; await speaking.setLine(await idOf(q), keyOf(q), { ...('feeling' in b ? { feeling: b.feeling === null ? null : text(b.feeling, 30) } : {}), ...('say' in b ? { say: text(b.say, 2000, 'The line').replace(/\s+/g, ' ') } : {}), ...(b.pick ? { pick: text(b.pick, 40), how: one(b.how ?? 'person', ['line', 'person'], 'The choice') } : {}) }); r.json({ ok: true }); });
voices.post('/:channel/:slug/mark', async (q, r) => { await speaking.mark(await idOf(q), keysOf(q.body.keys), one(q.body.mark, ['ok', 'bad', ''], 'The mark')); r.json({ ok: true }); });
/** Claude reads the whole script: this takes up to a minute. */
voices.post('/:channel/:slug/feelings', async (q, r) => r.json(await speaking.setFeelings(await idOf(q), !!q.body.all)));
voices.post('/:channel/:slug/words', async (q, r) => { const b = q.body as Record<string, unknown>, word = (v: unknown, name: string, max: number) => { const s = text(v, max, name).replace(/\s+/g, ' ').trim(); if (/[<>[\]{}"]/.test(s)) throw new Problem(`${name} can only have letters.`); return s; }; r.json(await speaking.saveWord(await idOf(q), { word: word(b.word, 'The word', 60), ...('say' in b ? { say: word(b.say, 'The spelling', 120) } : {}), ...(b.tool ? { tool: one(b.tool, VOICE_TOOLS, 'The tool') } : {}), ...(b.right ? { right: true } : {}), here: !!b.here })); });
voices.post('/:channel/:slug/make', async (q, r) => { const b = q.body as Record<string, unknown>, v = voiceOf(b.voice); r.json(await speaking.make(await idOf(q), { keys: keysOf(b.keys), tool: one(b.tool, VOICE_TOOLS, 'The tool'), ...(v ? { voice: { id: v.id, name: v.name, ...(v.rate !== 1 ? { rate: v.rate } : {}) }, owner: v.owner } : {}), again: !!b.again, dry: !!b.dry, price: number(b.price, 'The price') ?? undefined })); });
voices.post('/:channel/:slug/stop', async (q, r) => { speaking.stop(await idOf(q)); r.json({ ok: true }); });
voices.post('/:channel/:slug/use', async (q, r) => r.json(await speaking.intoFilm(await idOf(q))));
voices.delete('/:channel/:slug/lines/:key/:id', async (q, r) => { r.json(await speaking.throwTry(await idOf(q), keyOf(q), text(q.params.id, 40))); });
/** A sound file as it is, not as JSON. */
voices.post('/:channel/:slug/lines/:key/own', async (q, r) => {
  const id = await idOf(q), key = keyOf(q); if (Number(q.headers['content-length'] ?? 0) > 60e6) throw new Problem('This file is too big for one line.', 413);
  await speaking.addOwn(id, key, text(q.query.name, 200, 'The name'), async file => { let n = 0; await pipeline(q, async function* (src: AsyncIterable<Buffer>) { for await (const d of src) { n += d.length; if (n > 60e6) throw new Problem('This file is too big for one line.', 413); yield d; } }, fs.createWriteStream(file)); }); r.status(201).json({ ok: true });
});

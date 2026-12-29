// "studio voice": the voices of a video in the terminal. Claude uses it for lines that were made in the chat, so that they show up on the page "Voices" too. Feelings and hard words work here in the same way as there.
import fs from 'node:fs';
import path from 'node:path';
import { SKILLS } from './channel.ts';
import { askFeelings, countFeelings, openLines, putFeelings } from './feelings.ts';
import { filmDir } from './film.ts';
import { VOICE_TOOLS, addTake, fixesOf, hardWords, hasWord, homeOf, isNew, letters, noFeeling, offWords, ownWordsFile, priceOf, putIntoFilm, readBook, readTools, rightWords, saveWord, sayIt, takeId, takePath, voicesOf, wordsFile, writeBook, type Take, type VoiceTool } from './takes.ts';
import { probe } from './tools.ts';
import { ROOT, StudioError, didYouMean, log } from './util.ts';

type Options = Record<string, string | true>;
const str = (o: Options, k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');
export function voiceCommand(video: string, args: string[], opt: Options): void | Promise<void> {
  if (!video) throw new StudioError('Which video? For example: studio voice case-01-dulhan'); const { dir } = homeOf(filmDir(video)); if (!fs.existsSync(dir)) throw new StudioError(`There is no video folder "${video}".`);
  const tools = readTools(ROOT), s = voicesOf(dir, SKILLS), wish = str(opt, 'tool'); if (wish && !VOICE_TOOLS.includes(wish as VoiceTool)) throw new StudioError(`--tool must be ${VOICE_TOOLS.join(', ')}.`); if (!s.lines.length) throw new StudioError('There are no spoken lines yet (story/script.md or film.json).');
  const [what = 'list', ...rest] = args, fixes = fixesOf(ROOT, SKILLS, dir), right = rightWords(ROOT, SKILLS, dir);
  switch (what) {
    case 'list': {
      const seen = new Set<string>(), rows = s.lines.filter(l => !seen.has(l.key) && seen.add(l.key)).map(l => { const p = s.book.people[l.who], tool = (wish || p?.use || '') as VoiceTool | '', c = s.book.lines[l.key], say = sayIt(tools, tool || 'elevenlabs', l, p, c, fixes), v = tool ? p?.voices?.[tool] : undefined, t = s.chosen.get(l.key), here = !!t && (!wish || (t.tool === wish && t.voice === v?.id)); return { key: l.key, part: l.part, who: l.who, tool, voice: v ?? null, feeling: say.feeling, noFeeling: noFeeling(tools, l, c), say: say.said, letters: priceOf(say.said, v?.rate), chosen: t ? { tool: t.tool, voice: t.name, file: t.file } : null, mark: t && c?.ok === t.id ? 'ok' : t && c?.bad === t.id ? 'bad' : '', off: t ? offWords(t, right) : [], there: here, inFilm: here && !isNew(s, l.key) }; }).filter(r => !opt.missing || !r.there);
      if (opt.json) { log.info(JSON.stringify(rows, null, 1)); break; }
      for (const r of rows) log.info(`  ${r.key.padEnd(12)} ${r.there ? (r.inFilm ? 'in the film' : 'made       ') : 'missing    '} ${r.who}: ${r.say}${r.tool ? `   [${tools.tools[r.tool].name}${r.voice ? `, ${r.voice.name}` : ', no voice yet'}]` : ''}`);
      log.info(`\n  ${rows.length} lines${opt.missing ? ' without a sound' : ''}, ${rows.reduce((n, r) => n + r.letters, 0)} letters. The voices are chosen on the website, page "Voices".`); const flat = rows.filter(r => r.noFeeling).length; if (flat) log.info(`  ${flat} of them have no feeling yet: studio voice ${video} feelings`); break;
    }
    case 'add': {
      const [key, file] = rest, l = s.lines.find(x => x.key === key); if (!l) throw new StudioError(`There is no line "${key ?? ''}".${didYouMean(key ?? '', s.lines.map(x => x.key))} See: studio voice ${video}`); if (!file || !fs.existsSync(file)) throw new StudioError(`The sound file "${file ?? ''}" is not there.`);
      const tool = (wish || (opt.id ? '' : 'own')) as Take['tool'], p = tool === 'own' ? undefined : s.book.people[l.who]?.voices?.[tool], voice = str(opt, 'id') || p?.id || (tool === 'own' ? 'own' : ''); if (!tool || !voice) throw new StudioError('Say which voice it is: --tool elevenlabs --id <voice> --name "Viraj"');
      const info = probe(file); if (!info.hasAudio || info.duration < 0.1) throw new StudioError('There is no sound in this file.'); const id = takeId(), to = takePath(l.key, id, path.extname(file)), say = tool === 'own' ? { feeling: 'normal', said: l.text } : sayIt(tools, tool, l, s.book.people[l.who], s.book.lines[l.key], fixes); fs.mkdirSync(path.dirname(path.join(dir, to)), { recursive: true }); fs.copyFileSync(file, path.join(dir, to));
      addTake(dir, { id, key: l.key, file: to, tool, voice, name: str(opt, 'name') || p?.name || (tool === 'own' ? 'Own recording' : voice), feeling: say.feeling, text: l.text, said: say.said, seed: 0, seconds: Math.round(info.duration * 100) / 100, credits: Number(str(opt, 'credits')) || 0, took: 0, at: new Date().toISOString() }); log.ok(`Kept for ${l.who}: ${l.text}`); break;
    }
    case 'use': { const r = putIntoFilm(dir, SKILLS); log.ok(`${r.ready} lines have their sound in the film (${r.put} new${r.away ? `, ${r.away} old ones away` : ''})`); if (r.missing.length) log.warn(`${r.missing.length} lines have no sound yet: ${r.missing.slice(0, 5).map(l => `${l.who}: ${l.text.slice(0, 30)}`).join(' | ')}${r.missing.length > 5 ? ' …' : ''}`); break; }
    case 'feelings': return (async () => {
      const n = openLines(tools, s.script, s.book, !!opt.all).length; if (!n) { log.ok('Every line has its feeling. To let Claude do them again: --all'); return; } log.step(`Claude reads the script and gives ${n} lines their feeling`);
      const r = await askFeelings(ROOT, SKILLS, dir, { all: !!opt.all }), b = readBook(dir), put = putFeelings(b, r.lines); writeBook(dir, b); log.ok(`${put} lines: ${countFeelings(tools, r.lines)}`); if (put < n) log.warn(`${n - put} lines are still without a feeling. Run it again for them.`);
    })();
    case 'word': {
      const [word, ...to] = rest, how = to.join(' ').trim(); if (!word || !letters(word)) throw new StudioError(`Which word? For example: studio voice ${video} word "काव्या" "काव् या"`); if (!how && !opt.away && !opt.right) throw new StudioError('Write how it sounds after the word, or --away, or --right when it sounds fine as it is.');
      saveWord(opt.here ? ownWordsFile(dir) : wordsFile(ROOT), word, { ...(opt.right ? { right: true } : { say: opt.away ? '' : how }), ...(wish ? { tool: wish as VoiceTool } : {}) }); const n = new Set(s.lines.filter(l => hasWord(l.text, word)).map(l => l.key)).size;
      log.ok(`${opt.right ? `"${word}" sounds fine` : opt.away ? `"${word}" is said as it is written again` : `"${word}" is said like "${how}"`}, ${opt.here ? 'only in this video' : 'in every video'}${wish ? `, with ${tools.tools[wish as VoiceTool].name}` : ''}.${n && !opt.right ? ` ${n} ${n === 1 ? 'line' : 'lines'} of this video ${n === 1 ? 'has' : 'have'} it: make ${n === 1 ? 'it' : 'them'} again to hear it.` : ''}`); break;
    }
    case 'words': {
      for (const [w, f] of Object.entries(fixes)) log.info(`  ${w}  is said like  ${VOICE_TOOLS.every(t => f[t] === f.libra) ? f.libra : VOICE_TOOLS.filter(t => f[t]).map(t => `${f[t]} (${tools.tools[t].name})`).join(', ')}`); if (right.size) log.info(`  Sound fine: ${[...right].join(', ')}`);
      const keys = new Set(s.lines.map(l => l.key)), hard = hardWords(s.takes.filter(t => keys.has(t.key)), fixes, right); for (const h of hard) log.warn(`${h.word}: the computer did not understand it in ${h.tries} tries of ${tools.tools[h.tool].name} (${h.lines.length} ${h.lines.length === 1 ? 'line' : 'lines'}). Listen to it first`); if (!Object.keys(fixes).length && !hard.length) log.info('  There are no hard words yet.'); break;
    }
    default: throw new StudioError(`"studio voice <video> ${what}" does not exist.${didYouMean(what, ['list', 'add', 'use', 'feelings', 'word', 'words'])} Choices: list, add, use, feelings, word, words.`);
  }
}

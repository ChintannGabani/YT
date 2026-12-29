// The window for a hard word: which word, how it sounds, with which tool, and where it counts.
import { useState } from 'react';
import { SpellCheck } from 'lucide-react';
import type { VoiceTool } from '../../../shared/types.ts';
import { cx } from '../app/lib.ts';
import { close, useSend } from '../app/store.ts';
import { useSaveWordMutation, useVoiceToolsQuery, useVoicesQuery } from '../app/voices.ts';
import { run } from '../ui/ask.ts';
import { Box } from '../ui/dialogs.tsx';
import { Btn, Field, Segment } from '../ui/parts.tsx';
import { pieces, plain, wordRepaired } from './voice-work.ts';

export function WordBox({ video, line, word: first, tool }: { video: string; line?: string; word?: string; tool?: VoiceTool }) {
  const { data: page } = useVoicesQuery(video), { data: tools } = useVoiceToolsQuery(), send = useSend(), [save, { isLoading }] = useSaveWordMutation(), l = line ? page?.lines[line] : undefined, words = l ? [...new Map(pieces(l.text).filter((_, i) => i % 2 === 0).map(w => w.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '')).filter(plain).map(w => [plain(w), w])).values()] : [], sayOf = (w: string) => { const s = page?.words.saved.filter(x => !x.right && plain(x.word) === plain(w)).at(-1)?.say; return (tool ? s?.[tool] : Object.values(s ?? {})[0]) ?? ''; };
  const [word, setWord] = useState(first ?? ''), [how, setHow] = useState(sayOf(first ?? '')), [by, setBy] = useState<VoiceTool | 'all'>(tool ?? 'all'), [where, setWhere] = useState<'all' | 'here'>('all'), choose = (w: string) => { setWord(w); setHow(sayOf(w)); }, same = how.trim() === word.trim();
  const keep = async () => { const w = word.trim(), r = await run(save({ id: video, word: w, say: how.trim(), ...(by === 'all' ? {} : { tool: by }), here: where === 'here' })); if (!r) return; send(close()); await wordRepaired(video, w, r.lines); };
  return <Box title="A hard word" icon={<SpellCheck size={22} />} onSubmit={() => void keep()} foot={<><Btn kind="plain" onClick={() => send(close())}>Cancel</Btn><Btn type="submit" kind="sun" busy={isLoading} disabled={!plain(word) || !plain(how) || same}>Save</Btn></>}>
    <p className="soft">The voice says a word wrongly? Write it the way it should sound. Only the voice reads this. The film still shows the right word.</p>
    {words.length ? <div className="field"><span>Which word?</span><div className="row wrap gap6" lang="hi">{words.map(w => <button key={w} type="button" className="chip" aria-pressed={plain(w) === plain(word)} onClick={() => choose(w)}>{w}</button>)}</div></div> : <Field label="The word, as it stands in the script"><input className="input" lang="hi" data-first={!first || undefined} value={word} maxLength={60} onChange={e => setWord(e.target.value)} /></Field>}
    <Field label="How the voice should say it" help={same && word ? 'This is the same as the word itself. Change it a little.' : 'In Hindi letters, the way you want to hear it. For example "काव-या" for "काव्या".'}><input className={cx('input', same && word && 'ask')} lang="hi" data-first={!!first || undefined} value={how} maxLength={120} onChange={e => setHow(e.target.value)} /></Field>
    <div className="row wrap gap16"><div className="field"><span>For which tool</span><Segment label="For which tool" value={by} onChange={setBy} items={[{ id: 'all', name: 'All three' }, ...(['libra', 'maya', 'elevenlabs'] as const).map(t => ({ id: t, name: tools?.tools[t].name ?? t }))]} /></div><div className="field"><span>Where it counts</span><Segment label="Where it counts" value={where} onChange={setWhere} items={[{ id: 'all', name: 'In every video' }, { id: 'here', name: 'Only here' }]} /></div></div></Box>;
}

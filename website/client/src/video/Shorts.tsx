// A long video and its Shorts belong together: each one shows the way to the other.
// Shorts are made only when you ask for them, for every video on its own. This box is the switch.
import { ArrowRight, Smartphone } from 'lucide-react';
import { Link } from 'react-router';
import { STAGE_NAME, type VideoPage } from '../../../shared/types.ts';
import { useEditVideoMutation, useStatusQuery, useVideosQuery } from '../app/api.ts';
import { plural, videoUrl } from '../app/lib.ts';
import { useGiveTaskMutation } from '../app/tales.ts';
import { run, sure } from '../ui/ask.ts';
import { Btn, Cover } from '../ui/parts.tsx';

export function ShortsBox({ v }: { v: VideoPage }) {
  const { data } = useVideosQuery(), { data: st } = useStatusQuery(), [edit, e] = useEditVideoMutation(), [give, g] = useGiveTaskMutation(), t = v.tale, on = !t || t.shortsOn, mother = v.parent ? data?.find(x => x._id === v.parent) : undefined, kids = (data ?? []).filter(x => x.parent === v._id && (on || x.main)), n = t?.shorts ?? 0, old = t?.sleeping ?? 0, ask = !!t?.script && !v.parent && !st?.phone, busy = e.isLoading || g.isLoading;
  if (v.parent ? !mother : !kids.length && !n && !t?.script) return null;
  const again = t?.stage === 'yes' ? ' They belong to your yes, so you may have to say yes one more time.' : '';
  const write = async () => { if (await sure({ title: 'Let Claude write Shorts?', text: `Two or three small stories of 30 to 55 seconds out of this story. The long story stays as it is. You read them under “Story” before anything else happens.${again} This uses the limit of your plan.`, button: 'Yes, write them' })) await run(give({ id: v._id, kind: 'shorts' }), 'Claude writes the Shorts'); };
  const back = async () => { if (await sure({ title: 'Make Shorts for this video?', text: `${plural(old, 'Short is', 'Shorts are')} written already. ${old === 1 ? 'It comes' : 'They come'} back to “Story” and “Voices”.${again}`, button: 'Yes, bring them back' })) await run(edit({ id: v._id, change: { shorts: true } }), 'The Shorts are back. Read them under “Story”'); };
  const off = async () => { if (await sure({ title: 'No Shorts for this video?', text: 'Then “Voices” and the film have only the long video. Nothing is deleted: the texts and voices of the Shorts wait, and you can bring them back.', button: 'Yes, no Shorts' })) await run(edit({ id: v._id, change: { shorts: false } }), 'This video has no Shorts now'); };
  return <section className="card pad stack shorts-box"><h2><Smartphone size={18} style={{ display: 'inline', verticalAlign: '-3px' }} /> {mother ? 'A Short of this video' : 'Shorts of this video'}</h2>{(mother ? [mother] : kids).map(x => <Link key={x._id} to={videoUrl(x._id)} className="row short-row"><Cover video={x} w={160} /><span className="grow"><b className="cut2" lang="hi">{x.title}</b><span className="tiny faint">{STAGE_NAME[x.stage]}{x.main ? '' : ', no film yet'}</span></span><ArrowRight size={16} /></Link>)}
    {mother ? <p className="tiny faint">In YouTube Studio choose the long video under "Related video", so viewers can go there.</p> : !on ? <><p className="small soft">None. Claude makes Shorts only when you ask for them here.{old ? ` ${plural(old, 'older text')} ${old === 1 ? 'waits' : 'wait'}.` : ''}</p>{ask ? <div><Btn kind="s" icon={<Smartphone size={16} />} busy={busy} onClick={() => void (old ? back() : write())}>Make Shorts</Btn></div> : null}</>
      : n ? <p className="small soft">{n > kids.length ? <>{kids.length ? `${n - kids.length} more ${n - kids.length === 1 ? 'is' : 'are'} written` : `${n} ${n === 1 ? 'is' : 'are'} written`}. Read {n === 1 ? 'it' : 'them'} under <Link className="as-link" to={`${videoUrl(v._id, 'story')}?text=shorts`}>Story</Link>. The films come after the long video. </> : null}{ask ? <button type="button" className="as-link" disabled={busy} onClick={() => void off()}>No Shorts for this video</button> : null}</p>
        : t ? <><p className="small soft">You asked for Shorts. No text is there yet.</p>{ask ? <div className="row wrap"><Btn kind="s" busy={busy} onClick={() => void write()}>Let Claude write them</Btn><Btn kind="plain s" onClick={() => void off()}>No Shorts</Btn></div> : null}</> : null}</section>;
}

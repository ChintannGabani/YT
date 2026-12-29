// The threads: every video is one thread from "Idea" to "Uploaded". Pull the bead to move it to the next step.
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { FOLDER_STAGES, STAGES, STAGE_ABOUT, STAGE_NAME, type Idea, type Video } from '../../../shared/types.ts';
import { cx, videoUrl, when } from '../app/lib.ts';
import { open, useSend } from '../app/store.ts';
import { ChannelName, Cover, colorOf, useChannel } from '../ui/parts.tsx';
import { Btn } from '../ui/parts.tsx';
import { useMenu } from '../ui/menu.tsx';
import { StepBtn, setStage, stepOf, videoItems } from '../video/actions.tsx';

/** The rest of the way hangs loose, the part that is done is pulled tight. */
export function Track({ at, from, color, label, onMove }: { at: number; from: number; color: string; label: string; onMove: (i: number) => void }) {
  const box = useRef<HTMLDivElement>(null), [drag, setDrag] = useState<number | null>(null), pos = drag ?? at * 25, near = Math.max(from, Math.min(4, Math.round(pos / 25))), part = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return Math.max(from * 25, Math.min(100, ((e.clientX - b.left) / b.width) * 100)); };
  return <div ref={box} className={cx('track', color, drag !== null && 'drag')}><svg viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d={`M${pos} 12${Array.from({ length: Math.max(0, Math.round((100 - pos) / 6.25)) }, (_, i) => { const a = pos + i * 6.25, b = Math.min(100, a + 6.25); return `Q${(a + b) / 2} ${i % 2 ? 4 : 20} ${b} 12`; }).join('')}`} className="loose" /><path d={`M0 12H${pos}`} className="tight" /></svg>
    {STAGES.map((s, i) => <button key={s} type="button" tabIndex={-1} className={cx('stop', i < pos / 25 && 'done', drag !== null && i === near && 'near')} style={{ left: `${i * 25}%` }} title={i < from ? STAGE_NAME[s] : `Move to "${STAGE_NAME[s]}"`} disabled={i < from || i === at} onClick={() => onMove(i)} />)}
    <span className="bead" role="slider" tabIndex={0} aria-label={`Step of ${label}`} aria-valuemin={from} aria-valuemax={4} aria-valuenow={near} aria-valuetext={STAGE_NAME[STAGES[near]]} title="Pull me to the next step" style={{ left: `${pos}%` }} onPointerDown={e => { e.preventDefault(); e.currentTarget.setPointerCapture(e.pointerId); setDrag(at * 25); }} onPointerMove={e => { if (drag !== null) setDrag(part(e)); }} onPointerUp={() => { if (drag !== null) { setDrag(null); if (near !== at) onMove(near); } }} onPointerCancel={() => setDrag(null)} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, n = at + d; if (d) e.preventDefault(); if (d && n >= from && n <= 4) onMove(n); }} />{drag !== null ? <span className="bead-word" style={{ left: `${pos}%` }}>{STAGE_NAME[STAGES[near]]}</span> : null}</div>;
}
function VideoThread({ v }: { v: Video }) {
  const c = useChannel(v.channel), go = useNavigate(), m = useMenu(() => videoItems(v, go), v.title), s = stepOf(v);
  return <li className="thread-row" onContextMenu={m.onContext}><button type="button" className="thread-who" onClick={() => void go(videoUrl(v._id))}><Cover video={v} w={160} /><span className="grow"><b className="cut" lang="hi">{v.title}</b><small className="cut">{v.planned && v.stage !== 'uploaded' ? <>Planned {when(v.planned)}</> : s.title}</small></span></button><Track at={STAGES.indexOf(v.stage)} from={1} color={colorOf(c)} label={v.title} onMove={i => void setStage(v._id, FOLDER_STAGES[i - 1])} /><StepBtn video={v} kind="" small />{m.menu}</li>;
}
function IdeaThread({ i }: { i: Idea }) {
  const c = useChannel(i.channel), send = useSend(), go = useNavigate(), make = () => { send(open({ name: 'video', idea: i })); };
  return <li className="thread-row"><button type="button" className="thread-who" onClick={() => void go(`/ideas?open=${i._id}`)}><span className={cx('cover idea', colorOf(c))}><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18h6M10 21.5h4M12 2.5a6.5 6.5 0 0 0-4 11.6c.7.6 1 1.4 1 2.2h6c0-.8.3-1.6 1-2.2A6.5 6.5 0 0 0 12 2.5z" /></svg></span><span className="grow"><b className="cut" lang="hi">{i.title}</b><small className="cut">{i.hook || 'Idea'}</small></span></button><Track at={0} from={0} color={colorOf(c)} label={i.title} onMove={n => { if (n > 0) make(); }} /><Btn kind="s" onClick={make}>Make it a video</Btn></li>;
}
export function Loom({ videos, ideas, max = 8 }: { videos: Video[]; ideas: Idea[]; max?: number }) {
  const [all, setAll] = useState(false), many = videos.length > max && !all;
  return <section className="card loom"><header><h2 className="grow">Where every video is</h2><span className="small faint hint">Pull a bead to move a video</span></header><div className="loom-head" aria-hidden="true"><span /><div>{STAGES.map((s, i) => <span key={s} style={{ left: `${i * 25}%` }} title={STAGE_ABOUT[s]}>{STAGE_NAME[s]}</span>)}</div><span /></div><ul>{(many ? videos.slice(0, max) : videos).map(v => <VideoThread key={v._id} v={v} />)}{ideas.map(i => <IdeaThread key={i._id} i={i} />)}</ul>{many ? <button type="button" className="more" onClick={() => setAll(true)}>Show all {videos.length} videos</button> : null}</section>;
}
export { ChannelName };

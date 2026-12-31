// The button "Claude" in the header and its list: every work of Claude in this website, what runs, what waits, what broke or was stopped, what is finished. Always in reach, on every page.
import { useRef, useState } from 'react';
import { Bot, Check, TriangleAlert, X } from 'lucide-react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';
import { HELPERS, TASKS, type Helper, type Task } from '../../../shared/types.ts';
import { ago, cx, took, videoUrl } from '../app/lib.ts';
import { useDeskQuery, useSetPlacesMutation } from '../app/tales.ts';
import { run } from '../ui/ask.ts';
import { IconBtn, Ring, Segment } from '../ui/parts.tsx';
import { CopyChat, TaskCard } from '../video/Claude.tsx';
import { earlier, spent, told } from '../video/earlier.ts';

const FINISHED = 8, lasted = (a: string | null, b: string | null) => (a && b ? took((Date.parse(b) - Date.parse(a)) / 1000) : '');
/** A finished work, or a short one for the voices, in one row. */
function Row({ state, name, title, to, text, end, copy }: { state: string; name: string; title: string; to: string; text: string; end: string; copy: React.ReactNode }) {
  return <li className="work-row">{state === 'working' ? <Ring part={null} size={24} /> : state === 'failed' ? <TriangleAlert size={18} className="bad-text" /> : state === 'done' ? <Check size={18} /> : <X size={18} />}<span className="grow"><b>{name}</b>{title ? <Link to={to} className="small soft cut" lang="hi">{title}</Link> : null}<small className="cut2">{text}</small></span><span className="tiny faint">{end}</span>{copy}</li>;
}
const inParts = (t: Task, all: Task[]) => { const before = earlier(t, all); return before.length ? `in ${before.length + 1} parts, together ${took(Math.round(spent([...before, t]) / 60) * 60)}` : lasted(t.started, t.ended); };
const taskRow = (t: Task, all: Task[]) => ({ at: t.ended ?? t.made, row: <Row key={t._id} state={t.state} name={TASKS[t.kind].name} title={t.title} to={t.video ? videoUrl(t.video, 'story') : '/stories?tab=rules'} text={[t.state === 'done' ? 'Done' : t.step.replace('tries it again by itself in a moment', 'tried it again by itself'), inParts(t, all)].filter(Boolean).join(' · ')} end={ago(t.ended ?? t.made)} copy={t.started ? <CopyChat session={t.session} video={t.video} /> : null} /> });
const helperRow = (h: Helper) => ({ at: h.ended ?? h.started, row: <Row key={h.id} state={h.state} name={HELPERS[h.kind]} title={h.title} to={videoUrl(h.video, 'voices')} text={[h.step, lasted(h.started, h.ended)].filter(Boolean).join(' · ')} end={h.ended ? ago(h.ended) : ''} copy={<CopyChat session={h.id} room={h.room} />} /> });

/** Works that were stopped in the middle, by the user or because the website was closed. An old one goes away when the same video got a newer work. */
const halfway = (tasks: Task[]) => tasks.filter(t => t.state === 'stopped' && !tasks.some(x => x.made > t.made && (t.video ? x.video === t.video : x.kind === t.kind)));

function List({ close }: { close: () => void }) {
  const { data: desk } = useDeskQuery(), [places] = useSetPlacesMutation(); if (!desk) return null; const old = (t: Task) => t.made, of = (...s: Task['state'][]) => desk.tasks.filter(t => s.includes(t.state)).sort((a, b) => old(a).localeCompare(old(b)));
  const works = of('working'), short = desk.helpers.filter(h => h.state === 'working'), waits = of('waiting', 'paused'), broke = of('failed').filter(t => !t.seen).reverse(), half = halfway(desk.tasks), shown = told(desk.tasks), past = [...desk.tasks.filter(t => !shown.has(t._id)).filter(t => t.state === 'done' || (t.state === 'stopped' && !half.includes(t)) || (t.state === 'failed' && t.seen)).map(t => taskRow(t, desk.tasks)), ...desk.helpers.filter(h => h.state !== 'working').map(helperRow)].sort((a, b) => b.at.localeCompare(a.at)).slice(0, FINISHED);
  return <div onClick={e => { if ((e.target as Element).closest('a')) close(); }}><header><h2 className="grow">What Claude does</h2><IconBtn label="Close" className="s" onClick={close}><X size={18} /></IconBtn></header>
    {!desk.program ? <p className="small bad-text">Claude was not found on this computer.</p> : null}
    <section><h3>Working now</h3>{works.map(t => <TaskCard key={t._id} t={t} link />)}{short.length ? <ul>{short.map(h => helperRow(h).row)}</ul> : null}{works.length || short.length ? null : <p className="small soft">Nothing. Start something in a story or on the page “Voices”.</p>}</section>
    {waits.length ? <section><h3>Waits</h3>{waits.map(t => <TaskCard key={t._id} t={t} link />)}</section> : null}
    {broke.length ? <section><h3>Did not work</h3>{broke.map(t => <TaskCard key={t._id} t={t} link />)}</section> : null}
    {half.length ? <section><h3>Stopped in the middle</h3>{half.map(t => <TaskCard key={t._id} t={t} link />)}</section> : null}
    {past.length ? <section><h3>Finished</h3><ul>{past.map(x => x.row)}</ul></section> : null}
    <footer><div className="row wrap"><span className="small grow">Videos at the same time</span><Segment label="Videos at the same time" value={String(desk.atOnce) as '1' | '2'} onChange={n => void run(places(n === '2' ? 2 : 1), n === '2' ? 'Claude works on two videos at the same time' : 'Claude works on one video after the other')} items={[{ id: '1', name: 'One' }, { id: '2', name: 'Two' }]} /></div><p className="tiny faint">Two use your Claude plan about twice as fast{desk.limit?.week !== null && desk.limit?.week !== undefined ? `. ${desk.limit.week}% of this week was used ${ago(desk.limit.at)}` : ''}. One video never gets two works, and only one film is made at a time. The copy sign gives you a line for the terminal: it opens the whole chat.</p></footer></div>;
}
export function ClaudePill() {
  const { data: desk } = useDeskQuery(), box = useRef<HTMLDivElement>(null), [open, setOpen] = useState(false), n = (...s: string[]) => desk?.tasks.filter(t => s.includes(t.state)).length ?? 0, works = n('working') + (desk?.helpers.filter(h => h.state === 'working').length ?? 0), waits = n('waiting', 'paused'), bad = desk?.tasks.filter(t => t.state === 'failed' && !t.seen).length ?? 0, half = desk ? halfway(desk.tasks).length : 0;
  const text = [works ? `${works} working` : '', waits ? `${waits} waiting` : '', bad ? `${bad} broke` : '', half ? `${half} stopped` : ''].filter(Boolean).join(', ');
  return <><button type="button" className={cx('pill claude-pill', works > 0 && 'on', bad > 0 && !works && 'bad')} popoverTarget="claude-works" aria-label={`Claude: ${text || 'free'}. Show all works`} title="Every work of Claude: what runs, waits, broke, was stopped or is finished">{works ? <Ring part={null} size={24} /> : bad ? <TriangleAlert size={17} /> : <Bot size={18} />}<span className="cut">{text ? <><b>Claude</b> {text}</> : 'Claude is free'}</span></button>
    {createPortal(<div ref={box} id="claude-works" className="claude-list" popover="auto" aria-label="What Claude does" onToggle={e => setOpen((e as unknown as { newState: string }).newState === 'open')}>{open ? <List close={() => box.current?.hidePopover()} /> : null}</div>, document.body)}</>;
}

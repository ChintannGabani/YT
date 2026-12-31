// The first page: what plays, what waits for you, where every video is, and the newest files.
import { useMemo, useRef, useState } from 'react';
import { AppWindow, ArrowRight, CalendarPlus, Check, Clapperboard, FileUp, HardDrive, Lightbulb, Play, Sparkles, Zap, PenLine } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { ACTIONS, draws, type FileInfo, type Need, type Video } from '../../../shared/types.ts';
import { useAddIdeaMutation, useHomeQuery, useIdeasQuery, useJobsQuery, useNotesQuery, useStatusQuery, useVideosQuery } from '../app/api.ts';
import { ago, bytes, clock, cx, dayDate, fileOf, greeting, iso, plural, videoUrl } from '../app/lib.ts';
import { open, set, show, useApp, useSend } from '../app/store.ts';
import { useDeskQuery } from '../app/tales.ts';
import { fileItems, showInWindows } from '../media/files.tsx';
import { SoundRow } from '../media/Wave.tsx';
import { VideoPlayer } from '../media/VideoPlayer.tsx';
import { useScope } from '../shell/Shell.tsx';
import { run } from '../ui/ask.ts';
import { useMenu } from '../ui/menu.tsx';
import { Beads, Bone, Bones, Btn, ChannelMark, ChannelName, Cover, Empty, FilePicture, colorOf, useChannel } from '../ui/parts.tsx';
import { StepBtn, makingText, useMaking } from '../video/actions.tsx';
import { Loom } from './Loom.tsx';

function Stage({ v }: { v: Video }) {
  const file = useMemo(() => fileOf(v, v.main!.path), [v.main?.path, v.main?.mtime, v.main?.media]), { data: notes } = useNotesQuery(), go = useNavigate(), color = colorOf(useChannel(v.channel));      // eslint-disable-line
  if (!file) return null; return <section className="card stage" aria-label="Newest video"><VideoPlayer file={file} marks={notes?.filter(n => n.video === v._id && n.at !== null).map(n => ({ at: n.at!, text: n.text, done: n.done }))} keys={false} /><footer><Link to={videoUrl(v._id)} className="grow stage-name"><h2 className="cut" lang="hi">{v.title}</h2><span className="small soft row gap16"><ChannelName id={v.channel} /><span className="cut">{v.main!.what === 'final' ? 'Final video' : 'Preview'}, {ago(v.main!.mtime)}</span></span></Link><Beads stage={v.stage} color={color} /><Btn onClick={() => void go(videoUrl(v._id))} icon={<ArrowRight size={17} />}>Open</Btn></footer></section>;
}
function NeedRow({ n, first, videos }: { n: Need; first: boolean; videos?: Video[] }) {
  const v = videos?.find(x => x._id === n.video), go = useNavigate(), now = useMaking(n.run ? v : undefined);
  return <li className={cx('need', `is-${n.tone}`, first && 'first')}><button type="button" className="need-pic" tabIndex={-1} aria-hidden="true" onClick={() => void go(n.video ? videoUrl(n.video) : n.to)}>{v ? <Cover video={v} w={first ? 320 : 160} /> : <span className="cover drawn c-red" />}</button><div className="grow"><b>{now ? makingText(now) : n.title}</b>{v ? <span className="small cut soft" lang="hi">{v.title}</span> : null}<span className="tiny faint cut2">{now ? 'It shows up here by itself.' : n.text}</span></div>{n.run && v ? <StepBtn video={v} kind={first ? 'sun' : ''} small /> : <Btn kind={first ? 'sun s' : 's'} onClick={() => void go(n.to)}>{n.button}</Btn>}</li>;
}
function QuickIdea() {
  const { id, channel } = useScope(), [t, setT] = useState(''), [add, { isLoading }] = useAddIdeaMutation(), { all } = useScope(), to = id || all.find(c => !c.resting)?._id || '', name = channel?.name ?? all.find(c => c._id === to)?.name; const save = async () => { if (t.trim() && (await run(add({ title: t.trim(), channel: to }), 'Idea saved'))) setT(''); };
  return <form className="card quick" onSubmit={e => { e.preventDefault(); void save(); }}><Lightbulb size={20} /><input value={t} onChange={e => setT(e.target.value)} maxLength={200} placeholder="An idea? Write it down before it is gone." aria-label="New idea" />{t ? <Btn type="submit" kind="sun s" busy={isLoading}>Save{name ? ` in ${name}` : ''}</Btn> : <Link to="/ideas" className="small soft">All ideas</Link>}</form>;
}
function Week({ videos }: { videos: Video[] }) {
  const send = useSend(), days = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + i); return iso(d); }), go = useNavigate();
  return <section className="card pad week"><div className="row"><h2 className="grow">Next seven days</h2><Link to="/calendar" className="small soft">Calendar</Link></div><div className="week-days">{days.map((d, i) => { const list = videos.filter(v => v.planned === d && v.stage !== 'uploaded'), x = dayDate(d); return <button key={d} type="button" className={cx(i === 0 && 'today', list.length > 0 && 'has')} title={list.length ? list.map(v => v.title).join(', ') : 'Plan a video for this day'} onClick={() => { if (list.length === 1) void go(videoUrl(list[0]._id)); else if (list.length) void go('/calendar'); else send(open({ name: 'video', planned: d })); }}><small>{i === 0 ? 'Today' : x.toLocaleDateString('en-GB', { weekday: 'short' })}</small><b className="num">{x.getDate()}</b>{list.length ? <span className="week-dots">{list.slice(0, 3).map(v => <Dot key={v._id} v={v} />)}</span> : <CalendarPlus size={14} />}</button>; })}</div></section>;
}
const Dot = ({ v }: { v: Video }) => <i className={cx('dot', colorOf(useChannel(v.channel)))} />;
function Latest({ files }: { files: FileInfo[] }) {
  const look = files.filter(f => f.kind !== 'audio').slice(0, 8), hear = files.filter(f => f.kind === 'audio').slice(0, 3), send = useSend();
  return <section className="card pad"><div className="row"><h2 className="grow">Newest files</h2><Link to="/files?view=all" className="small soft">All files</Link></div>{look.length ? <div className="reel">{look.map((f, i) => <FileTile key={f._id} f={f} onOpen={() => { send(show({ list: look, at: i })); }} list={look} />)}</div> : null}{hear.map(f => <SoundRow key={f._id} file={f} info={f.role} to={f.video ? videoUrl(f.video) : ''} />)}{!files.length ? <p className="soft small" style={{ marginTop: 8 }}>No files yet.</p> : null}</section>;
}
const plain = (name: string) => { const s = name.replace(/\.\w+$/, '').replace(/[-_]+/g, ' '); return s[0].toUpperCase() + s.slice(1); };
export function FileTile({ f, onOpen, list }: { f: FileInfo; onOpen: () => void; list?: FileInfo[] }) {
  const m = useMenu(() => fileItems(f, list), f.name); return <button type="button" className={cx('tile', f.kind, f.media && f.media.height > f.media.width && 'tall')} title={f.name} onClick={onOpen} onContextMenu={m.onContext}><span className="tile-pic"><FilePicture file={f} w={320} />{f.kind === 'video' ? <><span className="tile-play"><Play size={16} fill="currentColor" /></span>{f.media ? <span className="tile-time num">{clock(f.media.duration)}</span> : null}</> : null}</span><b className="cut">{f.role ? f.role[0].toUpperCase() + f.role.slice(1) : f.place === 'look' ? plain(f.name) : f.name}</b><small className="cut">{f.video ? f.video.split('/')[1] : f.place === 'look' ? 'channel look' : f.place === 'voices' ? 'voice test' : bytes(f.size)}, {ago(f.mtime)}</small>{m.menu}</button>;
}
function Space({ free, total, videos, work }: { free: number; total: number; videos: number; work: number }) {
  const { data: jobs } = useJobsQuery(), { data: desk } = useDeskQuery(), film = desk?.tasks.find(t => t.state === 'working' && draws(t.kind)), job = jobs?.find(j => j.state === 'working'), last = jobs?.find(j => j.state === 'done' && j.action !== 'approve'), low = total > 0 && free < 10e9;
  return <section className="card pad facts-box"><Link to="/engine" className="fact"><Sparkles size={19} /><span className="grow"><b>{job ? ACTIONS[job.action].name : film ? 'Claude makes a film' : 'The engine is free'}</b><small className="cut">{job ? `${job.title}${job.percent !== null ? `, ${job.percent}%` : ''}` : film ? film.title : last ? `Last: ${ACTIONS[last.action].name.toLowerCase()}, ${ago(last.ended ?? last.made)}` : 'It can make pictures, previews and final videos'}</small></span></Link><Link to="/engine" className="fact"><HardDrive size={19} /><span className="grow"><b className={low ? 'bad-text' : ''}>{bytes(free)} free on this disk</b><small className="cut">Videos use {bytes(videos)}{work > 1e6 ? `, ${bytes(work)} of it are work files` : ''}</small></span></Link></section>;
}
/** The things that are done most, one click away. */
function DoRow({ channel }: { channel: string }) {
  const send = useSend(), go = useNavigate(), items = [['New story', PenLine, () => void go('/stories')], ['New video', Clapperboard, () => send(open({ name: 'video', channel }))], ['New idea', Lightbulb, () => send(open({ name: 'idea', channel }))], ['Add files', FileUp, () => send(open({ name: 'upload' }))], ['Start the engine', Zap, () => void go('/engine')], ['Open my folders', AppWindow, () => void showInWindows(channel)]] as const;
  return <nav className="do-row pc" aria-label="Start something">{items.map(([name, I, act]) => <button key={name} type="button" onClick={act}><I size={18} /><span>{name}</span></button>)}</nav>;
}
export function Home() {
  const { id, channel, all } = useScope(), { data: home, error } = useHomeQuery(id), { data: videos } = useVideosQuery(), { data: ideas } = useIdeasQuery(), { data: st } = useStatusQuery(), send = useSend(), resting = useApp(s => s.ui.resting), sleeping = new Set(id ? [] : all.filter(c => c.resting).map(c => c._id));
  const mine = (videos ?? []).filter(v => (id ? v.channel === id : !sleeping.has(v.channel))), active = mine.filter(v => !v.aside), asleep = (videos ?? []).filter(v => sleeping.has(v.channel)), newest = [...active].filter(v => v.main).sort((a, b) => b.main!.mtime - a.main!.mtime)[0] ?? (id ? undefined : asleep.filter(v => v.main).sort((a, b) => b.main!.mtime - a.main!.mtime)[0]);
  const good = (ideas ?? []).filter(i => i.state !== 'used' && i.state !== 'later' && (!id || i.channel === id)).sort((a, b) => b.stars - a.stars || b.made.localeCompare(a.made)).slice(0, 3), n = home?.needs.length ?? 0, now = home?.needs.filter(x => x.tone === 'now' || x.tone === 'bad').length ?? 0, name = st?.settings.you, roomy = !!home && n <= 3;
  const order = (v: Video) => home?.needs.findIndex(x => x.video === v._id) ?? 0, sorted = [...active].sort((a, b) => (order(a) + 1 || 99) - (order(b) + 1 || 99)), kept = useRef<{ id: string; list: string[] }>({ id: '', list: [] });
  // the threads keep their place while the page is open, also when a bead was pulled
  if (home && videos) { if (kept.current.id !== id || !kept.current.list.length) kept.current = { id, list: sorted.map(v => v._id) }; else for (const [i, v] of sorted.entries()) if (!kept.current.list.includes(v._id)) kept.current.list.splice(i, 0, v._id); }
  const place = (v: Video) => kept.current.list.indexOf(v._id), rows = [...sorted].sort((a, b) => place(a) - place(b));
  if (error) return <div className="page"><Empty title="Home could not be loaded">{(error as { text: string }).text}</Empty></div>;
  return <div className="page home"><div className="page-head">{channel ? <Link to={`/channels/${channel._id}`} aria-label={`Page of ${channel.name}`} title={`Page of ${channel.name}`}><ChannelMark channel={channel} size={46} /></Link> : null}<div className="grow"><h1>{greeting()}{name ? `, ${name}` : ''}</h1><p>{!home || !videos ? 'One moment…' : now ? `${plural(n, 'thing')} ${n === 1 ? 'waits' : 'wait'} for you${channel ? ` in ${channel.name}` : ''}${now < n ? `, ${now} of them ${now === 1 ? 'needs' : 'need'} you now` : ''}.` : n ? 'Nothing is urgent. Below is what comes next.' : 'Everything is done. A good day for a new idea.'}</p></div><DoRow channel={id} /></div>
    <div className="home-top">{!videos ? <Bone h={420} /> : newest ? <Stage v={newest} /> : <section className="card"><Empty title="No video yet" action={<Btn kind="sun" onClick={() => send(open({ name: 'video', channel: id }))}>Make the first video</Btn>}>Start with an idea or a title. The folder and the page are made for you.</Empty></section>}
      <div className="home-side"><section className="card needs"><header><h2 className="grow">Waits for you</h2>{n ? <span className="count num">{n}</span> : null}</header>{!home ? <div className="pad"><Bones n={3} h={76} /></div> : n ? <ul>{home.needs.slice(0, 6).map((x, i) => <NeedRow key={x.id} n={x} first={i === 0} videos={videos} />)}{n > 6 ? <li className="more-line"><Link to="/videos">{n - 6} more under Videos</Link></li> : null}</ul> : <div className="calm"><Check size={26} /><p>Nothing. You are up to date.</p></div>}</section>{roomy ? <Week videos={mine} /> : null}</div></div>
    <QuickIdea />{videos && (rows.length || good.length) ? <Loom videos={rows} ideas={good} /> : null}
    {asleep.length ? <div className="resting-line"><button type="button" className="small soft" aria-expanded={resting} onClick={() => send(set({ resting: !resting }))}>{resting ? 'Hide' : 'Show'} {plural(asleep.length, 'video')} of resting channels</button></div> : null}{resting && asleep.length ? <Loom videos={asleep} ideas={[]} /> : null}
    <div className="home-low">{home ? <Latest files={home.latest} /> : <Bone h={260} />}<div className="stack gap16">{roomy ? null : <Week videos={mine} />}{home ? <Space {...home.space} /> : null}</div></div></div>;
}

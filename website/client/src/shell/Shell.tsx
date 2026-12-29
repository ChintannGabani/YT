// The frame around every page: the navy side with the thread, the bar on top, search, messages, the sound bar.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Bell, Boxes, CalendarDays, ChevronsLeft, ChevronsRight, ChevronsUpDown, CircleHelp, Clapperboard, Database, FileUp, Folder, House, Lightbulb, Menu as MenuIcon, Moon, PenLine, Plus, RotateCw, Search, Settings, StickyNote, Sun, Trash2, Tv, Unplug, X, Zap } from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router';
import { ACTIONS, type Status } from '../../../shared/types.ts';
import { useBinQuery, useBringBackMutation, useChannelsQuery, useIdeasQuery, useJobsQuery, useNotesQuery, useStatusQuery, useVideosQuery } from '../app/api.ts';
import { useDeskQuery } from '../app/tales.ts';
import { cx, isTyping, took, videoUrl } from '../app/lib.ts';
import { open, set, untoast, useApp, useSend, type Toast } from '../app/store.ts';
import { Look } from '../media/Look.tsx';
import { SoundDock } from '../media/Wave.tsx';
import { dropped, run } from '../ui/ask.ts';
import { Dialogs, newItems } from '../ui/dialogs.tsx';
import { useMenu } from '../ui/menu.tsx';
import { Btn, ChannelMark, Logo, Ring, colorOf } from '../ui/parts.tsx';
import { Palette } from './Palette.tsx';
import { Tour } from './Tour.tsx';

/** The channel that is chosen on the left. "" means all channels. */
export const useScope = () => { const id = useApp(s => s.ui.channel), { data } = useChannelsQuery(); return { id: data && !data.some(c => c._id === id) ? '' : id, channel: data?.find(c => c._id === id) ?? null, all: data ?? [] }; };

function ChannelSwitch({ narrow }: { narrow: boolean }) {
  const { id, channel, all } = useScope(), send = useSend(), go = useNavigate(), m = useMenu(() => [{ head: 'Show' }, { name: 'All channels', icon: <Boxes size={20} />, on: !id, do: () => { send(set({ channel: '' })); } }, ...all.map(c => ({ name: c.name + (c.resting ? '  (resting)' : ''), icon: <ChannelMark channel={c} size={22} />, on: c._id === id, do: () => { send(set({ channel: c._id })); } })), { line: true }, { name: 'New channel', icon: <Plus size={18} />, do: () => { send(open({ name: 'channel' })); } }, { name: 'Manage channels', icon: <Tv size={18} />, do: () => { void go('/channels'); } }], 'Choose a channel', false);
  return <><button type="button" className="switcher" title="Choose a channel" {...m.button}>{channel ? <ChannelMark channel={channel} size={30} /> : <span className="mark all"><Boxes size={17} /></span>}{narrow ? null : <><span className="grow"><small>Channel</small><b className="cut">{channel?.name ?? 'All channels'}</b></span><ChevronsUpDown size={16} /></>}</button>{m.menu}</>;
}
function Side() {
  const { narrow, drawer } = useApp(s => s.ui), send = useSend(), { pathname } = useLocation(), { data: st } = useStatusQuery(), { id, all } = useScope(), rest = new Set(all.filter(c => c.resting).map(c => c._id)), { data: videos } = useVideosQuery(), { data: ideas } = useIdeasQuery(), { data: notes } = useNotesQuery(), { data: jobs } = useJobsQuery(), { data: bin } = useBinQuery(), { data: desk } = useDeskQuery(), list = useRef<HTMLElement>(null), [y, setY] = useState<number | null>(null);
  const mine = <T extends { channel: string }>(l?: T[]) => l?.filter(x => !id || x.channel === id), job = jobs?.find(j => j.state === 'working'), claude = desk?.tasks.some(t => t.state === 'working'), wait = mine(videos)?.filter(v => v.tale && !v.aside && !v.parent && ['choose', 'ready', 'changed'].includes(v.tale.stage)).length || null, far = ['/files', '/engine', '/bin', '/settings', '/channels'];
  const items: [string, string, typeof House, ReactNode?][][] = [[['/', 'Home', House], ['/ideas', 'Ideas', Lightbulb, mine(ideas)?.filter(i => i.state !== 'used').length || null], ['/stories', 'Stories', PenLine, claude ? <Ring part={null} size={20} /> : wait], ['/videos', 'Videos', Clapperboard, mine(videos)?.filter(v => !v.aside && (id || !rest.has(v.channel))).length || null], ['/calendar', 'Calendar', CalendarDays], ['/files', 'Files', Folder]], [['/engine', 'Engine', Zap, job ? <Ring part={job.percent === null ? null : job.percent / 100} size={20} /> : null], ['/notes', 'Notes and rules', StickyNote, mine(notes)?.filter(n => !n.done).length || null], ['/channels', 'Channels', Tv]], [['/bin', 'Bin', Trash2, bin?.length || null], ['/settings', 'Settings', Settings]]];
  useEffect(() => { const a = list.current?.querySelector<HTMLElement>('a.active'); setY(a ? a.offsetTop + a.offsetHeight / 2 : null); }, [pathname, narrow, !!videos]);
  useEffect(() => { send(set({ drawer: false })); }, [pathname, send]);
  return <aside className={cx('side', narrow && 'narrow', drawer && 'drawer')}><NavLink to="/" className="brand" aria-label={`${st?.settings.name ?? 'Sutradhar'}, home`}><Logo size={36} />{narrow ? null : <span><b>{st?.settings.name ?? 'Sutradhar'}</b><small className="cut">{st?.settings.tagline}</small></span>}</NavLink><ChannelSwitch narrow={narrow} />
    <nav ref={list} aria-label="Pages"><i className="nav-thread" aria-hidden="true" />{y !== null ? <i className="nav-bead" aria-hidden="true" style={{ transform: `translateY(${y}px)` }} /> : null}{items.map((g, k) => <div key={k} className="nav-group">{g.filter(([to]) => !st?.phone || !far.includes(to)).map(([to, name, I, more]) => <NavLink key={to} to={to} end={to === '/'} title={narrow ? name : undefined}><I size={19} strokeWidth={1.9} /><span className="grow">{name}</span>{typeof more === 'number' ? <em className="num">{more}</em> : more}</NavLink>)}</div>)}</nav>
    <footer><NavLink to="/guide" className="to-guide" title="What this website can do"><CircleHelp size={18} /><span>Guide</span></NavLink><button type="button" className="fold" title={narrow ? 'Make it wide' : 'Make it narrow'} aria-label={narrow ? 'Make the side wide' : 'Make the side narrow'} onClick={() => send(set({ narrow: !narrow }))}>{narrow ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}</button></footer></aside>;
}
function EnginePill() {
  const { data: jobs } = useJobsQuery(), go = useNavigate(), job = jobs?.find(j => j.state === 'working'), waiting = jobs?.filter(j => j.state === 'waiting').length ?? 0, bad = jobs?.filter(j => j.state === 'failed' && !j.seen).length ?? 0;
  return <button type="button" className={cx('pill', job && 'on', bad > 0 && !job && 'bad')} title="Open the engine page" onClick={() => void go('/engine')}>{job ? <Ring part={job.percent === null ? null : job.percent / 100} size={24} /> : bad ? <Bell size={17} /> : <i className="ready-dot" />}<span className="cut">{job ? <><b>{ACTIONS[job.action].name}</b>{job.percent !== null ? ` ${job.percent}%` : ''}{waiting ? `, ${waiting} waiting` : ''}</> : bad ? `${bad} did not work` : 'Engine is free'}</span></button>;
}
function Top() {
  const { theme, drawer } = useApp(s => s.ui), send = useSend(), go = useNavigate(), { data: st } = useStatusQuery(), m = useMenu(() => newItems(send, undefined, () => { void go('/stories'); }), 'New');
  return <header className="top"><button type="button" className="icon-btn burger" aria-label="Menu" onClick={() => send(set({ drawer: !drawer }))}>{drawer ? <X size={21} /> : <MenuIcon size={21} />}</button><button type="button" className="find" onClick={() => send(set({ palette: true }))}><Search size={17} /><span className="grow cut">Find a video, a line, a file or an idea</span><kbd>Ctrl K</kbd></button><span className="grow" /><button type="button" className="explain-btn" aria-label="Explain this page" title="What can I do here? Step by step (H)" onClick={() => send(open({ name: 'help' }))}><CircleHelp size={18} /><span>Explain this page</span></button>{st?.phone ? null : <EnginePill />}
    <button type="button" className="icon-btn" aria-label={theme === 'dark' ? 'Light colours' : 'Dark colours'} title={theme === 'dark' ? 'Light colours' : 'Dark colours'} onClick={() => send(set({ theme: theme === 'dark' ? 'light' : 'dark' }))}>{theme === 'dark' ? <Sun size={19} /> : <Moon size={19} />}</button>{st?.phone ? null : <button type="button" className="btn sun" {...m.button}><Plus size={18} />New</button>}{m.menu}</header>;
}
function Message({ t }: { t: Toast }) {
  const send = useSend(), [back] = useBringBackMutation(), go = useNavigate(); useEffect(() => { const x = setTimeout(() => send(untoast(t.id)), t.bad ? 9000 : t.undo ? 8000 : 4200); return () => clearTimeout(x); }, [t, send]);
  return <div className={cx('toast', t.bad && 'bad')} role={t.bad ? 'alert' : 'status'}><span className="cut2">{t.text}</span>{t.undo ? <button type="button" onClick={() => { void run(back(t.undo!), 'It is back'); send(untoast(t.id)); }}>Undo</button> : null}{t.to ? <button type="button" onClick={() => { void go(t.to!); send(untoast(t.id)); }}>{t.toText ?? 'Open'}</button> : null}<button type="button" className="icon-btn s" aria-label="Close" onClick={() => send(untoast(t.id))}><X size={17} /></button></div>;
}
/** The messages stand in the top layer, also over open windows. */
function Messages({ list }: { list: Toast[] }) { const box = useRef<HTMLDivElement>(null); useEffect(() => { const b = box.current; if (!b?.showPopover) return; if (b.matches(':popover-open')) b.hidePopover(); if (list.length) b.showPopover(); }, [list]); return <div ref={box} className="toasts" popover="manual">{list.map(t => <Message key={t.id} t={t} />)}</div>; }
const ATLAS_LIST = 'https://cloud.mongodb.com/go?l=https%3A%2F%2Fcloud.mongodb.com%2Fv2%2F%3Cproject%3E%23%2Fsecurity%2Fnetwork%2FaccessList';
interface Help { title: string; text: ReactNode; why?: string }
/** The right help for this database: in the cloud (Atlas), on Linux or on Windows. */
function dbHelp(s: Status): Help {
  if (!s.dbUrl.startsWith('mongodb+srv:')) return { title: 'The database is not running', why: s.dbText, text: s.home.startsWith('/') ? <>The page needs <b>MongoDB</b> on this computer. Open a terminal and type <b>sudo systemctl start mongod</b>.</> : <>The page needs <b>MongoDB</b> on this computer. Open the Windows app "Services", find "MongoDB Server" and click "Start". If it is not in the list, install "MongoDB Community Server".</> };
  if (!/whitelist|access list/i.test(s.dbText)) return { title: 'The cloud database does not answer', why: s.dbText, text: <>Your database is in the cloud (<b>MongoDB Atlas</b>). Is the internet on? The address and the password are in <b>website/.env</b>.</> };
  return { title: 'The cloud database does not let this computer in', text: <>Your database is in the cloud (<b>MongoDB Atlas</b>) and answers only the internet addresses on its list. The address of this computer has probably changed. <a className="link" href={ATLAS_LIST} target="_blank" rel="noopener noreferrer">Open the list in Atlas</a>, click "Add IP Address", then "Add Current IP Address" and "Confirm". After about a minute this page comes back by itself. An office with two internet lines has two addresses: both must be on the list, Claude can find them for you.</> };
}
/** Shown when the database or the website program is off. */
function Off({ db, again }: { db?: Status; again: () => void }) {
  const h: Help = db ? dbHelp(db) : { title: 'The website program is not running', text: <>Double-click <b>OPEN-WEBSITE</b> in the YouT folder. This page comes back by itself.</> };
  return <main className="off"><Logo size={64} />{db ? <Database size={30} /> : <Unplug size={30} />}<h1>{h.title}</h1><p>{h.text}</p><Btn kind="sun" icon={<RotateCw size={17} />} onClick={again}>Try again</Btn><p className="small faint">Your videos and texts are safe. They are normal files in the folder YouT/videos.{h.why ? ` (${h.why})` : ''}</p></main>;
}
export function Shell() {
  const { narrow, toasts, drawer } = useApp(s => s.ui), track = useApp(s => !!s.player.track), send = useSend(), status = useStatusQuery(undefined, { pollingInterval: 20_000 }), { pathname } = useLocation(), [drag, setDrag] = useState(false), main = useRef<HTMLElement>(null), offline = !!status.error, noDb = !offline && status.data && !status.data.db;
  useEffect(() => { if (offline || noDb) { const t = setInterval(() => void status.refetch(), 2500); return () => clearInterval(t); } }, [offline, noDb]);      // eslint-disable-line
  useEffect(() => { document.title = status.data?.settings.name ?? 'Sutradhar'; if (status.data) document.documentElement.dataset.phone = status.data.phone ? 'yes' : 'no'; }, [status.data]); useEffect(() => { main.current?.scrollTo(0, 0); }, [pathname.split('/').slice(0, 4).join('/')]);      // eslint-disable-line
  useEffect(() => { const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (!document.querySelector('dialog[open]')) send(set({ palette: true })); } else if (e.key === '?' && !isTyping(e)) send(open({ name: 'keys' })); else if (e.key.toLowerCase() === 'h' && !isTyping(e) && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open], .menu, .look')) send(open({ name: 'help' })); }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key); }, [send]);
  useEffect(() => {      // files from Windows can be dropped on any page
    let deep = 0; const has = (e: DragEvent) => !!e.dataTransfer?.types.includes('Files') && !document.querySelector('dialog[open]'), enter = (e: DragEvent) => { if (has(e)) { deep++; setDrag(true); } }, leave = (e: DragEvent) => { if (has(e) && --deep <= 0) { deep = 0; setDrag(false); } }, over = (e: DragEvent) => { if (e.dataTransfer?.types.includes('Files')) e.preventDefault(); };
    const drop = (e: DragEvent) => { if (!e.dataTransfer?.files.length) return; e.preventDefault(); deep = 0; setDrag(false); if (document.querySelector('dialog[open]')) return; const id = `d${Date.now()}`; dropped.set(id, [...e.dataTransfer.files]); const [, page, c, s] = location.pathname.split('/'); send(open({ name: 'upload', files: id, ...(page === 'videos' && s ? { video: `${c}/${s}` } : {}) })); };
    window.addEventListener('dragenter', enter); window.addEventListener('dragleave', leave); window.addEventListener('dragover', over); window.addEventListener('drop', drop); return () => { window.removeEventListener('dragenter', enter); window.removeEventListener('dragleave', leave); window.removeEventListener('dragover', over); window.removeEventListener('drop', drop); };
  }, [send]);
  if (offline && !status.data) return <Off again={() => void status.refetch()} />; if (noDb) return <Off db={status.data} again={() => void status.refetch()} />;
  return <div className={cx('shell', narrow && 'narrow', track && 'has-dock')}><a className="skip" href="#main">To the content</a><Side />{drawer ? <button type="button" className="shade" aria-label="Close the menu" onClick={() => send(set({ drawer: false }))} /> : null}<Top />{offline ? <div className="lost" role="alert"><Unplug size={17} />The website program was closed. Double-click OPEN-WEBSITE in the YouT folder.</div> : null}<main id="main" ref={main} tabIndex={-1}><Outlet /></main><SoundDock /><Look /><Dialogs /><Palette /><Tour /><Messages list={toasts} />{drag ? <div className="drop-all"><div><FileUp size={40} /><b>Let go to add the files</b></div></div> : null}</div>;
}
export const NextLink = ({ to, children }: { to: string; children: ReactNode }) => <NavLink to={to} className="next-link">{children}<ArrowRight size={15} /></NavLink>;
export { colorOf, took, videoUrl };

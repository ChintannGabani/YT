// The small pictures in "Explain this page". They are made of the real buttons, fields and beads of the website, so they always look like the page.
import type { ReactNode } from 'react';
import { AlignLeft, AppWindow, Archive, ArchiveRestore, ArrowRight, AudioLines, BookMarked, BookOpen, Bot, Boxes, CalendarDays, Camera, Captions, ChartColumn, ChartLine, Check, ChevronsLeftRight, ChevronsUpDown, CircleCheck, CircleHelp, CircleStop, Clapperboard, ClipboardCheck, Columns3, Copy, Download, Drama, Ellipsis, ExternalLink, Eye, FilePlus, FileText, FileUp, Folder, FolderOpen, FolderPlus, FolderTree, Gauge, GraduationCap, Hand, HardDrive, Headphones, HeartPulse, History, House, Image, ImageUp, Images, Keyboard, Layers, LayoutGrid, Lightbulb, Link2, ListChecks, ListFilter, ListVideo, MessageCircle, MessageCircleQuestion, MessageSquarePlus, Mic, Milestone, Monitor, MonitorPlay, Moon, MousePointer2, MousePointerClick, Music, Palette, PenLine, Pencil, PencilLine, Play, Plus, Power, RefreshCw, Repeat2, RotateCcw, Route, Ruler, Save, Search, Server, Settings, Smartphone, Sparkles, SpellCheck, SquareCheck, Star, StickyNote, Sun, Table, ThumbsDown, ThumbsUp, Timer, Trash2, TrendingDown, TriangleAlert, Trophy, Tv, Type, Undo2, Upload, Users, Wrench, Zap, ZoomIn, type LucideIcon } from 'lucide-react';
import { STAGES, STAGE_NAME } from '../../../shared/types.ts';
import { cx } from '../app/lib.ts';
import { Track } from '../pages/Loom.tsx';
import { Btn, Ring, Segment, Stars } from '../ui/parts.tsx';
import type { IconName, Pic } from './words.ts';

const ICONS: Record<IconName, LucideIcon> = { AlignLeft, AppWindow, Archive, ArchiveRestore, ArrowRight, AudioLines, BookMarked, BookOpen, Bot, Boxes, CalendarDays, Camera, Captions, ChartColumn, ChartLine, Check, ChevronsLeftRight, ChevronsUpDown, CircleCheck, CircleHelp, CircleStop, Clapperboard, ClipboardCheck, Columns3, Copy, Download, Drama, Ellipsis, ExternalLink, Eye, FilePlus, FileText, FileUp, Folder, FolderOpen, FolderPlus, FolderTree, Gauge, GraduationCap, Hand, HardDrive, Headphones, HeartPulse, History, House, Image, ImageUp, Images, Keyboard, Layers, LayoutGrid, Lightbulb, Link2, ListChecks, ListFilter, ListVideo, MessageCircle, MessageCircleQuestion, MessageSquarePlus, Mic, Milestone, Monitor, MonitorPlay, Moon, MousePointerClick, Music, Palette, PenLine, Pencil, PencilLine, Play, Plus, Power, RefreshCw, Repeat2, RotateCcw, Route, Ruler, Save, Search, Server, Settings, Smartphone, Sparkles, SpellCheck, SquareCheck, Star, StickyNote, Sun, Table, ThumbsDown, ThumbsUp, Timer, Trash2, TrendingDown, TriangleAlert, Trophy, Tv, Type, Undo2, Upload, Users, Wrench, Zap, ZoomIn };
export const Icon = ({ n, size = 18 }: { n: IconName; size?: number }) => { const I = ICONS[n]; return <I size={size} strokeWidth={2} />; };
const none = () => {}, Tag = ({ t, tone }: { t: string; tone?: string }) => <span className={cx('chip', tone)}>{t}</span>, Pointer = () => <MousePointer2 className="ex-hand" size={19} />;

/** A small room in the look of the films: carpet, two walls, a warm window, an empty chair. */
function Room({ near, dark }: { near?: boolean; dark?: boolean }) {
  return <svg className="ex-room" viewBox={near ? '56 20 54 30' : '0 0 160 90'} preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="#0b1426" /><path d="M22 54V21L80-8v33z" fill="#37547f" /><path d="M80 25V-8l58 29v33z" fill="#2a4470" /><path d="M80 25l58 29-58 29-58-29z" fill="#8d3a2c" /><path d="M80 33l42 21-42 21-42-21z" fill="none" stroke="#e7b45a" strokeWidth="1.500" /><path d="M99 14l20 10v15L99 29z" fill="#ffd98a" /><path d="M109 19v15M99 21.500l20 10" stroke="#2a4470" strokeWidth="1.400" /><path d="M34 40l16-8v13l-16 8z" fill="#5b3a24" />{dark ? null : <ellipse cx="80" cy="56" rx="27" ry="13" fill="#ffd98a" opacity=".34" />}
    <path d="M71 46l10-5 11 5.500-10 5z" fill="#ea6a53" /><path d="M71 46l11 5.500v9L71 55z" fill="#c43f2e" /><path d="M82 51.500l10-5v9l-10 5z" fill="#93291d" /><path d="M81 41l11 5.500V30l-11-5.500z" fill="#d44c39" />{dark ? <><rect width="160" height="90" fill="#050a16" opacity=".68" /><path d="M99 14l20 10v15L99 29z" fill="#ffd98a" /></> : null}</svg>;
}
/** The plan of a house with a red trail. */
const Plan = () => <svg className="ex-room" viewBox="0 0 160 90" preserveAspectRatio="xMidYMid slice"><rect width="160" height="90" fill="#ead9b4" /><path d="M20 14h120v62H20zM76 14v30M20 48h34M104 48h36M104 48v28" fill="none" stroke="#6b4a2b" strokeWidth="3" /><path d="M34 64c22 6 34-8 48-14s26-4 42-18" fill="none" stroke="#c43f2e" strokeWidth="3" strokeDasharray="2 6" strokeLinecap="round" /><circle cx="125" cy="31" r="5.500" fill="#c43f2e" /></svg>;
const Bars = ({ n = 26 }: { n?: number }) => <svg className="ex-bars" viewBox={`0 0 ${n * 5} 30`} aria-hidden="true">{Array.from({ length: n }, (_, i) => { const h = 4 + Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.31)) * 25; return <rect key={i} x={i * 5} y={(30 - h) / 2} width="3" height={h} rx="1.500" className={i < n * 0.4 ? 'on' : undefined} />; })}</svg>;
const Row = ({ icon, time, title, sub, right }: { icon?: IconName; time?: string; title: string; sub?: string; right?: ReactNode }) => <span className="ex-row">{time ? <span className="chip sun num"><Play size={11} fill="currentColor" />{time}</span> : icon ? <i><Icon n={icon} size={16} /></i> : null}<span className="grow"><b className="cut2" lang="hi">{title}</b>{sub ? <small className="cut" lang="hi">{sub}</small> : null}</span>{right}</span>;

const DRAW: Record<Extract<Pic, { draw: string }>['draw'], ReactNode> = {
  play: <span className="ex-film"><Room /><i className="ex-go"><Play size={16} fill="currentColor" /></i><em lang="hi">और कुर्सी… ख़ाली।</em><u /></span>,
  shots: <span className="ex-shots"><Room /><Room near /><Plan /><Room dark /></span>,
  week: <span className="ex-week">{['Mo', 'Tu', 'We', 'Th', 'Fr'].map((d, i) => <span key={d} className={cx(i === 3 && 'to')}><small>{d}</small>{i === 3 ? <b><Pointer /></b> : null}</span>)}</span>,
  day: <span className="ex-day"><b className="num">15</b><i><Plus size={15} /></i><Pointer /></span>,
  board: <span className="ex-board">{['Story', 'Film', 'Ready'].map((n, i) => <span key={n} className={cx(i === 1 && 'to')}><small>{n}</small>{i === 0 ? <i className="gone" /> : null}{i === 1 ? <i className="now"><Pointer /></i> : <i />}</span>)}</span>,
  leave: <svg className="ex-curve" viewBox="0 0 200 66"><path d="M4 62H196" className="base" /><path d="M6 8C22 26 34 30 52 32S88 34 98 36S112 50 128 53S170 56 194 57" /><circle cx="110" cy="42.500" r="6" /></svg>,
  grow: <svg className="ex-curve up" viewBox="0 0 200 66"><path d="M4 62H196" className="base" /><path d="M6 56C36 54 50 48 74 42S116 38 136 24S174 14 194 8" /><circle cx="194" cy="8" r="5" /></svg>,
  phone: <span className="ex-phone"><Room near /><span><b>Is it good?</b><i>Yes</i></span></span>,
  channels: <span className="ex-marks">{([['red', 'M', 'Mystery'], ['aqua', 'F', 'Facts'], ['violet', 'K', 'Kids']] as const).map(([c, l, n], i) => <span key={c} className={cx(`c-${c}`, !i && 'on')}><i>{l}</i>{n}</span>)}</span>,
  colours: <span className="ex-dots">{['red', 'blue', 'aqua', 'yellow', 'violet', 'green', 'magenta', 'orange'].map((c, i) => <i key={c} className={cx(`c-${c}`, i === 2 && 'on')} />)}</span>,
  theme: <span className="ex-theme"><span><Sun size={17} />Light</span><span><Moon size={17} />Dark</span></span>,
  people: <span className="ex-people">{([['माँ', '#d44c39', '#f1b99a'], ['दादी', '#efe6d2', '#d9a07c'], ['पुलिस', '#a8884d', '#c98d63']] as const).map(([n, cloth, skin]) => <span key={n}><svg viewBox="0 0 40 40"><circle cx="20" cy="14" r="8" fill={skin} /><path d="M12 13a8 8 0 0 1 16 0c-3-4-13-4-16 0z" fill="#2b2018" /><path d="M5 40c0-12 7-17 15-17s15 5 15 17z" fill={cloth} /></svg><small lang="hi">{n}</small></span>)}</span>,
  logo: <span className="ex-logo"><i>M</i><b><ImageUp size={15} /></b><Pointer /></span>,
  drop: <span className="ex-drop"><FileUp size={20} />Drop files here<Pointer /></span>,
};
function Inside({ p }: { p: Pic }) {
  if ('draw' in p) return DRAW[p.draw];
  if ('field' in p) return <span className="ex-field">{p.icon ? <Icon n={p.icon} size={16} /> : null}<span className="grow cut" lang="hi">{p.field}</span>{p.b ? <Btn kind="sun s">{p.b}</Btn> : null}</span>;
  if ('row' in p) return <Row icon={p.icon} time={p.time} title={p.row} sub={p.sub} right={p.tag ? <Tag t={p.tag[0]} tone={p.tag[1]} /> : p.b ? <Btn kind="sun s">{p.b}</Btn> : null} />;
  if ('b' in p) return <span className="ex-btns">{p.b.map(([t, i, kind]) => <Btn key={t} kind={cx('s', kind)} icon={i ? <Icon n={i} size={15} /> : undefined}>{t}</Btn>)}</span>;
  if ('seg' in p) return <Segment label="" value={p.seg[p.on ?? 0]} onChange={none} items={p.seg.map(n => ({ id: n, name: n }))} />;
  if ('chips' in p) return <span className="ex-chips">{p.chips.map(([t, tone], i) => <span key={t} className="row gap6">{p.to && i ? <ArrowRight size={16} className="faint" /> : null}<Tag t={t} tone={tone} /></span>)}</span>;
  if ('keys' in p) return <span className="ex-keys">{p.keys.map(([k, t]) => <span key={k}>{k.split(' ').map(x => <kbd key={x}>{x}</kbd>)}{t}</span>)}</span>;
  if ('stars' in p) return <span className="ex-stars"><Stars n={p.stars} onChange={none} /></span>;
  if ('beads' in p) return <span className="ex-beads"><Track at={p.beads} from={1} color="c-red" label="" onMove={none} /><span>{STAGES.map((s, i) => <small key={s} className={cx(i === p.beads && 'on')}>{STAGE_NAME[s]}</small>)}</span></span>;
  if ('rows' in p) return <span className="ex-rows">{p.rows.map(([i, t, tag, tone]) => <Row key={t} icon={i} title={t} right={tag ? <Tag t={tag} tone={tone} /> : null} />)}</span>;
  if ('ring' in p) return <span className="ex-ring"><Ring part={p.ring / 100} size={56}><b className="num">{p.ring}</b></Ring>{p.text}</span>;
  if ('bar' in p) return <span className="ex-load"><span className="row"><b className="grow">{p.text}</b><b className="num">{p.bar}%</b></span><span className="bar"><i style={{ width: `${p.bar}%` }} /></span></span>;
  if ('ticks' in p) return <span className="ex-ticks">{p.ticks.map(([t, done]) => <span key={t} className="check"><input type="checkbox" checked={done} readOnly /><span lang="hi">{t}</span></span>)}</span>;
  if ('pick' in p) return <span className="ex-picks">{p.pick.map((t, i) => <span key={t} className={cx(!i && 'on')} lang="hi"><i />{t}</span>)}</span>;
  if ('say' in p) return <span className="ex-say"><span>{p.say}</span><span><Bot size={15} />{p.then}</span></span>;
  if ('wave' in p) return <span className="ex-wave"><i className="ex-go"><Play size={14} fill="currentColor" /></i><Bars /><small className="num">{p.wave}</small></span>;
  const cut = p.off ? p.line.split(p.off) : [p.line]; return <span className="ex-line" lang="hi">{p.time ? <span className="chip sun num"><Play size={11} fill="currentColor" />{p.time}</span> : p.who ? <small>{p.who}</small> : null}<b>{cut[0]}{p.off ? <><mark>{p.off}</mark>{cut[1]}</> : null}</b></span>;
}
/** Only to look at: nobody can click it or reach it with the keyboard. */
export const Picture = ({ p }: { p: Pic }) => <div className="ex-pic" aria-hidden="true" inert><Inside p={p} /></div>;

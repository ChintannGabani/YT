// The big preview: videos, sounds, pictures, texts and PDFs, all in one window. Arrow keys go to the next file.
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Ellipsis, ExternalLink, Info, Maximize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Link } from 'react-router';
import type { FileInfo } from '../../../shared/types.ts';
import { useTextQuery, useVideosQuery } from '../app/api.ts';
import { bytes, clock, cx, dateWords, isTyping, mediaUrl, pictureUrl, videoUrl } from '../app/lib.ts';
import { hide, step, useApp, useSend } from '../app/store.ts';
import { IconBtn, KIND_ICON, useChannel } from '../ui/parts.tsx';
import { Markdown } from '../ui/markdown.tsx';
import { useMenu } from '../ui/menu.tsx';
import { fileItems } from './files.tsx';
import { VideoPlayer } from './VideoPlayer.tsx';
import { Wave } from './Wave.tsx';
import { playFile, sound, useCurve, useSoundTime } from './audio.ts';

function Picture({ file }: { file: FileInfo }) {
  const [z, setZ] = useState(1), [p, setP] = useState({ x: 0, y: 0 }), from = useRef<{ x: number; y: number } | null>(null); useEffect(() => { setZ(1); setP({ x: 0, y: 0 }); }, [file._id]);
  const zoom = (k: number) => setZ(v => { const n = Math.max(1, Math.min(8, v * k)); if (n === 1) setP({ x: 0, y: 0 }); return n; });
  return <div className={cx('look-picture', z > 1 && 'big')} onWheel={e => zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18)} onDoubleClick={() => { setZ(z > 1 ? 1 : 2.5); setP({ x: 0, y: 0 }); }} onPointerDown={e => { if (z > 1) { e.currentTarget.setPointerCapture(e.pointerId); from.current = { x: e.clientX - p.x, y: e.clientY - p.y }; } }} onPointerMove={e => { if (from.current) setP({ x: e.clientX - from.current.x, y: e.clientY - from.current.y }); }} onPointerUp={() => { from.current = null; }}>
    <img src={mediaUrl(file.place, file.path, file.mtime)} alt={file.name} draggable={false} style={{ transform: `translate(${p.x}px, ${p.y}px) scale(${z})`, backgroundImage: `url("${pictureUrl(file.place, file.path, 640, null, file.mtime)}")` }} />
    <div className="zoom"><IconBtn label="Smaller" onClick={() => zoom(1 / 1.4)}><ZoomOut size={18} /></IconBtn><button type="button" className="num" title="Whole picture" onClick={() => { setZ(1); setP({ x: 0, y: 0 }); }}>{Math.round(z * 100)}%</button><IconBtn label="Bigger" onClick={() => zoom(1.4)}><ZoomIn size={18} /></IconBtn></div></div>;
}
function Sound({ file }: { file: FileInfo }) {
  const c = useChannel(file.channel), me = useApp(s => s.player.track?.path === file.path && s.player.track.place === file.place), curve = useCurve(file.place, file.path, file.mtime), { t, d } = useSoundTime(), color = c?.color ?? 'none';
  useEffect(() => { if (!me) playFile(file, 'Preview', file.video ? videoUrl(file.video) : '', color); }, [file._id]);      // eslint-disable-line
  return <div className={cx('look-sound', `c-${color}`)}><h2>{file.name}</h2><Wave curve={curve} part={me && d ? t / d : 0} onSeek={p => { if (me) sound.currentTime = p * d; else playFile(file, 'Preview', '', color); }} height={150} label="Position in the sound" /><p className="num">{clock(me ? t : 0, true)} <span className="faint">/ {clock(file.media?.duration)}</span></p></div>;
}
function Words({ file }: { file: FileInfo }) {
  const { data, error, isFetching } = useTextQuery({ place: file.place, path: file.path }, { refetchOnMountOrArgChange: true }), md = /^(md)$/.test(file.ext);
  return <div className="look-words">{error ? <p>{(error as { text: string }).text}</p> : !data || (isFetching && data.path !== file.path) ? <div className="bone" style={{ height: 300 }} /> : md ? <article className="prose"><Markdown text={data.text} /></article> : <pre>{data.text}</pre>}</div>;
}
export function Look() {
  const { list, at } = useApp(s => s.look), send = useSend(), f = list[at] as FileInfo | undefined, box = useRef<HTMLDivElement>(null), [facts, setFacts] = useState(false), c = useChannel(f?.channel), { data: videos } = useVideosQuery(undefined, { skip: !f }), video = videos?.find(v => v._id === f?.video);
  const menu = useMenu(() => (f ? fileItems(f, list, { look: true }) : []), 'What to do with this file');
  useEffect(() => {
    if (!f) return; const before = document.activeElement as HTMLElement | null; box.current?.focus(); const key = (e: KeyboardEvent) => { if (document.querySelector('dialog[open], .menu') || isTyping(e)) return; if (e.key === 'Escape' && !document.fullscreenElement) { e.preventDefault(); send(hide()); } else if (e.key === 'ArrowRight' && !(e.target as HTMLElement).matches('[role=slider],input')) send(step(1)); else if (e.key === 'ArrowLeft' && !(e.target as HTMLElement).matches('[role=slider],input')) send(step(-1)); };
    window.addEventListener('keydown', key); document.body.style.overflow = 'hidden'; return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.(); };
  }, [!!f]);      // eslint-disable-line
  if (!f) return null; const I = KIND_ICON[f.kind];
  const rows: [string, string][] = [['Kind', f.role || f.kind], ['Size', bytes(f.size)], ...(f.media?.duration && f.kind !== 'image' ? [['Length', clock(f.media.duration, true)] as [string, string]] : []), ...(f.media?.width ? [['Picture', `${f.media.width} × ${f.media.height}${f.kind === 'video' && f.media.fps ? `, ${f.media.fps} per second` : ''}`] as [string, string]] : []), ['Changed', `${dateWords(f.mtime, true)}, ${new Date(f.mtime).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`], ['Folder', f.dir || 'main folder']];
  return <div ref={box} className="look" role="dialog" aria-modal="true" aria-label={f.name} tabIndex={-1}>
    <header><I size={19} /><div className="grow"><b className="cut">{f.name}</b><span className="tiny cut">{video ? <Link to={videoUrl(video._id)} onClick={() => send(hide())}>{video.title} <ExternalLink size={12} /></Link> : c?.name ?? f.dir}</span></div>{list.length > 1 ? <span className="tiny num">{at + 1} of {list.length}</span> : null}{f.kind === 'pdf' ? <a className="icon-btn" href={mediaUrl(f.place, f.path, f.mtime)} target="_blank" rel="noreferrer" title="Open in its own tab" aria-label="Open in its own tab"><Maximize2 size={18} /></a> : null}<IconBtn label="Facts about this file" className={facts ? 'on' : ''} onClick={() => setFacts(!facts)}><Info size={19} /></IconBtn><IconBtn label="What to do with this file" {...menu.button}><Ellipsis size={20} /></IconBtn>{menu.menu}<IconBtn label="Close (Esc)" onClick={() => send(hide())}><X size={22} /></IconBtn></header>
    <div className="look-main">{list.length > 1 ? <IconBtn label="File before (left arrow)" className="go left" onClick={() => send(step(-1))}><ChevronLeft size={28} /></IconBtn> : null}
      <div className="look-stage" onClick={e => { if (e.target === e.currentTarget) send(hide()); }}>{f.kind === 'video' ? <VideoPlayer key={f._id} file={f} auto /> : f.kind === 'image' ? <Picture file={f} /> : f.kind === 'audio' ? <Sound key={f._id} file={f} /> : f.kind === 'text' ? <Words file={f} /> : f.kind === 'pdf' ? <iframe title={f.name} src={mediaUrl(f.place, f.path, f.mtime)} /> : <p>There is no preview for this kind of file.</p>}</div>
      {list.length > 1 ? <IconBtn label="Next file (right arrow)" className="go right" onClick={() => send(step(1))}><ChevronRight size={28} /></IconBtn> : null}
      {facts ? <aside className="facts"><h3>About this file</h3><dl>{rows.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></aside> : null}</div>
  </div>;
}

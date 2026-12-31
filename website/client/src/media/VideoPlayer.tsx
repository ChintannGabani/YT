// The video player: jump on the thread, small pictures while you move, notes as knots, single pictures, speed, full screen.
import { useCallback, useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import { Gauge, Maximize, MessageSquarePlus, Minimize, Pause, PictureInPicture2, Play, Repeat, RotateCcw, RotateCw, StepBack, StepForward, Volume2, VolumeX } from 'lucide-react';
import type { FileInfo } from '../../../shared/types.ts';
import { clock, cx, isTyping, mediaUrl, pictureUrl, stripUrl } from '../app/lib.ts';
import { tune, useApp, useSend } from '../app/store.ts';
import { useMenu } from '../ui/menu.tsx';
import { claim } from './audio.ts';

export interface PlayerHandle { seek: (t: number, play?: boolean) => void; pause: () => void; time: () => number; playing: () => boolean }
interface Props { file: FileInfo; ref?: Ref<PlayerHandle>; poster?: string; marks?: { at: number; text: string; done?: boolean }[]; shots?: { id: string; start: number; dur: number }[]; onTime?: (t: number) => void; onNote?: (t: number) => void; keys?: boolean; start?: number; auto?: boolean; loop?: boolean }
interface Strip { count: number; every: number; cols: number; rows: number; width: number; height: number }

export function VideoPlayer({ file, ref, poster, marks, shots, onTime, onNote, keys = true, start, auto }: Props) {
  const box = useRef<HTMLDivElement>(null), v = useRef<HTMLVideoElement>(null), line = useRef<HTMLDivElement>(null), send = useSend(), { volume, muted, speed } = useApp(s => s.player);
  const [t, setT] = useState(0), [d, setD] = useState(file.media?.duration ?? 0), [on, setOn] = useState(false), [full, setFull] = useState(false), [idle, setIdle] = useState(false), [hover, setHover] = useState<{ x: number; t: number } | null>(null), [strip, setStrip] = useState<Strip | null>(null), [loop, setLoop] = useState(false), [error, setError] = useState(false), [fresh, setFresh] = useState(true);
  const src = mediaUrl(file.place, file.path, file.mtime), short = file.media ? file.media.height > file.media.width : false, fps = file.media?.fps || 25, asked = useRef('');
  const seek = useCallback((x: number, go?: boolean) => { const e = v.current; if (!e) return; const end = Number.isFinite(e.duration) ? e.duration : d; e.currentTime = Math.max(0, Math.min(end ? end - 0.02 : x, x)); setT(e.currentTime); if (go) void e.play().catch(() => {}); }, [d]);
  const toggle = useCallback(() => { const e = v.current; if (!e) return; if (e.paused) void e.play().catch(() => {}); else e.pause(); }, []);
  const stepFrame = useCallback((n: number) => { const e = v.current; if (!e) return; e.pause(); seek(e.currentTime + n / fps); }, [fps, seek]);
  useImperativeHandle(ref, () => ({ seek, pause: () => v.current?.pause(), time: () => v.current?.currentTime ?? 0, playing: () => !!v.current && !v.current.paused }), [seek]);
  useEffect(() => { setT(0); setOn(false); setError(false); setStrip(null); setFresh(true); setD(file.media?.duration ?? 0); }, [src]);
  useEffect(() => { const e = v.current; if (!e) return; e.volume = volume; e.muted = muted; e.playbackRate = speed; }, [volume, muted, speed, src]);
  // smooth time while playing, not only four times in a second
  useEffect(() => { if (!on) return; let id = 0; const tick = () => { if (v.current) setT(v.current.currentTime); id = requestAnimationFrame(tick); }; id = requestAnimationFrame(tick); return () => cancelAnimationFrame(id); }, [on]);
  useEffect(() => { onTime?.(t); }, [t, onTime]);
  useEffect(() => { if (file.media?.duration) setD(x => x || file.media!.duration); }, [file.media?.duration]);
  const loadStrip = () => { if (asked.current === src) return; asked.current = src; void fetch(stripUrl(file.place, file.path, file.mtime, true)).then(r => (r.ok ? r.json() : null)).then((s: Strip | null) => { if (asked.current === src) setStrip(s); }).catch(() => {}); };
  const goFull = useCallback(() => { if (document.fullscreenElement) void document.exitFullscreen(); else void box.current?.requestFullscreen().catch(() => {}); }, []);
  useEffect(() => { const f = () => setFull(document.fullscreenElement === box.current); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => {
    if (!keys) return; const key = (e: KeyboardEvent) => {
      if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open], .menu') || (document.querySelector('.look') && !box.current?.closest('.look'))) return; const c = v.current; if (!c) return; const k = e.key.toLowerCase(), onButton = (e.target as HTMLElement).closest?.('button,a,[role=slider],input'); let did = true;
      if (k === 'k' || (k === ' ' && !onButton)) toggle(); else if (k === 'j' || (k === 'arrowleft' && !box.current?.closest('.look') && !onButton)) seek(c.currentTime - 5); else if (k === 'l' || (k === 'arrowright' && !box.current?.closest('.look') && !onButton)) seek(c.currentTime + 5); else if (k === ',') stepFrame(-1); else if (k === '.') stepFrame(1); else if (k === 'm') send(tune({ muted: !c.muted })); else if (k === 'f') goFull(); else if (k === 'n' && onNote) { c.pause(); onNote(c.currentTime); } else did = false; if (did) e.preventDefault();
    }; window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [keys, toggle, seek, stepFrame, goFull, onNote, send]);
  const quiet = useRef(0), wake = () => { setIdle(false); clearTimeout(quiet.current); quiet.current = window.setTimeout(() => setIdle(true), 2200); }; useEffect(() => () => clearTimeout(quiet.current), []);
  const posOf = (e: { clientX: number }) => { const b = line.current!.getBoundingClientRect(), p = Math.max(0, Math.min(1, (e.clientX - b.left) / b.width)); return { x: p * b.width, t: p * d, w: b.width }; };
  const speeds = useMenu(() => [0.5, 0.75, 1, 1.25, 1.5, 2].map(x => ({ name: x === 1 ? 'Normal speed' : `${x} times`, on: x === speed, do: () => send(tune({ speed: x })) })), 'Speed');
  const n = strip && hover ? Math.min(strip.count - 1, Math.floor(hover.t / strip.every)) : 0, shot = hover && shots?.find(s => hover.t >= s.start && hover.t < s.start + s.dur), wide = line.current?.clientWidth ?? 0, half = (strip?.width ?? 60) / 2;
  return <div ref={box} className={cx('player', short && 'tall', on && idle && 'quiet', full && 'full')} onPointerMove={wake} onPointerLeave={() => setIdle(true)}>
    <div className="screen">{poster ? <img className="screen-back" src={poster} alt="" aria-hidden="true" /> : null}
      <video ref={v} key={src} src={src} poster={poster ?? pictureUrl(file.place, file.path, 1280, Math.round((file.media?.duration ?? 3) * 0.35 * 10) / 10, file.mtime)} preload="metadata" playsInline loop={loop} autoPlay={auto} onClick={toggle} onDoubleClick={goFull}
        onLoadedMetadata={e => { const el = e.currentTarget; setD(el.duration); el.volume = volume; el.muted = muted; el.playbackRate = speed; if (start) seek(start); }} onPlay={e => { claim(e.currentTarget); setOn(true); setFresh(false); wake(); }} onPause={() => { setOn(false); setIdle(false); }} onEnded={() => setOn(false)} onTimeUpdate={e => { if (!on) setT(e.currentTarget.currentTime); }} onSeeking={() => setFresh(false)} onError={() => setError(true)} />
      {error ? <div className="screen-word">This video cannot be shown here. The browser does not know its format ({file.media?.codec || file.ext}). You can open it with another player on your computer.</div> : !on ? <button type="button" className="big-play" aria-label="Play" onClick={toggle}><Play size={34} fill="currentColor" /></button> : null}
      {fresh && d ? <span className="screen-time num">{clock(d)}</span> : null}</div>
    <div className="controls">
      <div ref={line} className="thread" role="slider" tabIndex={0} aria-label="Position in the video" aria-valuemin={0} aria-valuemax={Math.round(d)} aria-valuenow={Math.round(t)} aria-valuetext={`${clock(t)} of ${clock(d)}`} onPointerEnter={loadStrip}
        onPointerDown={e => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); seek(posOf(e).t); }} onPointerMove={e => { const p = posOf(e); setHover(p); if (e.buttons & 1) seek(p.t); }} onPointerLeave={() => setHover(null)} onKeyDown={e => { const k = { ArrowLeft: -5, ArrowRight: 5, PageDown: -30, PageUp: 30 }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); seek(t + k); } }}>
        <span className="thread-back">{shots?.length ? shots.map(s => <i key={s.id} style={{ left: `${(s.start / d) * 100}%` }} />) : null}</span><span className="thread-on" style={{ width: `${d ? (t / d) * 100 : 0}%` }} /><span className="thread-bead" style={{ left: `${d ? (t / d) * 100 : 0}%` }} />
        {marks?.map((m, i) => <button key={i} type="button" className={cx('knot', m.done && 'done')} style={{ left: `${(m.at / d) * 100}%` }} title={`${clock(m.at)}  ${m.text}`} aria-label={`Note at ${clock(m.at)}: ${m.text}`} onPointerDown={e => e.stopPropagation()} onClick={e => { e.stopPropagation(); seek(m.at); }} />)}
        {hover && d ? <span className="peek" style={{ left: Math.max(half + 4, Math.min(wide - half - 4, hover.x)) }}>{strip ? <i style={{ width: strip.width, height: strip.height, backgroundImage: `url("${stripUrl(file.place, file.path, file.mtime)}")`, backgroundPosition: `-${(n % strip.cols) * strip.width}px -${Math.floor(n / strip.cols) * strip.height}px` }} /> : null}<b className="num">{clock(hover.t)}{shot ? <em> {shot.id}</em> : null}</b></span> : null}
      </div>
      <div className="buttons">
        <button type="button" className="play-dot" aria-label={on ? 'Pause' : 'Play'} title={on ? 'Pause (Space)' : 'Play (Space)'} onClick={toggle}>{on ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}</button>
        <Tool label="5 seconds back (left arrow)" onClick={() => seek(t - 5)}><RotateCcw size={18} /></Tool><Tool label="5 seconds on (right arrow)" onClick={() => seek(t + 5)}><RotateCw size={18} /></Tool>
        <span className="now num">{clock(t, !on)} <span>/ {clock(d)}</span></span><Tool label="One picture back (,)" className="extra" onClick={() => stepFrame(-1)}><StepBack size={18} /></Tool><Tool label="One picture on (.)" className="extra" onClick={() => stepFrame(1)}><StepForward size={18} /></Tool>
        <span className="grow" />{onNote ? <button type="button" className="note-btn" title="Write a note at this second (N)" onClick={() => { v.current?.pause(); onNote(v.current?.currentTime ?? 0); }}><MessageSquarePlus size={17} /><span>Note</span></button> : null}
        <button type="button" className="tool text" title="Speed" aria-label={`Speed: ${speed}`} {...speeds.button}><Gauge size={16} />{speed}×</button>{speeds.menu}<Tool label={loop ? 'Stop repeating' : 'Repeat'} className={cx('extra', loop && 'on')} onClick={() => setLoop(!loop)}><Repeat size={17} /></Tool>
        <Tool label={muted ? 'Sound on (M)' : 'Sound off (M)'} onClick={() => send(tune({ muted: !muted }))}>{muted || !volume ? <VolumeX size={19} /> : <Volume2 size={19} />}</Tool><input className="slide" type="range" min={0} max={1} step={0.02} value={muted ? 0 : volume} aria-label="Volume" onChange={e => send(tune({ volume: Number(e.target.value), muted: false }))} />
        {document.pictureInPictureEnabled ? <Tool label="Small window that stays on top" className="extra" onClick={() => { if (document.pictureInPictureElement) void document.exitPictureInPicture(); else void v.current?.requestPictureInPicture().catch(() => {}); }}><PictureInPicture2 size={18} /></Tool> : null}<Tool label={full ? 'Small again (F)' : 'Full screen (F)'} onClick={goFull}>{full ? <Minimize size={18} /> : <Maximize size={18} />}</Tool>
      </div>
    </div>
  </div>;
}
const Tool = ({ label, className, children, onClick }: { label: string; className?: string; children: React.ReactNode; onClick: () => void }) => <button type="button" className={cx('tool', className)} aria-label={label} title={label} onClick={onClick}>{children}</button>;

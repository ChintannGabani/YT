// The curve of a sound. Click or drag in it to jump.
import { useEffect, useRef, useState } from 'react';
import { ExternalLink, Gauge, Pause, Play, Repeat, Volume2, VolumeX, X } from 'lucide-react';
import { Link } from 'react-router';
import type { Color, FileInfo } from '../../../shared/types.ts';
import { clock, cx } from '../app/lib.ts';
import { stop, tune, useApp, useSend } from '../app/store.ts';
import { IconBtn } from '../ui/parts.tsx';
import { useMenu } from '../ui/menu.tsx';
import { playFile, sound, useCurve, useSoundTime } from './audio.ts';

function draw(c: HTMLCanvasElement, p: number[], color: string) {
  const w = c.clientWidth, h = c.clientHeight, k = devicePixelRatio || 1; if (!w || !h) return; c.width = w * k; c.height = h * k; const g = c.getContext('2d')!; g.scale(k, k); g.fillStyle = color; const step = 4, n = Math.floor(w / step);
  for (let i = 0; i < n; i++) { const a = Math.floor((i * p.length) / n), b = Math.max(a + 1, Math.floor(((i + 1) * p.length) / n)); let m = 0; for (let j = a; j < b; j++) m = Math.max(m, p[j] ?? 0); const y = Math.max(2, (m / 100) * h); g.beginPath(); g.roundRect(i * step, (h - y) / 2, 2.5, y, 1.25); g.fill(); }
}
export function Wave({ curve, part, onSeek, height = 40, label }: { curve: number[] | null; part: number; onSeek?: (p: number) => void; height?: number; label: string }) {
  const box = useRef<HTMLDivElement>(null), back = useRef<HTMLCanvasElement>(null), front = useRef<HTMLCanvasElement>(null), theme = useApp(s => s.ui.theme);
  useEffect(() => { if (!curve) return; const paint = () => { if (!box.current || !back.current || !front.current) return; const css = getComputedStyle(box.current); draw(back.current, curve, css.getPropertyValue('--line-2')); draw(front.current, curve, css.getPropertyValue('--c').trim() || css.getPropertyValue('--sun-deep')); }; paint(); const r = new ResizeObserver(paint); r.observe(box.current!); return () => r.disconnect(); }, [curve, theme]);
  const at = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); onSeek?.(Math.max(0, Math.min(1, (e.clientX - b.left) / b.width))); };
  return <div ref={box} className={cx('wave', !curve && 'bone', onSeek && 'can')} style={{ height }} role="slider" tabIndex={onSeek ? 0 : -1} aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); at(e); }} onPointerMove={e => { if (e.buttons & 1) at(e); }} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 0.02 : e.key === 'ArrowLeft' ? -0.02 : 0; if (d) { e.preventDefault(); onSeek?.(Math.max(0, Math.min(1, part + d))); } }}><canvas ref={back} /><canvas ref={front} className="on" style={{ clipPath: `inset(0 ${100 - part * 100}% 0 0)` }} /></div>;
}
/** One line in a list of sounds. */
export function SoundRow({ file, info, to = '', color = 'none', children }: { file: FileInfo; info?: string; to?: string; color?: Color | 'none'; children?: React.ReactNode }) {
  const me = useApp(s => s.player.track?.path === file.path && s.player.track.place === file.place), playing = useApp(s => s.player.playing) && me, { t, d } = useSoundTime(), curve = useCurve(file.place, file.path, file.mtime), length = file.media?.duration ?? 0;
  const seek = (p: number) => { if (!me) { playFile(file, info, to, color); const go = () => { sound.currentTime = p * (sound.duration || length); sound.removeEventListener('loadedmetadata', go); }; sound.addEventListener('loadedmetadata', go); } else sound.currentTime = p * (d || length); };
  return <div className={cx('sound-row', `c-${color}`, me && 'on')}><button type="button" className="play-dot" aria-label={playing ? `Pause ${file.name}` : `Play ${file.name}`} onClick={() => playFile(file, info, to, color)}>{playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}</button><div className="sound-name"><b className="cut">{file.name}</b><span className="tiny faint cut">{info}</span></div><Wave curve={curve} part={me && d ? t / d : 0} onSeek={seek} height={34} label={`Position in ${file.name}`} /><span className="tiny faint num">{me ? clock(t) : clock(length)}</span>{children}</div>;
}
/** The bar at the bottom while a sound plays. */
export function SoundDock() {
  const { track, playing, volume, muted, speed, loop } = useApp(s => s.player), send = useSend(), { t, d } = useSoundTime(), curve = useCurve(track?.place ?? 'videos', track?.path ?? '', track?.v ?? 0, !!track);
  const speeds = useMenu(() => [0.5, 0.75, 1, 1.25, 1.5, 2].map(x => ({ name: x === 1 ? 'Normal speed' : `${x} times`, on: x === speed, do: () => send(tune({ speed: x })) })), 'Speed'); if (!track) return null;
  return <aside className={cx('dock', `c-${track.color}`)} aria-label="Sound player"><button type="button" className="play-dot big" aria-label={playing ? 'Pause' : 'Play'} onClick={() => send(tune({ playing: !playing }))}>{playing ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}</button><div className="sound-name"><b className="cut">{track.name}</b><span className="tiny faint cut">{track.info}</span></div><span className="tiny num faint">{clock(t)}</span><Wave curve={curve} part={d ? t / d : 0} onSeek={p => { sound.currentTime = p * d; }} height={36} label="Position in the sound" /><span className="tiny num faint">{clock(d)}</span>
    <button type="button" className="chip" title="Speed" {...speeds.button}><Gauge size={14} />{speed}×</button>{speeds.menu}<IconBtn label={loop ? 'Stop repeating' : 'Repeat'} className={cx('s', loop && 'on')} onClick={() => send(tune({ loop: !loop }))}><Repeat size={17} /></IconBtn><IconBtn label={muted ? 'Sound on' : 'Sound off'} className="s" onClick={() => send(tune({ muted: !muted }))}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</IconBtn><input className="slide" type="range" min={0} max={1} step={0.02} value={muted ? 0 : volume} aria-label="Volume" onChange={e => send(tune({ volume: Number(e.target.value), muted: false }))} />{track.to ? <Link className="icon-btn s" to={track.to} aria-label="Go to the video" title="Go to the video"><ExternalLink size={17} /></Link> : null}<IconBtn label="Close the player" className="s" onClick={() => send(stop())}><X size={18} /></IconBtn></aside>;
}

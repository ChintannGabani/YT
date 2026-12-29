// The small parts that all pages are made of.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Copy, File as FileIcon, FileText, Film, Image, Loader, Music, BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router';
import type { Channel, FileInfo, Kind, Stage, Video } from '../../../shared/types.ts';
import { STAGES, STAGE_ABOUT, STAGE_NAME } from '../../../shared/types.ts';
import { useChannelsQuery } from '../app/api.ts';
import { copyText, cx, peekUrl, pictureUrl } from '../app/lib.ts';
import { useCurve } from '../media/audio.ts';
import { complain, say } from './ask.ts';

export const Logo = ({ size = 34 }: { size?: number }) => <img src="/logo.svg" width={size} height={size} alt="" />;
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode; busy?: boolean; kind?: string; to?: string };
/** A button; with "to" it opens a page. While it is busy it cannot be pressed twice. */
export function Btn({ icon, busy, kind = '', to, children, className, onClick, ...p }: BtnProps) {
  const go = useNavigate(); return <button type="button" {...p} className={cx('btn', kind, className)} disabled={p.disabled || busy} onClick={e => { onClick?.(e); if (to && !e.defaultPrevented) void go(to); }}>{busy ? <Loader size={17} className="spin" /> : icon}{children}</button>;
}
export const IconBtn = ({ label, children, className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) => <button type="button" aria-label={label} title={label} {...p} className={cx('icon-btn', className)}>{children}</button>;
export const Segment = <T extends string>({ value, onChange, items, label }: { value: T; onChange: (v: T) => void; items: { id: T; name: string; icon?: ReactNode; n?: number }[]; label: string }) => <div className="segment" role="group" aria-label={label}>{items.map(i => <button key={i.id} type="button" aria-pressed={i.id === value} onClick={() => onChange(i.id)}>{i.icon}{i.name}{i.n === undefined ? null : <small className="num">{i.n}</small>}</button>)}</div>;
export const Field = ({ label, help, children }: { label: string; help?: ReactNode; children: ReactNode }) => <label className="field"><span>{label}</span>{children}{help ? <small>{help}</small> : null}</label>;
export const Switch = ({ on, onChange, children }: { on: boolean; onChange: (v: boolean) => void; children: ReactNode }) => <label className="switch"><input type="checkbox" role="switch" checked={on} onChange={e => onChange(e.target.checked)} />{children}</label>;
export const Bone = ({ h, w }: { h: number; w?: number | string }) => <div className="bone" style={{ height: h, width: w }} aria-hidden="true" />;
export const Bones = ({ n = 4, h = 64 }: { n?: number; h?: number }) => <div className="stack" aria-label="Loading">{Array.from({ length: n }, (_, i) => <Bone key={i} h={h} />)}</div>;

export function CopyBtn({ text, label = 'Copy', what, kind = 's', disabled }: { text: string; label?: string; what: string; kind?: string; disabled?: boolean }) {
  const [ok, setOk] = useState(false), t = useRef(0); useEffect(() => () => clearTimeout(t.current), []);
  return <Btn kind={kind} disabled={disabled || !text} icon={ok ? <Check size={16} /> : <Copy size={16} />} onClick={async () => { if (await copyText(text)) { setOk(true); say(`${what} copied`); clearTimeout(t.current); t.current = window.setTimeout(() => setOk(false), 1600); } else complain(new Error('The browser did not allow copying.')); }}>{ok ? 'Copied' : label}</Btn>;
}
/** A text in which the names of buttons stand in “these marks”: they become bold, like small labels. */
export const Named = ({ children }: { children: string }) => <>{children.split(/[“”]/).map((t, i) => (i % 2 ? <b key={i} className="named">{t}</b> : t))}</>;
/** Three loose threads and a needle: shown where nothing is yet. */
export const Empty = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => <div className="empty"><svg className="art" width="150" height="64" viewBox="0 0 150 64" fill="none" strokeLinecap="round" strokeWidth="3" aria-hidden="true"><path d="M4 18c22-16 34 24 58 10s30-20 46 4" stroke="var(--sun)" /><path d="M4 34c26 14 36-22 60-6s28 14 44 4" stroke="var(--red)" /><path d="M4 50c20-14 40 12 62-2s26-22 42-16" stroke="var(--aqua)" /><circle cx="116" cy="32" r="7" stroke="var(--ink-3)" /><path d="M123 32h22" stroke="var(--ink-3)" strokeDasharray="1 7" /></svg><h3>{title}</h3>{children ? <p>{children}</p> : null}{action ? <div className="row">{action}</div> : null}</div>;

// ------------------------------------------------------------------ channels
export const useChannel = (id: string | undefined): Channel | undefined => { const { data } = useChannelsQuery(); return data?.find(c => c._id === id); };
export const colorOf = (c?: Channel | null) => `c-${c?.color ?? 'none'}`;
const letters = (n: string) => { const w = n.trim().split(/\s+/), g = (s: string) => [...new Intl.Segmenter('hi', { granularity: 'grapheme' }).segment(s)][0]?.segment ?? ''; return (g(w[0] ?? '') + (w.length > 1 && /^[\x20-\x7e]/.test(w[0]) ? g(w.at(-1)!) : '')).toUpperCase(); };
export const ChannelMark = ({ channel, size = 34 }: { channel?: Channel | null; size?: number }) => channel?.logo ? <img className="mark" src={pictureUrl('videos', channel.logo, 160)} width={size} height={size} alt="" style={{ borderRadius: size * 0.3, objectFit: 'cover', width: size, height: size }} />
  : <span className={cx('mark', colorOf(channel))} aria-hidden="true" style={{ width: size, height: size, borderRadius: size * 0.3, fontSize: size * 0.42 }}>{channel ? letters(channel.name) : '∗'}</span>;
export const ChannelName = ({ id }: { id: string }) => { const c = useChannel(id); return <span className={cx('row gap6 cut', colorOf(c))}><i className="dot" /><span className="cut">{c?.name ?? id}</span></span>; };

// ------------------------------------------------------------------ steps of a video
/** Five beads on a thread: how far a video is. */
export const Beads = ({ stage, color }: { stage: Stage; color?: string }) => { const at = STAGES.indexOf(stage); return <span className={cx('beads', color)} role="img" aria-label={`Step ${at + 1} of 5: ${STAGE_NAME[stage]}`} title={`${STAGE_NAME[stage]}: ${STAGE_ABOUT[stage]}`}><i className="beads-line" style={{ width: `${at * 25}%` }} />{STAGES.map((s, i) => <b key={s} className={i < at ? 'done' : i === at ? 'at' : ''} />)}</span>; };
export const StageChip = ({ stage }: { stage: Stage }) => <span className={cx('chip', stage === 'uploaded' ? 'good' : stage === 'ready' ? 'sun' : '')}>{STAGE_NAME[stage]}</span>;

// ------------------------------------------------------------------ pictures of files
export const KIND_ICON: Record<Kind, typeof Film> = { video: Film, audio: Music, image: Image, text: FileText, pdf: BookOpen, other: FileIcon };
/** The picture of a video. Without a film it draws a cover from the title, in the colour of the channel. */
export function Cover({ video, w = 480, className }: { video: Pick<Video, 'cover' | 'title' | 'channel' | 'changed' | 'format'>; w?: number; className?: string }) {
  const c = useChannel(video.channel), [bad, setBad] = useState(false), src = video.cover ? pictureUrl('videos', video.cover.path, w, video.cover.t, video.changed) : null; useEffect(() => setBad(false), [src]);
  if (src && !bad) return <span className={cx('cover', video.format, className)}><img src={src} alt="" loading="lazy" decoding="async" onLoad={e => { e.currentTarget.dataset.ok = '1'; }} onError={() => setBad(true)} />{video.format === 'short' ? <img className="cover-back" src={src} alt="" aria-hidden="true" loading="lazy" /> : null}</span>;
  return <span className={cx('cover drawn', colorOf(c), className)}><svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="M-10 40C60 0 90 110 170 70S270 20 340 60" /><path d="M-10 92C70 130 110 30 190 90S290 130 340 84" /><path d="M-10 142C50 100 120 170 190 130S290 90 340 140" /></svg><em lang="hi">{video.title}</em></span>;
}
const peeks = new Map<string, Promise<string>>();
/** A text shows its first lines, a sound its curve, so that a file can be known without opening it. */
function TextFace({ file }: { file: FileInfo }) {
  const [t, setT] = useState(''), url = peekUrl(file.place, file.path, file.mtime); useEffect(() => { let on = true, p = peeks.get(url); if (!p) { p = fetch(url).then(r => (r.ok ? r.text() : '')).catch(() => ''); peeks.set(url, p); } void p.then(x => { if (on) setT(x); }); return () => { on = false; }; }, [url]);
  const plain = file.ext === 'md' ? t.replace(/^---[\s\S]*?---\s*/, '').replace(/<!--[\s\S]*?-->/g, '').replace(/^#+\s*/gm, '').replace(/[*_`>|]/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\n{2,}/g, '\n') : t;
  return <><span className="face-text" lang="hi" aria-hidden="true">{plain}</span><b className="face-end">{file.ext.toUpperCase()}</b></>;
}
function SoundFace({ file }: { file: FileInfo }) {
  const c = useCurve(file.place, file.path, file.mtime), n = 34;
  return <><svg className="face-curve" viewBox={`0 0 ${n * 4} 60`} aria-hidden="true">{Array.from({ length: n }, (_, i) => { const a = Math.floor((i * (c?.length ?? 0)) / n), b = Math.max(a + 1, Math.floor(((i + 1) * (c?.length ?? 0)) / n)), h = Math.max(2.4, c ? (Math.max(0, ...c.slice(a, b)) / 100) * 56 : 2.4); return <rect key={i} x={i * 4} y={(60 - h) / 2} width={2.4} height={h} rx={1.2} />; })}</svg><b className="face-end">{file.ext.toUpperCase()}</b></>;
}
export function FilePicture({ file, w = 320, className }: { file: FileInfo; w?: number; className?: string }) {
  const [bad, setBad] = useState(false), I = KIND_ICON[file.kind], t = file.kind === 'video' ? Math.round((file.media?.duration ?? 4) * 0.35 * 10) / 10 : null;
  if ((file.kind === 'image' || file.kind === 'video') && !bad) return <img className={className} src={pictureUrl(file.place, file.path, w, t, file.mtime)} alt="" loading="lazy" decoding="async" onError={() => setBad(true)} />;
  return <span className={cx('file-face', `f-${file.kind}`, className)}>{file.kind === 'text' && w >= 200 ? <TextFace file={file} /> : file.kind === 'audio' && w >= 200 ? <SoundFace file={file} /> : <><I size={30} strokeWidth={1.6} /><b>{file.ext.toUpperCase()}</b></>}</span>;
}
export const Stars = ({ n, onChange }: { n: number; onChange: (n: number) => void }) => <span className="stars" role="group" aria-label={`${n} of 5 stars`}>{[1, 2, 3, 4, 5].map(i => <button key={i} type="button" aria-label={`${i} of 5`} aria-pressed={i <= n} onClick={e => { e.stopPropagation(); onChange(i === n ? 0 : i); }}><svg width="17" height="17" viewBox="0 0 24 24"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z" /></svg></button>)}</span>;
export const Ring = ({ part, size = 34, children }: { part: number | null; size?: number; children?: ReactNode }) => { const r = size / 2 - 3, l = 2 * Math.PI * r; return <span className={cx('ring', part === null && 'spin-slow')} style={{ width: size, height: size }}><svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true"><circle cx={size / 2} cy={size / 2} r={r} className="ring-back" /><circle cx={size / 2} cy={size / 2} r={r} className="ring-on" strokeDasharray={`${l * (part === null ? 0.25 : Math.max(0.02, part))} ${l}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} /></svg>{children ? <span>{children}</span> : null}</span>; };

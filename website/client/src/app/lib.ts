// Small helpers for words, times and addresses.
import type { FileInfo, Video } from '../../../shared/types.ts';

export const clock = (s: number | null | undefined, tenth = false) => { if (s === null || s === undefined || !Number.isFinite(s)) return '–'; const t = tenth ? Math.round(s * 10) / 10 : Math.floor(s + 0.0001), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, x = t % 60, sec = tenth ? x.toFixed(1).padStart(4, '0') : String(x).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`; };
export const took = (s: number | null | undefined) => (s === null || s === undefined ? '' : s < 60 ? `${Math.max(1, Math.round(s))} s` : s < 3600 ? `${Math.floor(s / 60)} min${s % 60 >= 5 ? ` ${Math.round(s % 60)} s` : ''}` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`);
export const bytes = (n: number) => (n < 1000 ? `${n} B` : n < 1e6 ? `${Math.round(n / 1e3)} KB` : n < 1e9 ? `${(n / 1e6).toFixed(n < 1e7 ? 1 : 0)} MB` : `${(n / 1e9).toFixed(1)} GB`);
export const plural = (n: number, one: string, more = `${one}s`) => `${n.toLocaleString('en-IN')} ${n === 1 ? one : more}`;
const one = (x: number) => String(Math.round(x * 10) / 10);
export const short = (n: number | null | undefined) => (n === null || n === undefined ? '–' : n < 1000 ? one(n) : n < 99_950 ? `${one(n / 1000)}K` : n < 9_995_000 ? `${one(n / 1e5)} lakh` : `${one(n / 1e7)} crore`);

const DAY = 86_400_000, at0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => iso(new Date());
export const dayDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const dateWords = (v: string | number | Date, year = false) => new Date(typeof v === 'string' && v.length === 10 ? dayDate(v) : v).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(year || new Date(v).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
export const timeWords = (v: string | number) => new Date(v).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
/** "3 minutes ago", "yesterday", "25 Dec" */
export function ago(v: string | number): string {
  const t = new Date(v).getTime(), s = (Date.now() - t) / 1000; if (s < 50) return 'just now'; if (s < 3600) return `${Math.max(1, Math.round(s / 60))} min ago`; const n = Math.round((at0(new Date()) - at0(new Date(t))) / DAY); if (n === 0) return `${Math.max(1, Math.round(s / 3600))} h ago`; if (n === 1) return 'yesterday'; if (n < 7) return `${n} days ago`; return dateWords(t);
}
/** "today", "tomorrow", "on Friday", "3 Jan" */
export const when = (d: string) => { const n = Math.round((dayDate(d).getTime() - at0(new Date())) / DAY); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 1 && n < 7 ? `on ${dayDate(d).toLocaleDateString('en-GB', { weekday: 'long' })}` : n < 0 ? `${-n} days ago` : dateWords(d); };

const enc = (p: string) => p.split('/').map(encodeURIComponent).join('/');
export const mediaUrl = (place: string, path: string, v?: number, save = false) => `/media/${place}/${enc(path)}${v || save ? `?${save ? 'save=1&' : ''}v=${Math.round(v ?? 0)}` : ''}`;
export const pictureUrl = (place: string, path: string, w: number, t?: number | null, v?: number) => `/api/files/picture/${place}/${enc(path)}?w=${w}${t !== null && t !== undefined ? `&t=${t}` : ''}${v ? `&v=${Math.round(v)}` : ''}`;
export const peekUrl = (place: string, path: string, v?: number) => `/api/files/peek/${place}/${enc(path)}?v=${Math.round(v ?? 0)}`;
export const soundUrl = (place: string, path: string, v?: number) => `/api/files/sound/${place}/${enc(path)}?v=${Math.round(v ?? 0)}`;
export const stripUrl = (place: string, path: string, v?: number, info = false) => `/api/files/strip${info ? '-info' : ''}/${place}/${enc(path)}?v=${Math.round(v ?? 0)}`;
export const videoUrl = (id: string, tab = '') => `/videos/${id}${tab ? `/${tab}` : ''}`;
export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

/** Copies text; the old way is for pages that may not use the clipboard. */
export async function copyText(s: string) { try { await navigator.clipboard.writeText(s); return true; } catch { const t = document.createElement('textarea'); t.value = s; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; } }
export const isTyping = (e: KeyboardEvent) => { const t = e.target as HTMLElement; return t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !(t as HTMLInputElement).matches('[type=range],[type=checkbox],[type=radio]'); };
export const fileOf = (v: Video, path: string): FileInfo | null => { const r = v.renders.find(x => x.path === path); return r ? { _id: `videos:${r.path}`, place: 'videos', path: r.path, dir: r.path.split('/').slice(0, -1).join('/'), name: r.name, ext: 'mp4', kind: 'video', role: r.what === 'final' ? 'final video' : r.what, channel: v.channel, video: v._id, size: r.size, mtime: r.mtime, work: false, media: r.media } : null; };
export const greeting = () => { const h = new Date().getHours(); return h < 5 ? 'Good night' : h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };
export const youtubeId = (u: string) => /(?:v=|youtu\.be\/|shorts\/|live\/)([\w-]{11})/.exec(u)?.[1] ?? null;

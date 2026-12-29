// The state of the page: what you see, what is open, what plays. The data of the videos is in api.ts.
import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { TASKS, type Color, type FileInfo, type Idea, type Task, type VoiceTool } from '../../../shared/types.ts';
import { api } from './api.ts';
import { talesApi } from './tales.ts';

export type Dialog = { name: 'video'; idea?: Idea; channel?: string; planned?: string } | { name: 'idea'; idea?: Idea; channel?: string } | { name: 'channel' } | { name: 'keys' } | { name: 'help' } | { name: 'upload'; video?: string; dir?: string; files?: string } | { name: 'move'; paths: string[] } | { name: 'folder'; video: string }
  | { name: 'confirm'; title: string; text: string; button: string; other?: string; bad?: boolean; id: string } | { name: 'voice'; video: string; who: string; tool: VoiceTool; use?: boolean } | { name: 'word'; video: string; line?: string; word?: string; tool?: VoiceTool } | { name: 'ask'; title: string; text?: string; label: string; value: string; button: string; id: string; area?: boolean };
/** One stop of the tour: "at" is the place that gets the light (help/places.ts). */
export interface TourStop { title: string; text: string; at?: string; /** The number of the step in "Explain this page". */ no?: number }
export interface Toast { id: number; text: string; bad?: boolean; undo?: string; to?: string; toText?: string }
interface Ui { theme: 'light' | 'dark'; narrow: boolean; channel: string; view: 'board' | 'list' | 'pictures'; sort: string; files: 'grid' | 'list'; resting: boolean; palette: boolean; drawer: boolean; tour: number | null; /** The stops of one page, when "Explain this page" shows them. Empty: the tour of the whole website. */ walk: TourStop[]; dialog: Dialog | null; toasts: Toast[] }
interface Player { track: { place: string; path: string; name: string; info: string; v: number; to: string; color: Color | 'none' } | null; playing: boolean; volume: number; speed: number; muted: boolean; loop: boolean }
interface Look { list: FileInfo[]; at: number }

const saved = ((): { ui?: Partial<Ui>; player?: Partial<Player> } => { try { return JSON.parse(localStorage.getItem('sutradhar') ?? '{}'); } catch { return {}; } })();
const ui = createSlice({
  name: 'ui', initialState: { theme: 'light', narrow: false, channel: '', view: 'board', sort: 'new', files: 'grid', resting: false, ...saved.ui, palette: false, drawer: false, tour: null, walk: [], dialog: null, toasts: [] } as Ui,
  reducers: {
    set: (s, a: PayloadAction<Partial<Pick<Ui, 'theme' | 'narrow' | 'channel' | 'view' | 'sort' | 'files' | 'palette' | 'drawer' | 'resting'>>>) => { Object.assign(s, a.payload); },
    open: (s, a: PayloadAction<Dialog>) => { s.dialog = a.payload as never; s.palette = false; }, close: s => { s.dialog = null; },
    tour: (s, a: PayloadAction<number | null>) => { s.tour = a.payload; if (a.payload === null) s.walk = []; s.dialog = null; s.palette = false; s.drawer = false; },
    walk: (s, a: PayloadAction<TourStop[]>) => { s.walk = a.payload; s.tour = 0; s.dialog = null; s.palette = false; s.drawer = false; },
    toast: { reducer: (s, a: PayloadAction<Toast>) => { s.toasts = [...s.toasts.filter(t => t.text !== a.payload.text || t.undo).slice(-2), a.payload]; }, prepare: (t: Omit<Toast, 'id'>) => ({ payload: { ...t, id: Date.now() + Math.random() } }) },
    untoast: (s, a: PayloadAction<number>) => { s.toasts = s.toasts.filter(t => t.id !== a.payload); },
  },
});
const player = createSlice({
  name: 'player', initialState: { volume: 0.9, speed: 1, muted: false, loop: false, ...saved.player, track: null, playing: false } as Player,
  reducers: { play: (s, a: PayloadAction<NonNullable<Player['track']>>) => { if (s.track?.path === a.payload.path && s.track.place === a.payload.place) s.playing = !s.playing; else { s.track = a.payload; s.playing = true; } }, tune: (s, a: PayloadAction<Partial<Player>>) => { Object.assign(s, a.payload); }, stop: s => { s.track = null; s.playing = false; } },
});
/** The big preview over the page, for every kind of file. */
const look = createSlice({ name: 'look', initialState: { list: [], at: 0 } as Look, reducers: { show: (_s, a: PayloadAction<Look>) => a.payload, step: (s, a: PayloadAction<number>) => { if (s.list.length) s.at = (s.at + a.payload + s.list.length) % s.list.length; }, hide: () => ({ list: [], at: 0 }), gone: (s, a: PayloadAction<string>) => { const list = s.list.filter(f => f._id !== a.payload); return { list, at: Math.min(s.at, Math.max(0, list.length - 1)) }; } } });

export const store = configureStore({ reducer: { [api.reducerPath]: api.reducer, ui: ui.reducer, player: player.reducer, look: look.reducer }, middleware: d => d().concat(api.middleware) });
export type State = ReturnType<typeof store.getState>;
export const useApp = useSelector.withTypes<State>(), useSend = useDispatch.withTypes<typeof store.dispatch>();
export const { set, open, close, tour, walk, toast, untoast } = ui.actions, { play, tune, stop } = player.actions, { show, step, hide, gone } = look.actions;

// what you choose stays, also after the browser was closed
let last = '';
store.subscribe(() => {
  const { ui: u, player: p } = store.getState(), s = JSON.stringify({ ui: { theme: u.theme, narrow: u.narrow, channel: u.channel, view: u.view, sort: u.sort, files: u.files, resting: u.resting }, player: { volume: p.volume, speed: p.speed, muted: p.muted } });
  if (s !== last) { last = s; localStorage.setItem('sutradhar', s); document.documentElement.dataset.theme = u.theme; }
});

/** The open page listens to the server: when a file, a job or a text changes, the right parts are asked again. */
export function listen() {
  // A browser allows six connections to one website. So only a page that you see keeps this one open; a hidden or left page lets it go and asks for everything again when you come back.
  let es: EventSource | null = null, lost = document.hidden, timer = 0;
  const start = () => {
    if (es) return; es = new EventSource('/api/live');
    es.addEventListener('change', e => { store.dispatch(api.util.invalidateTags((JSON.parse(e.data) as { tags: never[] }).tags)); });
    es.addEventListener('job', e => { const j = JSON.parse(e.data); store.dispatch(api.util.updateQueryData('jobs', undefined, all => { const i = all.findIndex(x => x._id === j._id); if (i >= 0) all[i] = j; else all.unshift(j); })); if (j.state === 'done' || j.state === 'failed') store.dispatch(toast(j.state === 'done' ? { text: `${j.title}: ${j.step}`, to: j.video ? `/videos/${j.video}` : '/engine', toText: 'Open' } : { text: `${j.title}: ${j.step}`, bad: true, to: `/engine?job=${j._id}`, toText: 'See why' })); });
    es.addEventListener('task', e => {      // Claude did one more step
      const t = JSON.parse(e.data) as Task; store.dispatch(talesApi.util.updateQueryData('desk', undefined, d => { const i = d.tasks.findIndex(x => x._id === t._id); if (i >= 0) d.tasks[i] = t; else d.tasks.unshift(t); })); if (t.video) store.dispatch(talesApi.util.updateQueryData('tale', t.video, p => { if (!p.task || p.task._id === t._id || p.task.made <= t.made) p.task = t; }));
      if (t.state === 'done' || t.state === 'failed') { const here = location.pathname.startsWith(`/videos/${t.video}/story`) || (!t.video && location.pathname === '/stories'); if (!here || t.state === 'failed') store.dispatch(toast({ text: `${TASKS[t.kind].name}${t.title ? `, ${t.title}` : ''}: ${t.state === 'done' ? 'done' : t.step}`, ...(t.state === 'failed' ? { bad: true } : {}), ...(here ? {} : { to: t.video ? `/videos/${t.video}/story` : '/stories?tab=rules', toText: 'Open' }) })); }
    });
    es.addEventListener('hello', () => { if (lost) { lost = false; store.dispatch(api.util.invalidateTags(['Status', 'Home', 'Videos', 'Channels', 'Ideas', 'Files', 'Jobs', 'Notes', 'Tales', 'Desk', 'Voices', 'VoiceTools'])); } });
    es.addEventListener('error', () => { if (!lost) { lost = true; store.dispatch(api.util.invalidateTags(['Status'])); } });
  }, stop = () => { es?.close(); es = null; lost = true; }, look = () => { clearTimeout(timer); if (document.hidden) timer = window.setTimeout(stop, 8000); else start(); };
  document.addEventListener('visibilitychange', look); window.addEventListener('pagehide', stop); window.addEventListener('pageshow', look); look();
}

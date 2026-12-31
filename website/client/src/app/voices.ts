// What the page asks about voices.
import type { Age, BinItem, ElevenAccount, ElevenVoice, ElevenWay, Sex, VoicePage, VoicePick, VoicePlan, VoiceTool, VoiceTools } from '../../../shared/types.ts';
import { api } from './api.ts';

/** "owner": the voice is still in the library of ElevenLabs. It comes into your own list when you take or test it. */
export type NewVoice = VoicePick & { owner?: string };
export interface Make { id: string; keys: string[]; tool: VoiceTool; voice?: NewVoice; again?: boolean; dry?: boolean; price?: number }
/** A hard word. "say" is how the voice should say it (empty: as it is written), "right": it sounds fine already. Without both the word is forgotten. "here": only in this video. */
export interface WordChange { id: string; word: string; say?: string; tool?: VoiceTool; right?: boolean; here?: boolean }
const at = (id: string, where: string) => `/voices/${id}/${where}`;
const more = api.injectEndpoints({ endpoints: b => ({
  voiceTools: b.query<VoiceTools, void>({ query: () => '/voices/tools', providesTags: ['VoiceTools'] }),
  voices: b.query<VoicePage, string>({ query: id => `/voices/${id}`, providesTags: ['Voices'] }),
  voiceLibrary: b.query<{ voices: ElevenVoice[]; more: boolean }, { where: 'mine' | 'library'; search: string; sex: Sex; age: Age; page: number }>({ query: params => ({ url: '/voices/library', params }), providesTags: ['VoiceTools'] }),
  saveKey: b.mutation<ElevenAccount, string>({ query: key => ({ url: '/voices/key', method: 'POST', body: { key } }), invalidatesTags: ['VoiceTools', 'Voices'] }),
  /** ElevenLabs through Claude Code: connect, stop the sign-in, disconnect, look again, or choose the way. */
  eleven: b.mutation<ElevenAccount, 'connect' | 'cancel' | 'disconnect' | 'look' | { way: ElevenWay }>({ query: w => (typeof w === 'string' ? { url: `/voices/eleven/${w}`, method: 'POST' } : { url: '/voices/eleven/way', method: 'POST', body: w }), invalidatesTags: ['VoiceTools', 'Voices'] }),
  findVoices: b.mutation<{ found: number; note: string }, { id: string; who: string; wish: string }>({ query: ({ id, ...body }) => ({ url: at(id, 'find'), method: 'POST', body }), invalidatesTags: ['VoiceTools', 'Voices'] }),
  /** Claude compares the found voices with one person and names the best three. */
  bestVoices: b.mutation<{ people: number }, { id: string; who: string }>({ query: ({ id, ...body }) => ({ url: at(id, 'best'), method: 'POST', body }), invalidatesTags: ['Voices'] }),
  setPerson: b.mutation<object, { id: string; who: string; use?: VoiceTool; voice?: NewVoice & { tool: VoiceTool }; sex?: Sex; age?: Age; feeling?: string }>({ query: ({ id, ...body }) => ({ url: at(id, 'person'), method: 'PATCH', body }), invalidatesTags: ['Voices', 'VoiceTools'] }),
  castAll: b.mutation<{ without: string[] }, { id: string; tool: VoiceTool; all: boolean }>({ query: ({ id, ...body }) => ({ url: at(id, 'cast'), method: 'POST', body }), invalidatesTags: ['Voices'] }),
  setLine: b.mutation<object, { id: string; key: string; feeling?: string | null; say?: string; pick?: string; how?: 'line' | 'person' }>({ query: ({ id, key, ...body }) => ({ url: at(id, `lines/${key}`), method: 'PATCH', body }), invalidatesTags: ['Voices'] }),
  markLines: b.mutation<object, { id: string; keys: string[]; mark: 'ok' | 'bad' | '' }>({
    query: ({ id, ...body }) => ({ url: at(id, 'mark'), method: 'POST', body }), invalidatesTags: ['Voices'],
    // the page changes at once, so listening goes on without waiting
    async onQueryStarted({ id, keys, mark }, { dispatch, queryFulfilled }) { const u = dispatch(more.util.updateQueryData('voices', id, p => { for (const k of keys) if (p.lines[k]?.chosen) p.lines[k].mark = mark; })); try { await queryFulfilled; } catch { u.undo(); } },
  }),
  /** Claude reads the whole script and gives every line its feeling. */
  setFeelings: b.mutation<{ lines: number; missing: number; text: string }, { id: string; all: boolean }>({ query: ({ id, ...body }) => ({ url: at(id, 'feelings'), method: 'POST', body }), invalidatesTags: ['Voices'] }),
  saveWord: b.mutation<{ lines: string[] }, WordChange>({ query: ({ id, ...body }) => ({ url: at(id, 'words'), method: 'POST', body }), invalidatesTags: ['Voices'] }),
  makeVoices: b.mutation<VoicePlan, Make>({ query: ({ id, ...body }) => ({ url: at(id, 'make'), method: 'POST', body }), invalidatesTags: (_r, _e, a) => (a.dry ? [] : ['Voices']) }),
  stopVoices: b.mutation<object, string>({ query: id => ({ url: at(id, 'stop'), method: 'POST' }), invalidatesTags: ['Voices'] }),
  voicesIntoFilm: b.mutation<{ put: number; ready: number; missing: number }, string>({ query: id => ({ url: at(id, 'use'), method: 'POST' }), invalidatesTags: ['Voices', 'Videos', 'Home', 'Files'] }),
  dropTry: b.mutation<BinItem, { id: string; key: string; take: string }>({ query: ({ id, key, take }) => ({ url: at(id, `lines/${key}/${take}`), method: 'DELETE' }), invalidatesTags: ['Voices', 'Bin'] }),
}) });
export const { useVoiceToolsQuery, useVoicesQuery, useVoiceLibraryQuery, useSaveKeyMutation, useElevenMutation, useFindVoicesMutation, useBestVoicesMutation, useSetPersonMutation, useStopVoicesMutation, useVoicesIntoFilmMutation, useSaveWordMutation } = more;
export const voicesApi = more;
/** Your own recording of one line. */
export async function sendOwn(id: string, key: string, file: File) { const r = await fetch(`/api${at(id, `lines/${key}/own`)}?${new URLSearchParams({ name: file.name })}`, { method: 'POST', headers: { 'x-sutradhar': '1', 'content-type': 'application/octet-stream' }, body: file }); if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? 'The recording could not be saved.'); }

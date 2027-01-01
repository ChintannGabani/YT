// Everything that the page asks the server. Answers are kept, shown at once, and asked again only when something changed.
import { createApi, fetchBaseQuery, type BaseQueryFn } from '@reduxjs/toolkit/query/react';
import type { FilmVersion, Action, Activity, BinItem, BoxInfo, Channel, FileInfo, FilePage, Found, Home, Idea, Job, Kit, Note, Numbers, Rule, Script, Settings, Status, TextFile, Timeline, Version, Video, VideoPage, YesStage } from '../../../shared/types.ts';

export interface Fault { status: number; text: string; data?: { now?: string; db?: boolean } }
const raw = fetchBaseQuery({ baseUrl: '/api', headers: { 'x-sutradhar': '1' } });
const base: BaseQueryFn<Parameters<typeof raw>[0], unknown, Fault> = async (a, b, c) => { const r = await raw(a, b, c); if (!r.error) return { data: r.data }; const e = r.error, d = e.data as { error?: string } | undefined; return { error: { status: typeof e.status === 'number' ? e.status : 0, text: d?.error ?? (typeof e.status === 'number' ? 'Something went wrong.' : 'The website program is not running. Open it again with OPEN-WEBSITE.'), data: d as Fault['data'] } }; };
export const TAGS = ['Home', 'Channels', 'Videos', 'Ideas', 'Notes', 'Files', 'Jobs', 'Bin', 'Activity', 'Settings', 'Rules', 'Versions', 'Status', 'Tales', 'Desk', 'Voices', 'VoiceTools'] as const;
export type VideoChange = Partial<Pick<Video, 'title' | 'aside' | 'planned' | 'published' | 'youtube' | 'memo' | 'cover'>> & { stage?: Video['stage'] | null; numbers?: Partial<Numbers>[]; /** You want Shorts of this video, or not. */ shorts?: boolean };

export const api = createApi({
  reducerPath: 'api', baseQuery: base, tagTypes: TAGS, keepUnusedDataFor: 300,
  endpoints: b => ({
    status: b.query<Status, void>({ query: () => '/status', providesTags: ['Status', 'Settings'] }),
    home: b.query<Home, string>({ query: channel => ({ url: '/home', params: { channel } }), providesTags: ['Home'] }),
    search: b.query<Found[], string>({ query: q => ({ url: '/search', params: { q } }), keepUnusedDataFor: 20 }),

    channels: b.query<Channel[], void>({ query: () => '/channels', providesTags: ['Channels'] }),
    box: b.query<BoxInfo | null, string>({ query: id => `/channels/${id}/box`, providesTags: ['Channels'] }),
    addChannel: b.mutation<Channel, Partial<Channel> & { id?: string }>({ query: body => ({ url: '/channels', method: 'POST', body }), invalidatesTags: ['Channels', 'Home'] }),
    editChannel: b.mutation<Channel, { id: string; change: Partial<Channel> }>({ query: ({ id, change }) => ({ url: `/channels/${id}`, method: 'PATCH', body: change }), invalidatesTags: ['Channels', 'Home'] }),
    dropChannel: b.mutation<BinItem, string>({ query: id => ({ url: `/channels/${id}`, method: 'DELETE' }), invalidatesTags: ['Channels', 'Videos', 'Ideas', 'Home', 'Bin'] }),

    videos: b.query<Video[], void>({ query: () => '/videos', providesTags: ['Videos'] }),
    video: b.query<VideoPage, string>({ query: id => `/videos/${id}`, providesTags: ['Videos'] }),
    addVideo: b.mutation<Video, { title: string; channel: string; slug?: string; planned?: string | null; story?: string; idea?: string }>({ query: body => ({ url: '/videos', method: 'POST', body }), invalidatesTags: ['Videos', 'Channels', 'Home', 'Ideas'] }),
    editVideo: b.mutation<Video, { id: string; change: VideoChange }>({
      query: ({ id, change }) => ({ url: `/videos/${id}`, method: 'PATCH', body: change }), invalidatesTags: (_r, _e, { change }) => ['Videos', 'Home', 'Activity', ...('shorts' in change ? ['Tales', 'Voices'] as const : [])],
      // the page changes at once; if the server says no, it goes back
      async onQueryStarted({ id, change }, { dispatch, queryFulfilled }) {
        const quick = Object.fromEntries(Object.entries(change).filter(([k, v]) => ['title', 'aside', 'planned', 'stage', 'cover', 'youtube', 'published', 'memo'].includes(k) && v !== undefined && !(k === 'stage' && v === null))) as Partial<Video>;
        const undo = [dispatch(api.util.updateQueryData('videos', undefined, all => { const v = all.find(x => x._id === id); if (v) Object.assign(v, quick); })), dispatch(api.util.updateQueryData('video', id, v => { Object.assign(v, quick); }))]; try { await queryFulfilled; } catch { for (const u of undo) u.undo(); }
      },
    }),
    moveVideo: b.mutation<Video, { id: string; channel?: string; slug?: string }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/move`, method: 'POST', body }), invalidatesTags: ['Videos', 'Channels', 'Home', 'Files', 'Ideas'] }),
    copyVideo: b.mutation<Video, { id: string; title: string }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/copy`, method: 'POST', body }), invalidatesTags: ['Videos', 'Channels', 'Home'] }),
    dropVideo: b.mutation<BinItem, string>({ query: id => ({ url: `/videos/${id}`, method: 'DELETE' }), invalidatesTags: ['Channels', 'Home', 'Bin'] }),
    script: b.query<Script | null, string>({ query: id => `/videos/${id}/script`, providesTags: ['Videos'] }),
    timelines: b.query<Timeline[], string>({ query: id => `/videos/${id}/timelines`, providesTags: ['Videos'] }),
    filmVersions: b.query<FilmVersion[], string>({ query: id => `/videos/${id}/versions`, providesTags: ['Videos'] }),
    goBack: b.mutation<{ version: number }, { id: string; version: number }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/back`, method: 'POST', body }), invalidatesTags: ['Videos', 'Home', 'Versions', 'Voices', 'Tales', 'Activity'] }),
    editLine: b.mutation<{ hash: string; lost: string[] }, { id: string; at: (string | number)[]; text: string; hash: string }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/script`, method: 'PATCH', body }), invalidatesTags: ['Videos', 'Versions'] }),
    saveKit: b.mutation<Video, { id: string; kit: Kit }>({ query: ({ id, kit }) => ({ url: `/videos/${id}/kit`, method: 'PUT', body: kit }), invalidatesTags: ['Videos', 'Home'] }),
    takeFrame: b.mutation<{ thumbnail: string }, { id: string; path: string; at: number; use?: boolean }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/frame`, method: 'POST', body }), invalidatesTags: ['Videos', 'Files', 'Home'] }),
    sayYes: b.mutation<{ job: Job | null }, { id: string; stage: YesStage; yes: boolean }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/yes`, method: 'POST', body }), invalidatesTags: ['Videos', 'Home', 'Jobs'] }),
    diary: b.query<Activity[], string>({ query: id => (id.includes('/') ? `/videos/${id}/activity` : { url: '/activity', params: { channel: id } }), providesTags: ['Activity'] }),

    notes: b.query<Note[], void>({ query: () => '/notes', providesTags: ['Notes'] }),
    addNote: b.mutation<void, { id: string; text: string; at?: number | null; shot?: string }>({ query: ({ id, ...body }) => ({ url: `/videos/${id}/notes`, method: 'POST', body }), invalidatesTags: ['Notes', 'Videos', 'Home'] }),
    editNote: b.mutation<void, { id: string; time: string; text?: string; done?: boolean }>({
      query: ({ id, time, ...body }) => ({ url: `/videos/${id}/notes/${encodeURIComponent(time)}`, method: 'PATCH', body }), invalidatesTags: ['Notes', 'Videos', 'Home'],
      async onQueryStarted({ id, time, ...p }, { dispatch, queryFulfilled }) { const u = dispatch(api.util.updateQueryData('notes', undefined, all => { const n = all.find(x => x.video === id && x.time === time); if (n) Object.assign(n, p); })); try { await queryFulfilled; } catch { u.undo(); } },
    }),
    dropNote: b.mutation<BinItem, { id: string; time: string }>({ query: ({ id, time }) => ({ url: `/videos/${id}/notes/${encodeURIComponent(time)}`, method: 'DELETE' }), invalidatesTags: ['Notes', 'Videos', 'Home', 'Bin'] }),
    rules: b.query<Rule[], void>({ query: () => '/rules', providesTags: ['Rules'] }),
    addRule: b.mutation<void, { text: string; about?: string }>({ query: body => ({ url: '/rules', method: 'POST', body }), invalidatesTags: ['Rules'] }),
    editRule: b.mutation<void, { id: number; was: string; text: string }>({ query: ({ id, ...body }) => ({ url: `/rules/${id}`, method: 'PATCH', body }), invalidatesTags: ['Rules'] }),
    dropRule: b.mutation<void, { id: number; was: string }>({ query: ({ id, was }) => ({ url: `/rules/${id}/delete`, method: 'POST', body: { was } }), invalidatesTags: ['Rules'] }),

    ideas: b.query<Idea[], void>({ query: () => '/ideas', providesTags: ['Ideas'] }),
    addIdea: b.mutation<Idea, Partial<Idea>>({ query: body => ({ url: '/ideas', method: 'POST', body }), invalidatesTags: ['Ideas', 'Channels'] }),
    editIdea: b.mutation<Idea, { id: string; change: Partial<Idea> }>({
      query: ({ id, change }) => ({ url: `/ideas/${id}`, method: 'PATCH', body: change }), invalidatesTags: ['Ideas', 'Channels'],
      async onQueryStarted({ id, change }, { dispatch, queryFulfilled }) { const u = dispatch(api.util.updateQueryData('ideas', undefined, all => { const i = all.find(x => x._id === id); if (i) Object.assign(i, change); })); try { await queryFulfilled; } catch { u.undo(); } },
    }),
    dropIdea: b.mutation<BinItem, string>({ query: id => ({ url: `/ideas/${id}`, method: 'DELETE' }), invalidatesTags: ['Ideas', 'Channels', 'Bin'] }),

    places: b.query<{ id: string; name: string; about: string; write: boolean }[], void>({ query: () => '/files/places' }),
    folder: b.query<FilePage, { place: string; dir: string }>({ query: params => ({ url: '/files/folder', params }), providesTags: ['Files'] }),
    library: b.query<{ files: FileInfo[]; total: number }, { kind?: string; place?: string; channel?: string; q?: string; sort?: string; skip?: number }>({ query: params => ({ url: '/files/library', params }), providesTags: ['Files'] }),
    newFolder: b.mutation<void, { dir: string; name: string }>({ query: body => ({ url: '/files/new-folder', method: 'POST', body }), invalidatesTags: ['Files'] }),
    renameFile: b.mutation<{ path: string }, { path: string; name: string }>({ query: body => ({ url: '/files/rename', method: 'POST', body }), invalidatesTags: ['Files', 'Videos', 'Home'] }),
    moveFiles: b.mutation<{ moved: number }, { paths: string[]; dir: string; copy?: boolean }>({ query: body => ({ url: '/files/move', method: 'POST', body }), invalidatesTags: ['Files', 'Videos', 'Home'] }),
    dropFiles: b.mutation<BinItem[], string[]>({ query: paths => ({ url: '/files/delete', method: 'POST', body: { paths } }), invalidatesTags: ['Files', 'Videos', 'Home', 'Bin'] }),
    showFile: b.mutation<{ path: string }, { place?: string; path: string }>({ query: body => ({ url: '/files/show', method: 'POST', body }) }),
    text: b.query<TextFile, { place: string; path: string }>({ query: params => ({ url: '/files/text', params }), providesTags: ['Videos', 'Versions', 'Rules'], keepUnusedDataFor: 5 }),
    saveText: b.mutation<TextFile, { place: string; path: string; text: string; hash: string | null; why?: string }>({ query: body => ({ url: '/files/text', method: 'PUT', body }), invalidatesTags: ['Videos', 'Versions', 'Home', 'Rules'] }),
    versions: b.query<Version[], { place: string; path: string }>({ query: params => ({ url: '/files/versions', params }), providesTags: ['Versions'] }),
    version: b.query<Version & { text: string }, string>({ query: id => `/files/versions/${id}` }),

    jobs: b.query<Job[], void>({ query: () => '/jobs', providesTags: ['Jobs'] }),
    startJob: b.mutation<Job, { action: Action; video?: string; channel?: string; options?: Job['options'] }>({ query: body => ({ url: '/jobs', method: 'POST', body }), invalidatesTags: ['Jobs'] }),
    stopJob: b.mutation<void, string>({ query: id => ({ url: `/jobs/${id}/stop`, method: 'POST' }), invalidatesTags: ['Jobs'] }),
    dropJob: b.mutation<void, string>({ query: id => ({ url: `/jobs/${id}`, method: 'DELETE' }), invalidatesTags: ['Jobs', 'Home'] }),
    clearJobs: b.mutation<void, void>({ query: () => ({ url: '/jobs', method: 'DELETE' }), invalidatesTags: ['Jobs', 'Home'] }),
    seenJobs: b.mutation<void, void>({ query: () => ({ url: '/jobs/seen', method: 'POST' }), invalidatesTags: ['Jobs', 'Home'] }),

    bin: b.query<BinItem[], void>({ query: () => '/bin', providesTags: ['Bin'] }),
    bringBack: b.mutation<{ item: BinItem; to: string }, string>({ query: id => ({ url: `/bin/${id}/back`, method: 'POST' }), invalidatesTags: ['Bin', 'Videos', 'Files', 'Ideas', 'Notes', 'Channels', 'Home', 'Voices'] }),
    destroy: b.mutation<void, string>({ query: id => ({ url: `/bin/${id}`, method: 'DELETE' }), invalidatesTags: ['Bin', 'Home'] }),
    emptyBin: b.mutation<void, void>({ query: () => ({ url: '/bin', method: 'DELETE' }), invalidatesTags: ['Bin', 'Home'] }),

    saveSettings: b.mutation<Settings, Partial<Settings>>({ query: body => ({ url: '/settings', method: 'PATCH', body }), invalidatesTags: ['Settings', 'Status'] }),
    readAgain: b.mutation<{ videos: number; files: number }, void>({ query: () => ({ url: '/read-again', method: 'POST' }), invalidatesTags: [...TAGS] }),
    quit: b.mutation<void, void>({ query: () => ({ url: '/quit', method: 'POST' }) }),
  }),
});
export const { useStatusQuery, useHomeQuery, useSearchQuery, useChannelsQuery, useBoxQuery, useAddChannelMutation, useEditChannelMutation, useDropChannelMutation, useVideosQuery, useVideoQuery, useAddVideoMutation, useEditVideoMutation, useMoveVideoMutation, useCopyVideoMutation, useDropVideoMutation, useScriptQuery, useTimelinesQuery, useFilmVersionsQuery, useGoBackMutation, useEditLineMutation, useSaveKitMutation, useTakeFrameMutation, useSayYesMutation, useDiaryQuery, useNotesQuery, useAddNoteMutation, useEditNoteMutation, useDropNoteMutation, useRulesQuery, useAddRuleMutation, useEditRuleMutation, useDropRuleMutation, useIdeasQuery, useAddIdeaMutation, useEditIdeaMutation, useDropIdeaMutation, usePlacesQuery, useFolderQuery, useLibraryQuery, useNewFolderMutation, useRenameFileMutation, useMoveFilesMutation, useDropFilesMutation, useShowFileMutation, useTextQuery, useSaveTextMutation, useVersionsQuery, useVersionQuery, useJobsQuery, useStartJobMutation, useStopJobMutation, useDropJobMutation, useClearJobsMutation, useSeenJobsMutation, useBinQuery, useBringBackMutation, useDestroyMutation, useEmptyBinMutation, useSaveSettingsMutation, useReadAgainMutation, useQuitMutation } = api;

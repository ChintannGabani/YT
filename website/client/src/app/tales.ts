// What the page asks about stories and Claude.
import type { Desk, Exam, PersonTest, Phone, RuleBook, TalePage, Task, TaskKind, Video } from '../../../shared/types.ts';
import { api } from './api.ts';

const more = api.injectEndpoints({ endpoints: b => ({
  desk: b.query<Desk, void>({ query: () => '/stories/desk', providesTags: ['Desk'] }),
  tale: b.query<TalePage, string>({ query: id => `/stories/${id}`, providesTags: ['Tales'] }),
  setModel: b.mutation<Desk, 'opus' | 'sonnet'>({ query: model => ({ url: '/stories/desk', method: 'PATCH', body: { model } }), invalidatesTags: ['Desk'] }),
  setPlaces: b.mutation<Desk, 1 | 2>({ query: atOnce => ({ url: '/stories/desk', method: 'PATCH', body: { atOnce } }), invalidatesTags: ['Desk'] }),
  newStory: b.mutation<Video, { channel: string; wish: string; own: boolean; kind?: string; title?: string; idea?: string }>({ query: body => ({ url: '/stories', method: 'POST', body }), invalidatesTags: ['Videos', 'Desk', 'Home', 'Channels', 'Ideas'] }),
  /** One of the ten ideas (idea, wish), or an own one instead (own, kind). */
  chooseIdea: b.mutation<Video, { id: string; idea?: string; wish?: string; own?: string; kind?: string }>({ query: ({ id, idea, ...body }) => ({ url: `/stories/${id}/choose`, method: 'POST', body: { id: idea, ...body } }), invalidatesTags: ['Videos', 'Desk', 'Home', 'Ideas', 'Tales'] }),
  giveTask: b.mutation<Task, { id: string; kind: TaskKind; text?: string }>({ query: ({ id, ...body }) => ({ url: `/stories/${id}/task`, method: 'POST', body }), invalidatesTags: ['Desk', 'Tales', 'Home', 'Videos'] }),
  stopTask: b.mutation<void, string>({ query: id => ({ url: `/stories/tasks/${id}/stop`, method: 'POST' }), invalidatesTags: ['Desk', 'Tales'] }),
  taskAgain: b.mutation<Task, string>({ query: id => ({ url: `/stories/tasks/${id}/again`, method: 'POST' }), invalidatesTags: ['Desk', 'Tales', 'Home'] }),
  dropTask: b.mutation<void, string>({ query: id => ({ url: `/stories/tasks/${id}`, method: 'DELETE' }), invalidatesTags: ['Desk', 'Tales', 'Home'] }),
  seenTasks: b.mutation<void, void>({ query: () => ({ url: '/stories/seen', method: 'POST' }), invalidatesTags: ['Desk', 'Home'] }),
  pickTitle: b.mutation<void, { id: string; index: number }>({ query: ({ id, index }) => ({ url: `/stories/${id}/title`, method: 'POST', body: { index } }), invalidatesTags: ['Tales', 'Videos', 'Home'] }),
  savePerson: b.mutation<void, { id: string } & Partial<PersonTest> & { remove?: string }>({ query: ({ id, ...body }) => ({ url: `/stories/${id}/people`, method: 'POST', body }), invalidatesTags: ['Tales'] }),
  saveCurve: b.mutation<void, { id: string; text?: string; test?: { kind: 'title' | 'thumbnail'; tried: { text: string; share: string }[]; note?: string } }>({ query: ({ id, ...body }) => ({ url: `/stories/${id}/numbers`, method: 'POST', body }), invalidatesTags: ['Tales', 'Files'] }),
  storyRules: b.query<{ book: RuleBook; exam: Exam | null }, void>({ query: () => '/stories/rules', providesTags: ['Rules'] }),
  changeRules: b.mutation<{ book: RuleBook; exam: Exam | null }, { what: 'add' | 'yes' | 'off' | 'good' | 'bad' | 'back' | 'learn' | 'forget'; id?: string; text?: string; genre?: string }>({ query: body => ({ url: '/stories/rules', method: 'POST', body }), invalidatesTags: ['Rules'] }),
  runExam: b.mutation<Exam, void>({ query: () => ({ url: '/stories/exam', method: 'POST' }), invalidatesTags: ['Rules'] }),
  learnFrom: b.mutation<Task, string>({ query: link => ({ url: '/stories/lesson', method: 'POST', body: { link } }), invalidatesTags: ['Desk'] }),
  phone: b.query<Phone, void>({ query: () => '/stories/phone', providesTags: ['Settings'] }),
  setPhone: b.mutation<Phone, { on: boolean; password?: string }>({ query: body => ({ url: '/stories/phone', method: 'POST', body }), invalidatesTags: ['Settings'] }),
}) });
export const { useDeskQuery, useTaleQuery, useLazyTaleQuery, useSetModelMutation, useSetPlacesMutation, useNewStoryMutation, useChooseIdeaMutation, useGiveTaskMutation, useStopTaskMutation, useTaskAgainMutation, useDropTaskMutation, useSeenTasksMutation, usePickTitleMutation, useSavePersonMutation, useSaveCurveMutation, useStoryRulesQuery, useChangeRulesMutation, useRunExamMutation, useLearnFromMutation, usePhoneQuery, useSetPhoneMutation } = more;
export const talesApi = more;

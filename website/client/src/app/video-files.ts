// The files of one video, put together from its folders.
import type { FileInfo } from '../../../shared/types.ts';
import { api } from './api.ts';

const more = api.injectEndpoints({ endpoints: b => ({ videoFiles: b.query<{ files: FileInfo[] }, string>({ query: id => ({ url: `/videos/${id}/files` }), providesTags: ['Files', 'Videos'] }) }) });
export const useVideoFilesQuery = (id: string) => more.useVideoFilesQuery(id).data?.files;

// A few questions put together for the settings page.
import { useLibraryQuery, useVideosQuery } from './api.ts';
import { plural } from './lib.ts';
export { useBinQuery, useQuitMutation, useReadAgainMutation, useSaveSettingsMutation, useStatusQuery } from './api.ts';
export function useFilesCount(): string { const { data: v } = useVideosQuery(), { data: f } = useLibraryQuery({ sort: 'new' }); return `${plural(v?.length ?? 0, 'video')}, ${plural(f?.total ?? 0, 'file')}`; }

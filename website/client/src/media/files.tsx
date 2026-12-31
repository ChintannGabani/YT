// What you can do with a file: the same menu everywhere.
import { AppWindow, BookImage, Clipboard, Download, Eye, FolderInput, FolderOpen, Image, Pencil, Trash2 } from 'lucide-react';
import { api } from '../app/api.ts';
import { copyText, mediaUrl } from '../app/lib.ts';
import { gone, open, show, store } from '../app/store.ts';
import { askText, run, say } from '../ui/ask.ts';
import type { Item } from '../ui/menu.tsx';
import type { FileInfo, Kit, Video } from '../../../shared/types.ts';

const send = store.dispatch, e = api.endpoints;
export const showInWindows = (path: string, place = 'videos') => run(send(e.showFile.initiate({ place, path })), 'Opened in the file manager');
/** Moves files to the bin at once; the message has an "Undo". */
export async function binFiles(files: FileInfo[]) {
  const r = await run(send(e.dropFiles.initiate(files.map(f => f.path)))); if (!r) return false; for (const f of files) send(gone(f._id)); say(files.length === 1 ? `"${files[0].name}" is in the bin` : `${files.length} files are in the bin`, r.length === 1 ? { undo: r[0]._id } : { to: '/bin', toText: 'Open the bin' }); return true;
}
export async function renameFile(f: FileInfo) {
  const cut = f.name.lastIndexOf('.'), base = cut > 0 ? f.name.slice(0, cut) : f.name, end = cut > 0 ? f.name.slice(cut) : '', name = await askText({ title: 'New name', label: `Name (without ${end || 'ending'})`, value: base, button: 'Rename' }); const plain = name?.trim().toLowerCase().endsWith(end.toLowerCase()) && end ? name.trim().slice(0, -end.length) : name?.trim(); if (!plain || plain === base) return; if (await run(send(e.renameFile.initiate({ path: f.path, name: plain + end })), 'Renamed')) send(gone(f._id));
}
export async function useAsThumbnail(video: Pick<Video, '_id' | 'kit'>, path: string) { const kit: Kit = { ...video.kit, thumbnail: path.slice(video._id.length + 1) }; return run(send(e.saveKit.initiate({ id: video._id, kit })), 'This is the thumbnail now'); }

export function fileItems(f: FileInfo, list: FileInfo[] = [f], more: { video?: Video; look?: boolean } = {}): Item[] {
  const mine = f.place === 'videos', inVideo = mine && !!f.video, video = more.video ?? (inVideo ? api.endpoints.videos.select()(store.getState()).data?.find(v => v._id === f.video) : undefined), work = f.work;
  return [
    ...(more.look ? [] : [{ name: 'Open', icon: <Eye size={17} />, do: () => { send(show({ list, at: Math.max(0, list.findIndex(x => x._id === f._id)) })); } }]),
    { name: 'Show in the file manager', icon: <AppWindow size={17} />, do: () => void showInWindows(f.path, f.place) }, { name: 'Save a copy', icon: <Download size={17} />, do: () => { const a = document.createElement('a'); a.href = mediaUrl(f.place, f.path, f.mtime, true); a.download = f.name; a.click(); } }, { name: 'Copy the name', icon: <Clipboard size={17} />, do: () => { void copyText(f.name).then(() => say('Name copied')); } },
    ...(video && !work && f.kind === 'image' ? [{ line: true }, { name: 'Use as YouTube thumbnail', icon: <Image size={17} />, do: () => void useAsThumbnail(video, f.path) }] : []),
    ...(video && !work && (f.kind === 'image' || f.kind === 'video') ? [...(f.kind === 'video' ? [{ line: true }] : []), { name: 'Use as cover on this website', icon: <BookImage size={17} />, do: () => void run(send(e.editVideo.initiate({ id: video._id, change: { cover: { path: f.path, t: f.kind === 'video' ? Math.round((f.media?.duration ?? 5) * 0.35) : null } } })), 'Cover changed') }] : []),
    ...(inVideo && !work ? [{ line: true }, { name: 'Rename', icon: <Pencil size={17} />, do: () => void renameFile(f) }, { name: 'Move or copy to…', icon: <FolderInput size={17} />, do: () => { send(open({ name: 'move', paths: [f.path] })); } }, { name: 'Delete', icon: <Trash2 size={17} />, bad: true, do: () => void binFiles([f]) }] : []),
    ...(!mine ? [{ line: true }, { name: 'Can only be read here', icon: <FolderOpen size={17} />, off: true }] : []),
  ];
}
